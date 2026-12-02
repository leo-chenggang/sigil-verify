// POST /api/anchors/[id]/confirm — 链上锚定重试（PENDING/FAILED → 尝试上链 → CONFIRMED/FAILED）
// 状态机 FAILED→PENDING→CONFIRMED 的触发端点：链未配置/失败后，配好链再调用此端点幂等补上链
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { attemptAnchorOnChain } from "@/lib/anchorService";
import { ok, fail, Err } from "@/lib/error";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:anchor:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无锚定权限"), { status: 403 });
  }

  const { id } = await params;
  const anchor = await prisma.blockchainAnchor.findUnique({ where: { id } });
  if (!anchor) {
    return NextResponse.json(fail(Err.NOT_FOUND, "anchor 不存在"), { status: 404 });
  }
  if (anchor.anchorStatus === "CONFIRMED") {
    return NextResponse.json(fail(Err.STATE, "已 CONFIRMED 终态，不可重试"), { status: 409 });
  }

  // 幂等重试：同一 payloadHash 重新上链
  const updated = await attemptAnchorOnChain(anchor.id, anchor.payloadHash);

  return NextResponse.json(
    ok({ id: updated.id, anchorStatus: updated.anchorStatus, txid: updated.txid })
  );
}
