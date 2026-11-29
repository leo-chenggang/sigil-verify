// 操作日志（180 天审计，追加式，变更前后快照）
// 金鱼 drift 1.9 修复：抵赖（Repudiation）防线在数据层缺位，补 OperationLog/AuditLog
import { prisma } from "./prisma";

type AuditLogInput = {
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  beforeJson?: string;
  afterJson?: string;
  ip?: string;
};

// 追加式写审计日志（不覆盖、不删除，180 天后由清理任务归档）
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({ data: input });
  } catch (e) {
    // 审计日志写失败不阻断主流程（但记录到 stderr 便于排查）
    console.error("[auditLog] 写入失败", e);
  }
}
