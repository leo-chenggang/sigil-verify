// POST /api/samples — 寄样（SUPPLIER，多主体隔离：只能为自己寄样）
// 状态机：SENT（初始态）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";

export const dynamic = "force-dynamic"; // 读数据库 GET 防缓存（pitfall 42）
import { canAccessSupplier } from "@/lib/resolve";

// GET 寄样列表（MIG 全量 / SUPPLIER 自己的，金鱼 drift 4.2 读路径修复）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "未认证"), { status: 401 });
  }

  // 多主体隔离读路径：SUPPLIER 只读自己的寄样，MIG 治理端全量
  const where = user.role === "SUPPLIER" ? { supplierId: user.supplierId } : {};

  const list = await prisma.sample.findMany({
    where,
    include: { supplier: { select: { companyName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(ok({ list }));
}

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "未认证"), { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const { supplierId, productId, trackingNo } = body ?? {};

  // supplierId 必填
  if (!supplierId) {
    return NextResponse.json(fail(Err.PARAM, "supplierId 必填"), { status: 400 });
  }

  // 多主体隔离（落地 resolve 抽象 canAccessSupplier）：SUPPLIER 只能为自己寄样
  if (!canAccessSupplier(user.role, user.supplierId, supplierId)) {
    return NextResponse.json(fail(Err.FORBIDDEN, "越权：只能为自己寄样"), { status: 403 });
  }

  // 寄样单号生成（SGL-SMP-时间戳-随机，对标 SGS Reference Number 唯一主键）
  const sampleNo = `SMP-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const sample = await prisma.sample.create({
    data: {
      sampleNo,
      supplierId,
      productId: productId ?? null,
      trackingNo: trackingNo ?? null,
      status: "SENT",
    },
  });

  return NextResponse.json(ok({ id: sample.id, sampleNo: sample.sampleNo, status: sample.status }));
}
