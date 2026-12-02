// 链上锚定服务（DB + 链 SDK 组合，供 anchors POST + confirm 重试端点复用）
// 状态机：PENDING/FAILED → 尝试上链 → CONFIRMED/FAILED；CONFIRMED 终态不可改
import { prisma } from "@/lib/prisma";
import { anchorPayloadOnChain } from "@/lib/chainAnchor";
import { canTransitionAnchor } from "@/lib/stateMachine";

// 对某条 anchor 尝试真实上链并更新状态机
export async function attemptAnchorOnChain(anchorId: string, payloadHash: string) {
  // 先读当前状态，校验状态机允许 PENDING/FAILED → CONFIRMED/FAILED
  const current = await prisma.blockchainAnchor.findUnique({ where: { id: anchorId } });
  if (!current) throw new Error("anchor 不存在");
  if (!canTransitionAnchor(current.anchorStatus, "CONFIRMED") && !canTransitionAnchor(current.anchorStatus, "FAILED")) {
    return current; // 终态 CONFIRMED 不可改，直接返回
  }

  const result = await anchorPayloadOnChain(payloadHash);
  if (result.status === "anchored" && result.txHash) {
    return prisma.blockchainAnchor.update({
      where: { id: anchorId },
      data: {
        chain: "ETH",
        anchorStatus: "CONFIRMED",
        txid: result.txHash,
        blockHeight: result.blockHeight ?? undefined,
        blockTime: new Date(),
        confirmedAt: new Date(),
      },
    });
  }
  // pending（链未配置）保持 PENDING；failed（链异常）标记 FAILED 待重试
  if (result.status === "failed") {
    return prisma.blockchainAnchor.update({
      where: { id: anchorId },
      data: { chain: "ETH", anchorStatus: "FAILED" },
    });
  }
  return current; // pending：保持 PENDING
}
