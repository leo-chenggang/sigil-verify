// 内存缓存（单机 LRU，带 TTL + 主动失效）
// 用于公开核验高频读（证书状态查询）——低频变更，缓存 60s 显著降 DB 压力
// 状态变更（签发/暂停/撤销）时主动 invalidate，最多 60s 延迟（可接受）
type Entry = { value: unknown; expiresAt: number };

const store = new Map<string, Entry>();
const DEFAULT_TTL = 60_000; // 60s

export function cacheGet<T>(key: string): T | undefined {
  const e = store.get(key);
  if (!e) return undefined;
  if (Date.now() > e.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return e.value as T;
}

export function cacheSet(key: string, value: unknown, ttlMs = DEFAULT_TTL): void {
  // 简单容量保护：超过 10000 条清空（防内存泄漏）
  if (store.size > 10000) store.clear();
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// 主动失效（按前缀）：证书状态变更时清对应 cert:* 缓存
export function cacheInvalidate(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
