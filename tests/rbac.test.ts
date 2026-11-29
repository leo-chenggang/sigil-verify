// 鉴权矩阵测试（rbac.ts 权限码 + 权责分离）
// 手册铁律：核心逻辑（鉴权/枚举/状态机/阈值）必有测试；权责分离是 Blocker 级铁律
import { test } from "node:test";
import assert from "node:assert";
import { PERMISSIONS, hasPermission } from "../src/lib/rbac";

test("权责分离：CERT_OFFICER 可签发证书，AUDITOR 不可（取证 ≠ 决定）", () => {
  assert.equal(hasPermission("MIG_CERT_OFFICER", "verify:cert:create"), true);
  assert.equal(hasPermission("MIG_AUDITOR", "verify:cert:create"), false);
});

test("权责分离：审核决定权归 CERT_OFFICER，PHOTOGRAPHER 不可", () => {
  assert.equal(hasPermission("MIG_CERT_OFFICER", "verify:supplier:audit"), true);
  assert.equal(hasPermission("MIG_PHOTOGRAPHER", "verify:supplier:audit"), false);
  assert.equal(hasPermission("MIG_AUDITOR", "verify:supplier:audit"), false);
});

test("权责分离：拍摄/收样归 PHOTOGRAPHER，CERT_OFFICER 不可", () => {
  assert.equal(hasPermission("MIG_PHOTOGRAPHER", "verify:sample:shoot"), true);
  assert.equal(hasPermission("MIG_CERT_OFFICER", "verify:sample:shoot"), false);
});

test("ADMIN 兜底：证书撤销/样品发布/锚定均可", () => {
  assert.equal(hasPermission("MIG_ADMIN", "verify:cert:revoke"), true);
  assert.equal(hasPermission("MIG_ADMIN", "verify:sample:publish"), true);
  assert.equal(hasPermission("MIG_ADMIN", "verify:anchor:create"), true);
});

test("SUPPLIER 无任何 MIG 内部权限", () => {
  assert.equal(hasPermission("SUPPLIER", "verify:cert:create"), false);
  assert.equal(hasPermission("SUPPLIER", "verify:supplier:audit"), false);
  assert.equal(hasPermission("SUPPLIER", "verify:anchor:create"), false);
});

test("未知权限码 → false（不静默放行）", () => {
  assert.equal(hasPermission("MIG_ADMIN", "verify:unknown:perm"), false);
});

test("权限码矩阵完整性：所有权限码均有非空角色列表", () => {
  for (const [perm, roles] of Object.entries(PERMISSIONS)) {
    assert.ok(roles.length > 0, `权限码 ${perm} 角色列表为空`);
  }
  assert.equal(Object.keys(PERMISSIONS).length, 16);
});
