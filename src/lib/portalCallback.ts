// 徽章回链（Phase 9 方案③ 第二阶段落地）：证书状态变更时，回调 MIG SIGIL 门户回写 Product.certStatus
// 逆向 Stripe/Svix webhook 可靠性：指数退避 + jitter + 幂等键 + DLQ（WebhookDelivery 表落库供重试）
// 幂等：门户 sync 接收端按 certNo 去重（重复 update 相同状态无副作用）
import { prisma } from "@/lib/prisma";

const PORTAL_CALLBACK_URL = process.env.SIGIL_PORTAL_CALLBACK_URL ?? "http://146.56.232.148:3004";
const CALLBACK_SECRET = process.env.SIGIL_PORTAL_CALLBACK_SECRET;

export type CertStatusChange = {
  certNo: string;
  status: "ACTIVE" | "SUSPENDED" | "REVOKED" | "EXPIRED";
  supplierRef?: string;
  anchorTxid?: string; // 链上交易哈希（锚定 CONFIRMED 后回链，portal 引用对账）
  anchorStatus?: "PENDING" | "CONFIRMED" | "FAILED";
  anchorHash?: string; // 链上存证哈希（payloadHash，买家可凭此对账）
};

// 指数退避 + jitter（Stripe 模式）：1s → 2s → 4s，最多 3 次，全败后落 DLQ
const RETRY_SCHEDULE_MS = [1000, 2000, 4000];

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function deliver(change: CertStatusChange): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${PORTAL_CALLBACK_URL}/api/verify/certifications/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(CALLBACK_SECRET ? { "X-Callback-Secret": CALLBACK_SECRET } : {}),
        // 幂等键：certNo+status（门户侧按 certNo 去重）
        "Idempotency-Key": `${change.certNo}:${change.status}`,
      },
      body: JSON.stringify(change),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok; // 2xx 视为成功（含「未登记跳过」幂等成功）
  } catch {
    clearTimeout(timeout);
    return false;
  }
}

export async function notifyPortalCertStatus(change: CertStatusChange): Promise<void> {
  // fire-and-forget 触发，但内部做指数退避重试（不阻塞主流程太久，总预算 < 8s）
  void (async () => {
    for (let attempt = 0; attempt <= RETRY_SCHEDULE_MS.length; attempt++) {
      const ok = await deliver(change);
      if (ok) return;
      if (attempt < RETRY_SCHEDULE_MS.length) {
        // jitter：±20% 抖动避免同步风暴
        const jitter = RETRY_SCHEDULE_MS[attempt] * (0.8 + Math.random() * 0.4);
        await sleep(Math.round(jitter));
      }
    }
    // 全败：落 DLQ（WebhookDelivery 表，供重试 API 拉取 + 审计）
    try {
      await prisma.webhookDelivery.create({
        data: {
          certNo: change.certNo,
          status: change.status,
          attempts: RETRY_SCHEDULE_MS.length,
          lastError: `回调失败（已重试 ${RETRY_SCHEDULE_MS.length} 次）`,
        },
      });
    } catch (e) {
      console.error("[portalCallback] DLQ 落库失败:", e);
    }
  })();
}
