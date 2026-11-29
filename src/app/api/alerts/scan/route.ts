// POST /api/alerts/scan — 触发过期预警扫描（CERT_OFFICER/ADMIN，或 cron 调用）
// 金鱼 drift 1.4 修复：cron 扫描入口（系统 cron / Vercel cron 定时调用此端点）
import { NextRequest, NextResponse } from "next/server";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { scanExpiry } from "@/lib/expiryScan";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:alert:view")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const created = await scanExpiry();
  return NextResponse.json(ok({ scanned: true, created }));
}
