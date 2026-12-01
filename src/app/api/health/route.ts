// GET /api/health — 健康检查端点（大型项目标准：供监控/Uptime Kuma 探测服务 + DB 状态）
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbOk = true;
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbOk = false;
  }
  const latencyMs = Date.now() - startedAt;

  const healthy = dbOk;
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "sigil-verify",
      db: dbOk ? "up" : "down",
      latencyMs,
      ts: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
