// GET /api/alerts — 过期预警列表（CERT_OFFICER/ADMIN）
// 金鱼 drift 1.4 修复：verify:alert:view 权限码 + CertExpiryAlert 表无消费者
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

export const dynamic = "force-dynamic"; // 读数据库 GET 防缓存（pitfall 42）

export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:alert:view")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const alerts = await prisma.certExpiryAlert.findMany({
    include: { certification: { select: { certNo: true, validTo: true } } },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json(ok({ list: alerts }));
}
