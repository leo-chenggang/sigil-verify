// 证书过期预警分档（对齐步骤清单 Phase 4 步骤 21「智能算法」）
// 分档：D90 / D60 / D30 / D7 / EXPIRED，无预警返回 NONE
// 纯函数（可单测），预警阈值边界由测试锁定
export type ExpiryTier = "NONE" | "D90" | "D60" | "D30" | "D7" | "EXPIRED";

// 按剩余天数分档（daysUntil < 0 = 已过期）
export function classifyExpiry(daysUntil: number): ExpiryTier {
  if (daysUntil < 0) return "EXPIRED";
  if (daysUntil <= 7) return "D7";
  if (daysUntil <= 30) return "D30";
  if (daysUntil <= 60) return "D60";
  if (daysUntil <= 90) return "D90";
  return "NONE";
}

// 从有效期截止日算剩余天数（向上取整，当天到期算 0 → EXPIRED 边界）
export function daysUntilExpiry(validTo: Date, now: Date = new Date()): number {
  const diffMs = validTo.getTime() - now.getTime();
  return Math.ceil(diffMs / 86_400_000);
}
