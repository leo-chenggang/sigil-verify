// POST /api/samples/[id]/publish — 上架（CERT_OFFICER/ADMIN，状态机 SHOOT_DONE→LISTED）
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
  if (!user || !hasPermission(user.role, "verify:sample:publish")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无上架权限"), { status: 403 });
  }

  const sample = await prisma.sample.findUnique({ where: { id } });
  if (!sample) {
    return NextResponse.json(fail(Err.NOT_FOUND, "寄样单不存在"), { status: 404 });
  }

  // 必须先 SHOOT_DONE 才能上架（防跳拍）
  if (!canTransitionSample(sample.status, "LISTED")) {
    return NextResponse.json(fail(Err.STATE, `非法流转：${sample.status} → LISTED（须先 SHOOT_DONE）`), { status: 409 });
  }

  const updated = await prisma.sample.updateMany({
    where: { id, status: sample.status },
    data: { status: "LISTED", publishedAt: new Date() },
  });
  if (updated.count === 0) {
    return NextResponse.json(fail(Err.STATE, "状态已被并发修改"), { status: 409 });
  }

  return NextResponse.json(ok({ sampleId: id, status: "LISTED" }));
}
