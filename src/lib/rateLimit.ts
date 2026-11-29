// 内存 IP 限流（固定窗口 + 过期清理，单实例够用；多实例部署换 Redis）
// 对齐 Phase 3 合规修正：公开核验放弃设备指纹，用 IP 限流 + CAPTCHA 防刷
// 铁律：fail-closed 由调用方实现（限流触发返回 42901，不静默放行）
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// 固定窗口限流：windowMs 内最多 max 次。返回 true=放行，false=限流。
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count++;

  // 清理过期桶（防内存无界增长）
  if (buckets.size > 10000) {
    for (const [k, v] of buckets) {
      if (now >= v.resetAt) buckets.delete(k);
    }
  }

  return b.count <= max;
}

// 从请求提取客户端 IP（优先 X-Forwarded-For，回退直连）
export function clientIp(req: { headers: Headers }): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}
