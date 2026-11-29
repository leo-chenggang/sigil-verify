// POST /api/auth/cleanup-tokens — 清理过期 TokenRevocation（诚实边界 3 残留补齐：jti 累积）
// 清理 30d 前的吊销记录（refresh token 30d 过期，access token 7d，超过 30d 的吊销记录已无意义）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || user.role !== "MIG_ADMIN") {
    return NextResponse.json(fail(Err.FORBIDDEN, "仅 MIG_ADMIN 可清理"), { status: 403 });
  }

  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30d 前
  const result = await prisma.tokenRevocation.deleteMany({
    where: { revokedAt: { lt: cutoff } },
  });

  return NextResponse.json(ok({ deleted: result.count }));
}
