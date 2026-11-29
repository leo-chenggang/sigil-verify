// POST /api/auth/logout — 登出，吊销当前 token（jti 加黑名单）
import { NextRequest, NextResponse } from "next/server";
import { verifyToken, extractToken, revokeToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !user.jti) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "无有效令牌"), { status: 401 });
  }

  // 吊销（诚实边界 3）：jti 加黑名单，后续 verifyToken 拒绝
  await revokeToken(user.jti, "logout");

  return NextResponse.json(ok({ revoked: true }));
}
