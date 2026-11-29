// 证书过期预警分档测试（expiry.ts：D90/D60/D30/D7/EXPIRED/NONE）
// 手册铁律：阈值边界必有测试，锁定分档边界不漂移
import { test } from "node:test";
import assert from "node:assert";
import { classifyExpiry, daysUntilExpiry } from "../src/lib/expiry";

test("分档阈值边界：D90（90 天）", () => {
  assert.equal(classifyExpiry(90), "D90");
  assert.equal(classifyExpiry(61), "D90");
});

test("分档阈值边界：D60（60 天）", () => {
  assert.equal(classifyExpiry(60), "D60");
  assert.equal(classifyExpiry(31), "D60");
});

test("分档阈值边界：D30（30 天）", () => {
  assert.equal(classifyExpiry(30), "D30");
  assert.equal(classifyExpiry(8), "D30");
});

test("分档阈值边界：D7（7 天）", () => {
  assert.equal(classifyExpiry(7), "D7");
  assert.equal(classifyExpiry(0), "D7");
});

test("分档阈值边界：EXPIRED（负数 = 已过期）", () => {
  assert.equal(classifyExpiry(-1), "EXPIRED");
  assert.equal(classifyExpiry(-365), "EXPIRED");
});

test("分档阈值边界：NONE（>90 天无预警）", () => {
  assert.equal(classifyExpiry(91), "NONE");
  assert.equal(classifyExpiry(365), "NONE");
});

test("daysUntilExpiry 计算（当天到期 = 0）", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  assert.equal(daysUntilExpiry(new Date("2026-01-11T00:00:00Z"), now), 10);
  assert.equal(daysUntilExpiry(new Date("2026-01-01T12:00:00Z"), now), 1); // 12h 后向上取整
  assert.equal(daysUntilExpiry(new Date("2025-12-31T23:00:00Z"), now), 0);
});
