// POST /api/certifications/[certNo]/revoke — 证书撤销（ADMIN，状态机 ACTIVE/SUSPENDED→REVOKED）
// 金鱼 drift 1.6 修复：权限码 verify:cert:revoke 存在但无路由
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { canTransitionCert } from "@/lib/stateMachine";
import { ok, fail, Err } from "@/lib/error";
import { notifyPortalCertStatus } from "@/lib/portalCallback";
import { writeAuditLog } from "@/lib/auditLog";
import { cacheInvalidate } from "@/lib/cache";

type Params = { params: Promise<{ certNo: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { certNo } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:cert:revoke")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无撤销权限"), { status: 403 });
  }

  const cert = await prisma.certification.findUnique({ where: { certNo } });
  if (!cert) {
    return NextResponse.json(fail(Err.NOT_FOUND, "证书不存在"), { status: 404 });
  }
  if (!canTransitionCert(cert.status, "REVOKED")) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${cert.status} → REVOKED`), { status: 409 });
  }

  const updated = await prisma.certification.updateMany({
    where: { certNo, status: cert.status },
    data: { status: "REVOKED" },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改，请刷新重试"), { status: 409 });
  }

  // 徽章回链（方案③第二阶段）：撤销后回调门户回写 Product.certStatus
  void notifyPortalCertStatus({ certNo, status: "REVOKED" });
  // 缓存失效（状态变更，核验结果从 DB 重新读 → 立即 NOT_FOUND）
  cacheInvalidate(`cert:${certNo}`);

  // 审计（等保三级）：撤销写审计日志
  await writeAuditLog({
    actorId: user.id, actorRole: user.role, action: "cert.revoke",
    targetType: "CERTIFICATION", targetId: certNo,
    beforeJson: JSON.stringify({ status: cert.status }),
    afterJson: JSON.stringify({ status: "REVOKED" }),
    ip: req.headers.get("x-forwarded-for") ?? "",
  });

  return NextResponse.json(ok({ certNo, newStatus: "REVOKED" }));
}
