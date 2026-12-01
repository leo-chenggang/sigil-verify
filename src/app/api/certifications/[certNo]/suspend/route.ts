// POST /api/certifications/[certNo]/suspend — 证书暂停（CERT_OFFICER，状态机 ACTIVE→SUSPENDED）
// 金鱼 drift 1.6 修复：权限码 verify:cert:suspend 存在但无路由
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
  if (!user || !hasPermission(user.role, "verify:cert:suspend")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无暂停权限"), { status: 403 });
  }

  const cert = await prisma.certification.findUnique({ where: { certNo } });
  if (!cert) {
    return NextResponse.json(fail(Err.NOT_FOUND, "证书不存在"), { status: 404 });
  }
  if (!canTransitionCert(cert.status, "SUSPENDED")) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${cert.status} → SUSPENDED`), { status: 409 });
  }

  const updated = await prisma.certification.updateMany({
    where: { certNo, status: cert.status },
    data: { status: "SUSPENDED" },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改，请刷新重试"), { status: 409 });
  }

  // 徽章回链（方案③第二阶段）：暂停后回调门户回写 Product.certStatus
  void notifyPortalCertStatus({ certNo, status: "SUSPENDED" });
  // 缓存失效（状态变更，核验结果从 DB 重新读 → 立即 NOT_FOUND）
  cacheInvalidate(`cert:${certNo}`);

  // 审计（等保三级）：暂停写审计日志
  await writeAuditLog({
    actorId: user.id, actorRole: user.role, action: "cert.suspend",
    targetType: "CERTIFICATION", targetId: certNo,
    beforeJson: JSON.stringify({ status: cert.status }),
    afterJson: JSON.stringify({ status: "SUSPENDED" }),
    ip: req.headers.get("x-forwarded-for") ?? "",
  });

  return NextResponse.json(ok({ certNo, newStatus: "SUSPENDED" }));
}
