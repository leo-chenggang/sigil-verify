// 徽章回链（Phase 9 方案③ 第二阶段落地）：证书状态变更时，回调 MIG SIGIL 门户回写 Product.certStatus
// fire-and-forget：不阻塞签发/暂停/撤销主流程；失败静默，门户侧定时拉取兜底
const PORTAL_CALLBACK_URL = process.env.SIGIL_PORTAL_CALLBACK_URL ?? "http://146.56.232.148:3004";
const CALLBACK_SECRET = process.env.SIGIL_PORTAL_CALLBACK_SECRET; // 回调签名密钥（可选，部署时配）

export type CertStatusChange = {
  certNo: string;
  status: "ACTIVE" | "SUSPENDED" | "REVOKED" | "EXPIRED";
  supplierRef?: string; // 商家 supplier_ref（认证视角精简表软关联）
};

export async function notifyPortalCertStatus(change: CertStatusChange): Promise<void> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    await fetch(`${PORTAL_CALLBACK_URL}/api/verify/certifications/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(CALLBACK_SECRET ? { "X-Callback-Secret": CALLBACK_SECRET } : {}),
      },
      body: JSON.stringify(change),
      signal: controller.signal,
    });
    clearTimeout(timeout);
  } catch {
    // 静默失败：门户侧可定时拉取 SIGIL Verify 公开核验 API 兜底（第二阶段）
  }
}
