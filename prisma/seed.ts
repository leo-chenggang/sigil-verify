// seed 幂等（手册：findFirst + create / upsert，重复 seed 不累积）
// 建 5 角色测试账号 + 测试商家 + 测试证书（含锚定，供公开核验演示）
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Test1234!", 10);

  // ── 测试账号（4 个 MIG 角色；权责分离：AUDITOR 取证 / CERT_OFFICER 决定）──
  const users = [
    { role: "MIG_ADMIN" as const, email: "admin@sigil.com", name: "MIG 管理员" },
    { role: "MIG_AUDITOR" as const, email: "auditor@sigil.com", name: "审核员" },
    { role: "MIG_PHOTOGRAPHER" as const, email: "photo@sigil.com", name: "拍摄员" },
    { role: "MIG_CERT_OFFICER" as const, email: "cert@sigil.com", name: "认证负责人" },
  ];

  for (const u of users) {
    const existing = await prisma.certUser.findFirst({ where: { email: u.email } });
    if (!existing) {
      await prisma.certUser.create({ data: { ...u, passwordHash } });
      console.log(`创建账号 ${u.email} (${u.role})`);
    }
  }

  // ── 测试商家（upsert 幂等，uscc 唯一）──
  const supplier = await prisma.certSupplier.upsert({
    where: { uscc: "914413000000000000" },
    update: {},
    create: {
      companyName: "惠东示例鞋业有限公司",
      uscc: "914413000000000000",
      licenseNo: "914413000000000000",
      contactName: "示例联系人",
    },
  });
  console.log(`测试商家 ${supplier.companyName} (id=${supplier.id})`);

  // ── 测试商家审核记录（APPROVED，供签发测试/演示，幂等：无 APPROVED 才建）──
  const approvedAudit = await prisma.supplierAudit.findFirst({
    where: { supplierId: supplier.id, status: "APPROVED" },
  });
  if (!approvedAudit) {
    await prisma.supplierAudit.create({
      data: {
        supplierId: supplier.id,
        status: "APPROVED",
        decisionNote: "测试数据：示例商家已通过审核（供签发演示）",
        reviewedAt: new Date(),
        validFrom: new Date("2026-01-01"),
        validTo: new Date("2027-01-01"),
      },
    });
    console.log("创建测试商家审核记录（APPROVED）");
  }

  // ── 测试证书（供公开核验演示，四态：有效 GENUINE）──
  const certNo = "SGL-2026-000138";
  const existingCert = await prisma.certification.findUnique({ where: { certNo } });
  if (!existingCert) {
    const cert = await prisma.certification.create({
      data: {
        certNo,
        certBody: "MIG_INHOUSE",
        supplierId: supplier.id,
        certType: "PRODUCT",
        scope: "轻工鞋类 · 第三方拍摄验真 + 批次检测",
        validFrom: new Date("2026-01-15"),
        validTo: new Date("2027-01-14"),
        status: "ACTIVE",
      },
    });
    // 链上锚定（降级路径：PENDING 先落哈希）+ 回填 Certification.anchorId
    const anchor = await prisma.blockchainAnchor.create({
      data: {
        anchorRefType: "CERTIFICATION",
        anchorRefId: cert.id,
        contentSha256: "a".repeat(64),
        payloadHash: "b".repeat(64),
        chain: "PENDING",
        anchorStatus: "PENDING",
      },
    });
    await prisma.certification.update({ where: { id: cert.id }, data: { anchorId: anchor.id } });
    console.log(`创建测试证书 ${certNo}（含锚定 PENDING）`);
  }

  // ── 测试过期证书（供公开核验演示 EXPIRED 态）──
  const expiredNo = "SGL-2025-000042";
  if (!(await prisma.certification.findUnique({ where: { certNo: expiredNo } }))) {
    await prisma.certification.create({
      data: {
        certNo: expiredNo,
        certBody: "MIG_INHOUSE",
        supplierId: supplier.id,
        certType: "PRODUCT",
        scope: "轻工鞋类",
        validFrom: new Date("2025-01-01"),
        validTo: new Date("2025-12-31"),
        status: "EXPIRED",
      },
    });
    console.log(`创建测试过期证书 ${expiredNo}`);
  }

  console.log("seed 完成（幂等）");

  // 幂等回填：有 anchor 但 anchorId 为 null 的证书，回填 anchorId（修复历史数据）
  const certAnchors = await prisma.blockchainAnchor.findMany({ where: { anchorRefType: "CERTIFICATION" } });
  for (const a of certAnchors) {
    await prisma.certification.updateMany({
      where: { id: a.anchorRefId, anchorId: null },
      data: { anchorId: a.id },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
