// POST /api/batches/[id]/bind — 批次绑定（CERT_OFFICER/ADMIN，状态机 CREATED→BOUND，防调包核心）
// 金鱼 drift 1.7 修复：只有建批无绑定
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { canTransitionBatch } from "@/lib/stateMachine";
import { ok, fail, Err } from "@/lib/error";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:batch:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无绑定权限"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const productId = body?.productId as string | undefined;
  if (!productId) {
    return NextResponse.json(fail(Err.PARAM, "productId 必填"), { status: 400 });
  }

  const batch = await prisma.batch.findUnique({ where: { id } });
  if (!batch) {
    return NextResponse.json(fail(Err.NOT_FOUND, "批次不存在"), { status: 404 });
  }
  if (!canTransitionBatch(batch.status, "BOUND")) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${batch.status} → BOUND`), { status: 409 });
  }

  // 幂等：updateMany WHERE status=当前态（防重复提交竞态）
  const updated = await prisma.batch.updateMany({
    where: { id, status: batch.status },
    data: { status: "BOUND" },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改，请刷新重试"), { status: 409 });
  }

  const binding = await prisma.productBatchBinding.create({
    data: { productId, batchId: id, boundBy: user.id },
  });

  return NextResponse.json(ok({ id, bindingId: binding.id, newStatus: "BOUND" }));
}
