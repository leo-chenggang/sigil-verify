// 状态机纯函数（5 组）
// 手册铁律：状态流转 + 顺序校验集中到纯函数，不散落 if-else；幂等 = updateMany WHERE status=当前态
import {
  SampleStatus,
  SupplierAuditStatus,
  CertStatus,
  AnchorStatus,
  BatchStatus,
} from "@prisma/client";

// ── 1. 样品状态机（SENT→RECEIVED→SHOOTING→SHOOT_DONE→LISTED，异常 REJECTED/RETURNED）──
const sampleTransitions: Record<SampleStatus, SampleStatus[]> = {
  SENT: ["RECEIVED", "REJECTED"],
  RECEIVED: ["SHOOTING", "RETURNED"],
  SHOOTING: ["SHOOT_DONE", "RETURNED"],
  SHOOT_DONE: ["LISTED"],
  LISTED: [], // 终态（禁止回退/改拍，防已上架样品被替换）
  REJECTED: [], // 终态（须重新寄样，新建记录）
  RETURNED: [], // 终态
};

export function canTransitionSample(from: SampleStatus, to: SampleStatus): boolean {
  return sampleTransitions[from]?.includes(to) ?? false;
}

// ── 2. 商家审核状态机（9 态）──
const auditTransitions: Record<SupplierAuditStatus, SupplierAuditStatus[]> = {
  SUBMITTED: ["DOC_REVIEWING"],
  DOC_REVIEWING: ["DOC_REJECTED", "ONSITE_PENDING"],
  DOC_REJECTED: ["SUBMITTED"], // 重新提交资质
  ONSITE_PENDING: ["ONSITE_SCHEDULED"],
  ONSITE_SCHEDULED: ["ONSITE_DONE"],
  ONSITE_DONE: ["APPROVED", "REJECTED"],
  APPROVED: ["REVOKED"], // 撤销后不可回 DOC_REVIEWING
  REJECTED: [],
  REVOKED: [],
};

export function canTransitionAudit(from: SupplierAuditStatus, to: SupplierAuditStatus): boolean {
  return auditTransitions[from]?.includes(to) ?? false;
}

// ── 3. 证书状态机（ACTIVE→SUSPENDED/REVOKED/EXPIRED，SUSPENDED→ACTIVE/REVOKED）──
const certTransitions: Record<CertStatus, CertStatus[]> = {
  ACTIVE: ["SUSPENDED", "REVOKED", "EXPIRED"],
  SUSPENDED: ["ACTIVE", "REVOKED"],
  REVOKED: [], // 终态（不可复活，重新认证发新编号）
  EXPIRED: [], // 终态（不可回 ACTIVE）
};

export function canTransitionCert(from: CertStatus, to: CertStatus): boolean {
  return certTransitions[from]?.includes(to) ?? false;
}

// ── 4. 链上锚定状态机（PENDING→CONFIRMED/FAILED，FAILED→PENDING 幂等重试）──
const anchorTransitions: Record<AnchorStatus, AnchorStatus[]> = {
  PENDING: ["CONFIRMED", "FAILED"],
  CONFIRMED: [], // 终态（不可改 txid）
  FAILED: ["PENDING"], // 幂等重试（同一 payloadHash）
};

export function canTransitionAnchor(from: AnchorStatus, to: AnchorStatus): boolean {
  return anchorTransitions[from]?.includes(to) ?? false;
}

// ── 5. 批次状态机（认证语义，Major-6 修正：物流状态留门户）──
const batchTransitions: Record<BatchStatus, BatchStatus[]> = {
  CREATED: ["BOUND"],
  BOUND: ["VERIFIED", "REVOKED"],
  VERIFIED: ["REVOKED"],
  REVOKED: [], // 终态
};

export function canTransitionBatch(from: BatchStatus, to: BatchStatus): boolean {
  return batchTransitions[from]?.includes(to) ?? false;
}
