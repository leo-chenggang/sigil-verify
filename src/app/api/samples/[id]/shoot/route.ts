// POST /api/samples/[id]/shoot — 拍摄流转（PHOTOGRAPHER，状态机 RECEIVED→SHOOTING→SHOOT_DONE）
// 入参 action：start（开始拍摄）/ done（拍摄完成）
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
  if (!user || !hasPermission(user.role, "verify:sample:shoot")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无拍摄权限"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const action = body?.action as string | undefined;

  const sample = await prisma.sample.findUnique({ where: { id } });
  if (!sample) {
    return NextResponse.json(fail(Err.NOT_FOUND, "寄样单不存在"), { status: 404 });
  }

  // action → 目标状态
  const target = action === "start" ? "SHOOTING" : action === "done" ? "SHOOT_DONE" : null;
  if (!target) {
    return NextResponse.json(fail(Err.PARAM, "action 必须为 start/done"), { status: 400 });
  }

  if (!canTransitionSample(sample.status, target)) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${sample.status} → ${target}`), { status: 409 });
  }

  // 幂等流转
  const updated = await prisma.sample.updateMany({
    where: { id, status: sample.status },
    data: {
      status: target,
      ...(target === "SHOOTING" ? { shootStartedAt: new Date() } : {}),
    },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改"), { status: 409 });
  }

  return NextResponse.json(ok({ sampleId: id, status: target }));
}
