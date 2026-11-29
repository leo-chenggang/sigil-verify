// GET/POST /api/certifications — 证书列表（MIG 角色）+ 签发（CERT_OFFICER，权责分离）
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { ok, fail, Err } from "@/lib/error";

// GET 列表（MIG 角色，含多维搜索：certNo/商家名/品类）
export async function GET(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:cert:view")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无权限"), { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const keyword = sp.get("keyword") ?? undefined;
  const status = sp.get("status") ?? undefined;
  const page = Number(sp.get("page") ?? 1);
  const pageSize = Number(sp.get("pageSize") ?? 20);

  const where = {
    ...(status ? { status: status as never } : {}),
    ...(keyword
      ? {
          OR: [
            { certNo: { contains: keyword } },
            { supplier: { companyName: { contains: keyword } } },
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
  const { certNo, certBody, supplierId, productId, certType, scope, validFrom, validTo, isVoluntary } =
    body ?? {};

  // 参数校验
  if (!certNo || !supplierId || !scope || !validFrom || !validTo) {
    return NextResponse.json(fail(Err.PARAM, "certNo/supplierId/scope/validFrom/validTo 必填"), { status: 400 });
  }
  const vf = new Date(validFrom);
  const vt = new Date(validTo);
  if (vt <= vf) {
    return NextResponse.json(fail(Err.PARAM, "validTo 必须大于 validFrom"), { status: 400 });
  }

  // certNo 唯一（核验主键）
  const dup = await prisma.certification.findUnique({ where: { certNo } });
  if (dup) {
    return NextResponse.json(fail(Err.PARAM, "证书编号已存在"), { status: 400 });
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
      status: "ACTIVE",
    },
  });

  return NextResponse.json(ok({ id: cert.id, certNo: cert.certNo }));
}
