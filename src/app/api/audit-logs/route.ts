// GET /api/audit-logs — 审计日志查询（MIG_ADMIN，等保三级审计可查）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { ok, fail, Err } from "@/lib/error";

export const dynamic = "force-dynamic";

// GET 审计日志（仅 MIG_ADMIN 可查，等保三级：审计日志只读、不可删）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || user.role !== "MIG_ADMIN") {
    return NextResponse.json(fail(Err.FORBIDDEN, "仅管理员可查审计日志"), { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const action = sp.get("action") ?? undefined;
  const actorId = sp.get("actorId") ?? undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = Math.min(Math.max(1, Number(sp.get("pageSize") ?? 50) || 50), 200);

  const where = {
    ...(action ? { action: { contains: action } } : {}),
    ...(actorId ? { actorId } : {}),
  };

  const [total, list] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json(ok({ total, list }));
}
