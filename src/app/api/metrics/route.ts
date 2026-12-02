// GET /api/metrics — Prometheus 格式运行时指标（进程 uptime/内存/DB 可用，供 Uptime Kuma/Prometheus 拉取）
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const mem = process.memoryUsage();
  const dbOk = await prisma
    .$queryRaw`SELECT 1`
    .then(() => 1)
    .catch(() => 0);

  const metrics = [
    "# HELP process_uptime_seconds 进程运行秒数",
    "# TYPE process_uptime_seconds gauge",
    `process_uptime_seconds ${process.uptime().toFixed(0)}`,
    "# HELP process_resident_memory_bytes RSS 内存",
    "# TYPE process_resident_memory_bytes gauge",
    `process_resident_memory_bytes ${mem.rss}`,
    "# HELP process_heap_used_bytes 堆内存",
    "# TYPE process_heap_used_bytes gauge",
    `process_heap_used_bytes ${mem.heapUsed}`,
    "# HELP db_up 数据库可用(1/0)",
    "# TYPE db_up gauge",
    `db_up ${dbOk}`,
  ].join("\n");

  return new NextResponse(metrics, { headers: { "Content-Type": "text/plain; version=0.0.4" } });
}
