// 按钮级 RBAC 权限码（对齐拆解文档 §八）
// 权责分离（Major-5 修正）：AUDITOR 取证、CERT_OFFICER 决定（审核通过/驳回 + 证书签发）、ADMIN 兜底
import type { CertRole } from "@prisma/client";

export const PERMISSIONS: Record<string, CertRole[]> = {
  "verify:supplier:view": ["MIG_ADMIN", "MIG_AUDITOR", "MIG_CERT_OFFICER"],
  "verify:supplier:audit": ["MIG_CERT_OFFICER", "MIG_ADMIN"], // 决定权归 CERT_OFFICER（权责分离）
  "verify:supplier:record": ["MIG_AUDITOR"], // 取证（AUDITOR 提交 findings，权责分离「取证」半边）
  "verify:supplier:revoke": ["MIG_ADMIN"],
  "verify:sample:view": ["MIG_ADMIN", "MIG_PHOTOGRAPHER", "MIG_CERT_OFFICER"],
  "verify:sample:receive": ["MIG_PHOTOGRAPHER"],
  "verify:sample:shoot": ["MIG_PHOTOGRAPHER"],
  "verify:sample:upload": ["MIG_PHOTOGRAPHER"],
  "verify:sample:publish": ["MIG_ADMIN", "MIG_CERT_OFFICER"],
  "verify:cert:view": ["MIG_ADMIN", "MIG_AUDITOR", "MIG_CERT_OFFICER"],
  "verify:cert:create": ["MIG_CERT_OFFICER", "MIG_ADMIN"], // 对齐 STRIDE 矩阵 ADMIN=200（金鱼 drift 3.4）
  "verify:cert:suspend": ["MIG_CERT_OFFICER"],
  "verify:cert:revoke": ["MIG_ADMIN"],
  "verify:anchor:create": ["MIG_ADMIN", "MIG_CERT_OFFICER"],
  "verify:batch:create": ["MIG_ADMIN", "MIG_CERT_OFFICER"],
  "verify:alert:view": ["MIG_ADMIN", "MIG_CERT_OFFICER"],
  "verify:alert:ack": ["MIG_CERT_OFFICER"],
};

export function hasPermission(role: CertRole, perm: string): boolean {
  return PERMISSIONS[perm]?.includes(role) ?? false;
}
