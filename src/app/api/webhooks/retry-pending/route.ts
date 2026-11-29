// POST /api/webhooks/retry-pending — DLQ 重试（MIG_ADMIN 手动触发，重试未送达的徽章回链）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

const PORTAL_CALLBACK_URL = process.env.SIGIL_PORTAL_CALLBACK_URL ?? "http://146.56.232.148:3004";

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:cert:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  // 拉取未送达的 DLQ 事件（最多 50 条）
  const pending = await prisma.webhookDelivery.findMany({
    where: { delivered: false },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  let retried = 0;
  for (const d of pending) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${PORTAL_CALLBACK_URL}/api/verify/certifications/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `${d.certNo}:${d.status}`,
        },
        body: JSON.stringify({ certNo: d.certNo, status: d.status }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        await prisma.webhookDelivery.update({ where: { id: d.id }, data: { delivered: true, deliveredAt: new Date() } });
        retried++;
      } else {
        await prisma.webhookDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, lastError: `HTTP ${res.status}` } });
      }
    } catch (e) {
      await prisma.webhookDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, lastError: String(e) } });
    }
  }

  return NextResponse.json(ok({ pending: pending.length, retried }));
}
