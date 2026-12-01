// GET /api/verification-logs — 核验日志查询（MIG_ADMIN/CERT_OFFICER，复制检测闭环消费）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

export const dynamic = "force-dynamic";

// GET 核验日志（MIG 角色可查，复制检测闭环：异常频次核验可视化）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:cert:view")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const certNo = sp.get("certNo") ?? undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = Math.min(Math.max(1, Number(sp.get("pageSize") ?? 50) || 50), 200);

  const where = {
    ...(certNo ? { certNo: { contains: certNo } } : {}),
  };

  const [total, list, hot] = await Promise.all([
    prisma.verificationLog.count({ where }),
    prisma.verificationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    // 热点核验（复制检测消费点）：近 10 分钟高频核验的证书（潜在复制/异常）
    prisma.verificationLog.groupBy({
      by: ["certNo"],
      _count: { certNo: true },
      where: { createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } },
      orderBy: { _count: { certNo: "desc" } },
      take: 10,
    }),
  ]);

  return NextResponse.json(ok({ total, list, hot }));
}
