// 证书过期预警扫描（金鱼 drift 1.4 修复：expiry.ts 纯函数死代码 → 落地扫描）
// 分档 D90/D60/D30/D7/EXPIRED，每证书每级别只提醒一次（UNIQUE(certificationId, alertLevel)）
import { prisma } from "./prisma";
import { classifyExpiry, daysUntilExpiry } from "./expiry";

// 扫描即将过期/已过期的 ACTIVE 证书，生成 CertExpiryAlert 记录
export async function scanExpiry(): Promise<number> {
  const activeCerts = await prisma.certification.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, certNo: true, validTo: true },
  });

  let created = 0;
  for (const cert of activeCerts) {
    const days = daysUntilExpiry(cert.validTo);
    const tier = classifyExpiry(days);
    if (tier === "NONE") continue; // 超过 90 天不预警

    // 幂等：UNIQUE(certificationId, alertLevel) 保证每级别只提醒一次
    await prisma.certExpiryAlert.upsert({
      where: { certificationId_alertLevel: { certificationId: cert.id, alertLevel: tier as never } },
      update: {},
      create: {
        certificationId: cert.id,
        alertLevel: tier as never,
        dueDate: cert.validTo,
        notifiedTo: [],
        status: "PENDING",
      },
    });
    created++;
  }

  return created;
}
