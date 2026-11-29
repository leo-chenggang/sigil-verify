// POST /api/suppliers/[id]/audit/findings — 取证（AUDITOR 提交 finding，权责分离「取证」半边）
// 金鱼 drift 1.5 修复：AUDITOR 此前是纯只读角色，取证动作从未实现
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

type Params = { params: Promise<{ id: string }> };

// GET 取证 findings（MIG 查看某商家的审核 findings，消费点——金鱼 drift 边界补齐）
export async function GET(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:supplier:view")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const list = await prisma.auditFinding.findMany({
    where: { audit: { supplierId: id } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(ok({ list }));
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:supplier:record")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无取证权限（审核员）"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { findingType, content, severity } = body ?? {};
  if (!findingType || !content) {
    return NextResponse.json(fail(Err.PARAM, "findingType/content 必填"), { status: 400 });
  }

  const audit = await prisma.supplierAudit.findFirst({
    where: { supplierId: id },
    orderBy: { createdAt: "desc" },
  });
  if (!audit) {
    return NextResponse.json(fail(Err.NOT_FOUND, "商家审核记录不存在"), { status: 404 });
  }

  const finding = await prisma.auditFinding.create({
    data: {
      auditId: audit.id,
      auditorId: user.id,
      findingType,
      content,
      severity: severity ?? "INFO",
    },
  });

  return NextResponse.json(ok({ id: finding.id, auditId: audit.id, severity: finding.severity }));
}
