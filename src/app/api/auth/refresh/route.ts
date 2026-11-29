// POST /api/auth/refresh — 刷新令牌换新 access token（诚实边界 3）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRefreshToken, signToken, revokeToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const refresh = body?.refreshToken as string | undefined;
  if (!refresh) {
    return NextResponse.json(fail(Err.PARAM, "refreshToken 必填"), { status: 400 });
  }

  const payload = await verifyRefreshToken(refresh);
  if (!payload) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "刷新令牌无效或已吊销"), { status: 401 });
  }

  const user = await prisma.certUser.findUnique({
    where: { id: payload.userId },
    include: { certSupplier: true },
  });
  if (!user || user.status !== "ACTIVE") {
    return NextResponse.json(fail(Err.FORBIDDEN, "账号已禁用"), { status: 403 });
  }

  // 轮换：吊销旧 refresh，签新 access + refresh
  await revokeToken(payload.jti, "rotate");
  const token = await signToken({ id: user.id, role: user.role, supplierId: user.certSupplier?.id });
  const newRefresh = await (await import("@/lib/auth")).signRefreshToken(user.id);

  return NextResponse.json(ok({ token, refreshToken: newRefresh }));
}
