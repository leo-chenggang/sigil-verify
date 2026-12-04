// GET/POST /api/certifications — 证书列表（MIG 角色）+ 签发（CERT_OFFICER，权责分离）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";
import { notifyPortalCertStatus } from "@/lib/portalCallback";
import { writeAuditLog } from "@/lib/auditLog";
import { cacheInvalidate } from "@/lib/cache";

export const dynamic = "force-dynamic"; // 读数据库 GET 防缓存（pitfall 42）

// GET 列表（MIG 角色，含多维搜索：certNo/商家名/品类）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  // SSO 兜底已统一在 verifyToken 内 resolve，此内联兜底保留作防御性双字段匹配（uscc 或 licenseNo）
  if (user?.role === "SUPPLIER" && !user.supplierId && user.supplierLicenseNo) {
    const supplier = await prisma.certSupplier.findFirst({ where: { OR: [{ uscc: user.supplierLicenseNo }, { licenseNo: user.supplierLicenseNo }] } });
    if (supplier) user.supplierId = supplier.id;
  }
  if (!user || (!hasPermission(user.role, "verify:cert:view") && user.role !== "SUPPLIER")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const keyword = sp.get("keyword") ?? undefined;
  const status = sp.get("status") ?? undefined;
  if (status && !["ACTIVE", "SUSPENDED", "REVOKED", "EXPIRED"].includes(status)) {
    return NextResponse.json(fail(Err.PARAM, "status 非法（ACTIVE/SUSPENDED/REVOKED/EXPIRED）"), { status: 400 });
  }
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = Math.min(Math.max(1, Number(sp.get("pageSize") ?? 20) || 20), 100);

  // 多主体隔离读路径（金鱼 drift 4.2 修复）：SUPPLIER 只读自己的证书
  if (user.role === "SUPPLIER" && !user.supplierId) {
    return NextResponse.json(fail(Err.FORBIDDEN, "商家主体标识缺失"), { status: 403 });
  }

  const where = {
    ...(status ? { status: status as never } : {}),
    ...(user.role === "SUPPLIER" ? { supplierId: user.supplierId } : {}),
    ...(keyword
      ? {
          OR: [
            { certNo: { contains: keyword } },
            { supplier: { companyName: { contains: keyword } } },
            { product: { category: { contains: keyword } } }, // 品类维度（金鱼 drift 2.3 修复）
            { product: { name: { contains: keyword } } }, // 型号/名称维度
          ],
        }
      : {}),
  };

  const [total, list] = await Promise.all([
    prisma.certification.count({ where }),
    prisma.certification.findMany({
      where,
      include: { supplier: { select: { companyName: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json(ok({ total, list }));
}

// POST 签发证书（CERT_OFFICER，权责分离：审核员取证 ≠ 认证负责人决定）
export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:cert:create")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无签发权限"), { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { certNo, certBody, supplierId, productId, certType, scope, validFrom, validTo, isVoluntary, origin, material, manufactureDate } =
    body ?? {};

  // 参数校验
  if (!certNo || !supplierId || !scope || !validFrom || !validTo) {
    return NextResponse.json(fail(Err.PARAM, "certNo/supplierId/scope/validFrom/validTo 必填"), { status: 400 });
  }
  const vf = new Date(validFrom);
  const vt = new Date(validTo);
  if (Number.isNaN(vf.getTime()) || Number.isNaN(vt.getTime())) {
    return NextResponse.json(fail(Err.PARAM, "validFrom/validTo 日期格式非法"), { status: 400 });
  }
  if (vt <= vf) {
    return NextResponse.json(fail(Err.PARAM, "validTo 必须大于 validFrom"), { status: 400 });
  }

  // certNo 唯一（核验主键）
  const dup = await prisma.certification.findUnique({ where: { certNo } });
  if (dup) {
    return NextResponse.json(fail(Err.PARAM, "证书编号已存在"), { status: 400 });
  }

  // 签发前校验商家已 APPROVED（权责分离防「谁决定」，这里防「决定对象不合规」——Major 修复）
  const latestAudit = await prisma.supplierAudit.findFirst({
    where: { supplierId },
    orderBy: { createdAt: "desc" },
  });
  if (!latestAudit || latestAudit.status !== "APPROVED") {
    return NextResponse.json(fail(Err.STATE, "商家未通过审核（须 APPROVED），不可签发证书"), { status: 409 });
  }

  const cert = await prisma.certification.create({
    data: {
      certNo,
      certBody: certBody ?? "MIG_INHOUSE",
      supplierId,
      productId: productId ?? null,
      certType: certType ?? "PRODUCT",
      scope,
      validFrom: vf,
      validTo: vt,
      isVoluntary: isVoluntary ?? false,
      origin: origin ?? null,
      material: material ?? null,
      manufactureDate: manufactureDate ? new Date(manufactureDate) : null,
      status: "ACTIVE",
    },
  });

  // 徽章回链（方案③第二阶段）：签发后回调门户回写 Product.certStatus（fire-and-forget 不阻塞主流程）
  void notifyPortalCertStatus({ certNo, status: "ACTIVE" });
  // 缓存失效（新证书签发，核验结果从 DB 重新读）
  cacheInvalidate(`cert:${certNo}`);

  // 审计（等保三级）：签发写审计日志
  await writeAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "cert.issue",
    targetType: "CERTIFICATION",
    targetId: cert.id,
    afterJson: JSON.stringify({ certNo, supplierId, scope, validFrom, validTo }),
    ip: req.headers.get("x-forwarded-for") ?? "",
  });

  return NextResponse.json(ok({ id: cert.id, certNo: cert.certNo }));
}
