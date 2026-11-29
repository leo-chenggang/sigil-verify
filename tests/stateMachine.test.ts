// 状态机纯函数测试（node:test + tsx 跑）
// 手册铁律：核心逻辑（鉴权/枚举/状态机/阈值/跨层不变量）必有测试
import { test } from "node:test";
import assert from "node:assert";
import {
  canTransitionSample,
  canTransitionAudit,
  canTransitionCert,
  canTransitionAnchor,
  canTransitionBatch,
} from "../src/lib/stateMachine";

// ── 样品状态机 ──
test("样品状态机：正常流转 SENT→RECEIVED→SHOOTING→SHOOT_DONE→LISTED", () => {
  assert.ok(canTransitionSample("SENT", "RECEIVED"));
  assert.ok(canTransitionSample("RECEIVED", "SHOOTING"));
  assert.ok(canTransitionSample("SHOOTING", "SHOOT_DONE"));
  assert.ok(canTransitionSample("SHOOT_DONE", "LISTED"));
});

test("样品状态机：禁止跳拍（SENT→SHOOTING / RECEIVED→LISTED）", () => {
  assert.ok(!canTransitionSample("SENT", "SHOOTING")); // 未收货不可拍
  assert.ok(!canTransitionSample("RECEIVED", "LISTED")); // 必须先 SHOOTING→SHOOT_DONE
});

test("样品状态机：终态禁止回退（LISTED/REJECTED/RETURNED）", () => {
  assert.ok(!canTransitionSample("LISTED", "SHOOTING")); // 已上架禁止改拍
  assert.ok(!canTransitionSample("REJECTED", "RECEIVED"));
  assert.ok(!canTransitionSample("RETURNED", "SHOOTING"));
});

// ── 商家审核状态机 ──
test("审核状态机：正常流转 SUBMITTED→DOC_REVIEWING→ONSITE_PENDING→…→APPROVED", () => {
  assert.ok(canTransitionAudit("SUBMITTED", "DOC_REVIEWING"));
  assert.ok(canTransitionAudit("DOC_REVIEWING", "ONSITE_PENDING"));
  assert.ok(canTransitionAudit("ONSITE_PENDING", "ONSITE_SCHEDULED"));
  assert.ok(canTransitionAudit("ONSITE_SCHEDULED", "ONSITE_DONE"));
  assert.ok(canTransitionAudit("ONSITE_DONE", "APPROVED"));
});

test("审核状态机：APPROVED 后不可直接回 DOC_REVIEWING（须 REVOKED）", () => {
  assert.ok(!canTransitionAudit("APPROVED", "DOC_REVIEWING"));
  assert.ok(canTransitionAudit("APPROVED", "REVOKED"));
});

// ── 证书状态机 ──
test("证书状态机：ACTIVE→SUSPENDED/REVOKED/EXPIRED，SUSPENDED→ACTIVE/REVOKED", () => {
  assert.ok(canTransitionCert("ACTIVE", "SUSPENDED"));
  assert.ok(canTransitionCert("ACTIVE", "REVOKED"));
  assert.ok(canTransitionCert("ACTIVE", "EXPIRED"));
  assert.ok(canTransitionCert("SUSPENDED", "ACTIVE")); // 恢复
  assert.ok(canTransitionCert("SUSPENDED", "REVOKED"));
});

test("证书状态机：终态禁止复活（REVOKED/EXPIRED）", () => {
  assert.ok(!canTransitionCert("REVOKED", "ACTIVE")); // 撤销不可复活
  assert.ok(!canTransitionCert("EXPIRED", "ACTIVE")); // 过期不可回
});

// ── 锚定状态机 ──
test("锚定状态机：PENDING→CONFIRMED/FAILED，FAILED→PENDING 幂等重试", () => {
  assert.ok(canTransitionAnchor("PENDING", "CONFIRMED"));
  assert.ok(canTransitionAnchor("PENDING", "FAILED"));
  assert.ok(canTransitionAnchor("FAILED", "PENDING")); // 幂等重试
  assert.ok(!canTransitionAnchor("CONFIRMED", "PENDING")); // 确认后不可回退
});

// ── 批次状态机（认证语义）──
test("批次状态机：CREATED→BOUND→VERIFIED→REVOKED", () => {
  assert.ok(canTransitionBatch("CREATED", "BOUND"));
  assert.ok(canTransitionBatch("BOUND", "VERIFIED"));
  assert.ok(canTransitionBatch("BOUND", "REVOKED"));
  assert.ok(canTransitionBatch("VERIFIED", "REVOKED"));
  assert.ok(!canTransitionBatch("CREATED", "VERIFIED")); // 不能跳过 BOUND
});
