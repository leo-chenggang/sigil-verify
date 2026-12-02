// POST /api/anchors — 链上锚定（CERT_OFFICER/ADMIN，先落哈希 PENDING → 尝试真实上链 → CONFIRMED/FAILED）
// 对齐 ADR-011 第二阶段：接入 EVM 链 SDK（ethers），把 payloadHash 写入以太坊 0 值交易，凭 txHash 在 Etherscan 验证
// 降级策略：链未配置/不可用 → anchorStatus=PENDING/FAILED，不阻断认证流程（可经 confirm 端点幂等重试）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { payloadHash } from "@/lib/hash";
import { attemptAnchorOnChain } from "@/lib/anchorService";
import { notifyPortalCertStatus } from "@/lib/portalCallback";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:anchor:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无锚定权限"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { anchorRefType, anchorRefId, contentSha256, meta } = body ?? {};

  if (!anchorRefType || !anchorRefId || !contentSha256) {
    return NextResponse.json(fail(Err.PARAM, "anchorRefType/anchorRefId/contentSha256 必填"), { status: 400 });
  }

  // 服务端校验 contentSha256 为 64-hex（不信前端哈希，防任意字符串入库——M3 修复）
  if (!/^[0-9a-f]{64}$/i.test(String(contentSha256))) {
    return NextResponse.json(fail(Err.PARAM, "contentSha256 必须为 64 位 hex（SHA-256）"), { status: 400 });
  }

  // anchorRefType 合法枚举校验（对齐 schema 5 值枚举，含 PRODUCT_BATCH）
  const ANCHOR_TYPES = ["CERTIFICATION", "INSPECTION_REPORT", "MEDIA_ASSET", "BATCH", "PRODUCT_BATCH"];
  if (!ANCHOR_TYPES.includes(anchorRefType)) {
    return NextResponse.json(fail(Err.PARAM, "anchorRefType 非法"), { status: 400 });
  }

  // 幂等键 UNIQUE(refType,refId)：同一实体只锚定一次
  const dup = await prisma.blockchainAnchor.findUnique({
    where: { anchorRefType_anchorRefId: { anchorRefType, anchorRefId } },
  });
  if (dup) {
    return NextResponse.json(fail(Err.STATE, "该实体已锚定"), { status: 409 });
  }

  // 规范化 payload 哈希（实际上链值）——去掉 ts 保证确定性，幂等重试同一 payloadHash（金鱼 drift 3.3）
  const ph = payloadHash({ anchorRefType, anchorRefId, contentSha256, meta: meta ?? {} });

  // 先落哈希 PENDING（已交付哈希完整性），再尝试真实上链补 CONFIRMED
  let anchor = await prisma.blockchainAnchor.create({
    data: {
      anchorRefType,
      anchorRefId,
      contentSha256,
      payloadHash: ph,
      chain: "PENDING",
      anchorStatus: "PENDING",
    },
  });

  // 回填 Certification.anchorId（金鱼 drift 4.1 断链修复：verify 依赖 anchor 外键关系而非 anchorRefId，不回填则 API 锚定后公开核验读不到）
  if (anchorRefType === "CERTIFICATION") {
    await prisma.certification.update({
      where: { id: anchorRefId },
      data: { anchorId: anchor.id },
    });
  }

  // ── 真实上链（状态机 PENDING→CONFIRMED/FAILED）──
  anchor = await attemptAnchorOnChain(anchor.id, ph);

  // 锚定 CONFIRMED 后：证书锚定回链门户同步 anchor txid/hash（portal 引用对账，买家可凭 txHash 在 Etherscan 验证）
  if (anchor.anchorStatus === "CONFIRMED" && anchorRefType === "CERTIFICATION") {
    const cert = await prisma.certification.findUnique({ where: { id: anchorRefId } });
    if (cert) {
      void notifyPortalCertStatus({
        certNo: cert.certNo,
        status: cert.status as "ACTIVE" | "SUSPENDED" | "REVOKED" | "EXPIRED",
        anchorTxid: anchor.txid ?? undefined,
        anchorStatus: "CONFIRMED",
        anchorHash: ph,
      });
    }
  }

  return NextResponse.json(
    ok({ id: anchor.id, anchorStatus: anchor.anchorStatus, txid: anchor.txid, payloadHash: ph })
  );
}
