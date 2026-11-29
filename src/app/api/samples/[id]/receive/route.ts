// POST /api/samples/[id]/receive — 收货（PHOTOGRAPHER，状态机 SENT→RECEIVED）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { canTransitionSample } from "@/lib/stateMachine";
import { ok, fail, Err } from "@/lib/error";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:sample:receive")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无收货权限"), { status: 403 });
  }

  const sample = await prisma.sample.findUnique({ where: { id } });
  if (!sample) {
    return NextResponse.json(fail(Err.NOT_FOUND, "寄样单不存在"), { status: 404 });
  }

  // 状态机校验 + 幂等（updateMany WHERE status=当前态）
  if (!canTransitionSample(sample.status, "RECEIVED")) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${sample.status} → RECEIVED`), { status: 409 });
  }

  const updated = await prisma.sample.updateMany({
    where: { id, status: sample.status },
    data: { status: "RECEIVED", receivedAt: new Date() },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改"), { status: 409 });
  }

  return NextResponse.json(ok({ sampleId: id, status: "RECEIVED" }));
}
