// 多主体隔离 resolve（手册铁律：角色 + 主体双重过滤，禁假设单一主体）
import type { CertRole } from "@prisma/client";

// 商家按主体隔离：SUPPLIER 角色只能访问自己的 CertSupplier
// MIG 角色（ADMIN/AUDITOR/PHOTOGRAPHER/CERT_OFFICER）为治理端单一主体，全量可见
export function resolveCertSupplierFilter(role: CertRole, supplierId: string | undefined) {
  if (role === "SUPPLIER") {
    // 商家必须带主体标识，否则禁止（防越权）
    return supplierId ? { id: supplierId } : null;
  }
  // MIG 治理端全量（单一主体，不适用多主体隔离铁律）
  return undefined;
}

// 创建/操作校验：SUPPLIER 只能操作自己的主体，越权返回 false
// 与 resolveCertSupplierFilter（查询 where）互补：一个管查、一个管写
export function canAccessSupplier(
  role: CertRole,
  userSupplierId: string | undefined,
  targetSupplierId: string
): boolean {
  if (role === "SUPPLIER") {
    return userSupplierId === targetSupplierId;
  }
  return true; // MIG 治理端全量
}
