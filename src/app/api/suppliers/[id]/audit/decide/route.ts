// POST /api/suppliers/[id]/audit/decide — 审核决定（CERT_OFFICER 决定，权责分离）
// 状态机流转 + 幂等（updateMany WHERE status=当前态，防重复提交竞态）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { canTransitionAudit } from "@/lib/stateMachine";
import { ok, fail, Err } from "@/lib/error";
import { writeAuditLog } from "@/lib/auditLog";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  // 权责分离（Major-5 修正）：审核决定权归 CERT_OFFICER/ADMIN，AUDITOR 只取证
  if (!user || !hasPermission(user.role, "verify:supplier:audit")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无审核决定权限（权责分离：决定权归认证负责人）"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : ""; // APPROVE | REJECT | REVOKE
  const note = body?.note as string | undefined;

  // 找最新审核记录
  const audit = await prisma.supplierAudit.findFirst({
    where: { supplierId: id },
    orderBy: { createdAt: "desc" },
  });
  if (!audit) {
    return NextResponse.json(fail(Err.NOT_FOUND, "商家审核记录不存在"), { status: 404 });
  }

  // 决定动作 → 目标状态（单一映射，不内联 from 数组，避免与状态机表漂移——B2 修复）
  const targetMap: Record<string, typeof audit.status> = {
    APPROVE: "APPROVED",
    REJECT: "REJECTED",
    REVOKE: "REVOKED",
  };
  const target = targetMap[action];
  if (!target) {
    return NextResponse.json(fail(Err.PARAM, "action 必须为 APPROVE/REJECT/REVOKE"), { status: 400 });
  }

  // 状态机校验（只信任状态机纯函数，非法流转 → 40901）
  if (!canTransitionAudit(audit.status, target)) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${audit.status} → ${target}`), { status: 409 });
  }

  // 幂等：updateMany WHERE status=当前态（防重复提交竞态）
  const updated = await prisma.supplierAudit.updateMany({
    where: { id: audit.id, status: audit.status },
    data: {
      status: target,
      decisionNote: note ?? null,
      auditorId: user.id,
      reviewedAt: new Date(),
      ...(target === "APPROVED" ? { validFrom: new Date(), validTo: new Date(Date.now() + 365 * 86400000) } : {}),
    },
  });

  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改，请刷新重试"), { status: 409 });
  }

  // 审计（等保三级）：审核决定写审计日志
  await writeAuditLog({
    actorId: user.id, actorRole: user.role, action: `supplier.audit.${action.toLowerCase()}`,
    targetType: "SUPPLIER", targetId: id,
    beforeJson: JSON.stringify({ status: audit.status }),
    afterJson: JSON.stringify({ status: target, note }),
    ip: req.headers.get("x-forwarded-for") ?? "",
  });

  return NextResponse.json(ok({ auditId: audit.id, newStatus: target }));
}
