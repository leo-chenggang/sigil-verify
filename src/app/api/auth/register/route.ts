// POST /api/auth/register — 商家自助注册（默认 SUPPLIER 角色，专业角色后台开通）
// 手册铁律：自助注册默认角色隔离，注册不接收 role，专业角色只能后台开通
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { email, phone, password, name, companyName } = body ?? {};

  // 参数校验
  if ((!email && !phone) || !password || !name) {
    return NextResponse.json(fail(Err.PARAM, "邮箱/手机号、密码、姓名必填"), { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(fail(Err.PARAM, "密码至少 8 位"), { status: 400 });
  }

  // 查重（email/phone 唯一）
  const dup = await prisma.certUser.findFirst({
    where: { OR: [{ email: email ?? undefined }, { phone: phone ?? undefined }] },
  });
  if (dup) {
    return NextResponse.json(fail(Err.PARAM, "账号已存在"), { status: 400 });
  }

  // 自助注册默认 SUPPLIER 角色（不接收 role，权限分离）
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.certUser.create({
    data: {
      role: "SUPPLIER",
      email: email ?? null,
      phone: phone ?? null,
      passwordHash,
      name,
      // 商家注册时同步建精简 CertSupplier（认证侧唯一主体）
      certSupplier: companyName
        ? { create: { companyName } }
        : undefined,
    },
    include: { certSupplier: true },
  });

  return NextResponse.json(
    ok({ id: user.id, name: user.name, role: user.role, supplierId: user.certSupplier?.id })
  );
}
