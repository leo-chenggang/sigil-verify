// POST /api/batches — 建批次（CERT_OFFICER/ADMIN，认证语义状态机 CREATED）
// 认证语义（Major-6 修正）：批次状态机 CREATED→BOUND→VERIFIED→REVOKED，物流状态留门户
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:batch:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无建批次权限"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { supplierId, productId, batchNo, qty, productionDate } = body ?? {};

  if (!supplierId || !productId || !batchNo || !qty || qty <= 0) {
    return NextResponse.json(fail(Err.PARAM, "supplierId/productId/batchNo/qty(>0) 必填"), { status: 400 });
  }

  // batchNo 唯一（可追溯）
  const dup = await prisma.batch.findUnique({ where: { batchNo } });
  if (dup) {
    return NextResponse.json(fail(Err.PARAM, "批次号已存在"), { status: 400 });
  }

  const batch = await prisma.batch.create({
    data: {
      batchNo,
      supplierId,
      productId,
      qty,
      productionDate: productionDate ? new Date(productionDate) : null,
      status: "CREATED",
    },
  });

  return NextResponse.json(ok({ id: batch.id, batchNo: batch.batchNo, status: batch.status }));
}
