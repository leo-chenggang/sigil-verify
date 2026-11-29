// SHA-256 哈希（服务端流式计算，对齐 Phase 1 逆向：服务端重算防伪造，不信前端哈希）
import { createHash } from "crypto";

// 文件/内容 SHA-256（返回 64-hex）
export function sha256Hex(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

// 规范化 payload 哈希（canonical JSON 键排序 → SHA-256，对齐拆解文档 §9.2）
// 作用：锚定 payload 的确定性哈希，任何键序变化不改变哈希值
export function payloadHash(obj: Record<string, unknown>): string {
  return sha256Hex(JSON.stringify(sortKeys(obj)));
}

// 递归键排序（canonical JSON）
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeys((value as Record<string, unknown>)[k]);
        return acc;
      }, {});
  }
  return value;
}
