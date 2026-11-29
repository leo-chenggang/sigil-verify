// SHA-256 哈希校验测试（hash.ts：sha256Hex + canonical payloadHash）
// 手册铁律：服务端重算哈希防伪造；canonical JSON 键排序保证确定性
import { test } from "node:test";
import assert from "node:assert";
import { sha256Hex, payloadHash } from "../src/lib/hash";

test("sha256Hex 返回 64-hex（已知向量 abc）", () => {
  const expected = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  assert.equal(sha256Hex("abc"), expected);
});

test("sha256Hex(Buffer) 与 sha256Hex(string) 结果一致（同内容同哈希）", () => {
  assert.equal(sha256Hex(Buffer.from("hello")), sha256Hex("hello"));
});

test("payloadHash 键排序：{b,a} 与 {a,b} 哈希一致（canonical）", () => {
  assert.equal(payloadHash({ b: 1, a: 2 }), payloadHash({ a: 2, b: 1 }));
});

test("payloadHash 嵌套对象键排序也一致", () => {
  const a = payloadHash({ outer: { z: 1, a: 2 }, top: 3 });
  const b = payloadHash({ top: 3, outer: { a: 2, z: 1 } });
  assert.equal(a, b);
});

test("payloadHash 数组保持顺序（键排序不作用于数组元素序）", () => {
  assert.notEqual(payloadHash([1, 2, 3]), payloadHash([3, 2, 1]));
});

test("payloadHash 值不同 → 哈希不同（防篡改）", () => {
  assert.notEqual(payloadHash({ certNo: "SGL-001" }), payloadHash({ certNo: "SGL-002" }));
});
