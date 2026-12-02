// 以太坊 EVM 上鏈存證（0 值交易 + calldata 存 payloadHash）
// 逆向區塊鏈存證平台（anchor 模式）：把 payloadHash 寫入鏈上交易，任何人憑 txHash 在 Etherscan 驗證
// 降級策略：鏈未配置/不可用 → anchorStatus=PENDING/FAILED，不阻斷認證流程（鐵律：禁硬編碼密鑰，密鑰只在環境變量）
import { ethers } from "ethers";
import { logger } from "@/lib/logger";

export interface AnchorResult {
  status: "anchored" | "pending" | "failed";
  txHash?: string;
  blockHeight?: number;
  error?: string;
}

// 把 64-hex payloadHash 真實上鏈（EVM 0 值交易 + calldata 存 32 字節哈希）
export async function anchorPayloadOnChain(payloadHash: string): Promise<AnchorResult> {
  const rpcUrl = process.env.ANCHOR_RPC_URL;
  const privateKey = process.env.ANCHOR_PRIVATE_KEY;
  const anchorAddress = process.env.ANCHOR_ADDRESS; // 可選：存證目標地址，默認發起錢包自身

  // 鏈未配置：降級 pending，不阻斷（已落哈希，可後補上鏈）
  if (!rpcUrl || !privateKey) {
    return { status: "pending", error: "鏈未配置（缺 ANCHOR_RPC_URL / ANCHOR_PRIVATE_KEY）" };
  }

  try {
    // 默認 Sepolia 11155111（可切主網 1）；staticNetwork 禁用網絡檢測重試（避免 RPC 不可用時無限重試）
    const chainId = parseInt(process.env.ANCHOR_CHAIN_ID || "11155111", 10);
    const provider = new ethers.JsonRpcProvider(rpcUrl, chainId, { staticNetwork: true });
    const wallet = new ethers.Wallet(privateKey, provider);
    // 0 值交易：to = 存證地址（默認自身），data = 32 字節哈希（0x + 64 hex）
    const tx = await wallet.sendTransaction({
      to: anchorAddress || wallet.address,
      data: "0x" + payloadHash,
      value: 0,
    });
    const receipt = await tx.wait(1); // 等 1 個確認（~12s）
    if (!receipt) return { status: "failed", error: "交易未確認（receipt null）" };
    return { status: "anchored", txHash: receipt.hash, blockHeight: receipt.blockNumber };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error("链上锚定失败", undefined, { error: msg, payloadHash });
    return { status: "failed", error: msg };
  }
}

// 區塊瀏覽器基礎 URL（Etherscan）：按 chainId 決定主網/測試網，環境變量可覆蓋
export function explorerBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_BLOCKCHAIN_EXPLORER) {
    return process.env.NEXT_PUBLIC_BLOCKCHAIN_EXPLORER;
  }
  const chainId = parseInt(process.env.ANCHOR_CHAIN_ID || "11155111", 10);
  return chainId === 1 ? "https://etherscan.io/tx/" : "https://sepolia.etherscan.io/tx/";
}
