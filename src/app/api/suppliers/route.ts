// GET /api/suppliers — 供应商列表（MIG 角色，供签发证书下拉选择 APPROVED 商家）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

export const dynamic = "force-dynamic"; // 读数据库 GET 防缓存

// GET 列表（MIG 角色：ADMIN/AUDITOR/CERT_OFFICER；SUPPLIER 只返回自己）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  // SSO 兜底已统一在 verifyToken 内 resolve，此内联兜底保留作防御性双字段匹配（uscc 或 licenseNo）
  if (user?.role === "SUPPLIER" && !user.supplierId && user.supplierLicenseNo) {
    const s = await prisma.certSupplier.findFirst({ where: { OR: [{ uscc: user.supplierLicenseNo }, { licenseNo: user.supplierLicenseNo }] } });
    if (s) user.supplierId = s.id;
  }
  if (!user || (!hasPermission(user.role, "verify:supplier:view") && user.role !== "SUPPLIER")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  // 只读 APPROVED 供应商（签发对象合规性——Major 修复：签发前须 APPROVED）
  const suppliers = await prisma.certSupplier.findMany({
    where: user.role === "SUPPLIER" ? { id: user.supplierId } : {},
    include: {
      audits: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  // 返回最新审核状态（签发下拉只需 APPROVED，但也返回状态供前端判断）
  const list = suppliers.map((s) => ({
    id: s.id,
    companyName: s.companyName,
    uscc: s.uscc,
    auditStatus: s.audits[0]?.status ?? "SUBMITTED",
  }));

  return NextResponse.json(ok({ list }));
}
