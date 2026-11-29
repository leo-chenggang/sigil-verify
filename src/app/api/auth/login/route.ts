// POST /api/auth/login — 登录，签发 JWT
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken, signRefreshToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";
import { rateLimit, clientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  // IP 限流（防暴力破解——M1 修复）
  if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000)) {
    return NextResponse.json(fail(Err.RATE_LIMIT, "登录尝试过多，请稍后再试"), { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const account = body?.account as string | undefined;
  const password = body?.password as string | undefined;

  // 参数校验（账号 = email 或 phone）
  if (!account || !password) {
    return NextResponse.json(fail(Err.PARAM, "账号和密码必填"), { status: 400 });
  }

  // 多主体隔离：登录时带回 supplierId（SUPPLIER 角色），后续 API 按此过滤
  const user = await prisma.certUser.findFirst({
    where: { OR: [{ email: account }, { phone: account }] },
    include: { certSupplier: true },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "账号或密码错误"), { status: 401 });
  }

  if (user.status !== "ACTIVE") {
    return NextResponse.json(fail(Err.FORBIDDEN, "账号已禁用"), { status: 403 });
  }

  const token = await signToken({
    id: user.id,
    role: user.role,
    supplierId: user.certSupplier?.id,
  });
  const refreshToken = await signRefreshToken(user.id);

  // 审计（诚实边界 3）：登录成功写审计日志
  await prisma.auditLog.create({
    data: { actorId: user.id, actorRole: user.role, action: "auth.login", targetType: "CertUser", targetId: user.id, ip: clientIp(req) },
  });

  return NextResponse.json(
    ok({
      token,
      refreshToken,
      user: { id: user.id, name: user.name, role: user.role, supplierId: user.certSupplier?.id },
    })
  );
}
