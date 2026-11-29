// POST /api/suppliers/[id]/qualifications — 资质上传（SUPPLIER 自己的 / MIG）
// 上传/存储链落地（金鱼 drift 1.1）：文件落盘 + SHA-256 落库，同类资质 upsert 覆盖
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { canAccessSupplier } from "@/lib/resolve";
import { saveUploadedFile, extFromMime } from "@/lib/storage";
import { ok, fail, Err } from "@/lib/error";

type Params = { params: Promise<{ id: string }> };

const QUAL_TYPES = ["BUSINESS_LICENSE", "USCC", "FACTORY_PHOTO", "TAX_REG", "EXPORT_LICENSE", "OTHER"];

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user) {
    return NextResponse.json(fail(Err.UNAUTHORIZED, "未认证"), { status: 401 });
  }
  // 多主体隔离：SUPPLIER 只能传自己的资质，MIG 治理端全量
  if (!canAccessSupplier(user.role, user.supplierId, id)) {
    return NextResponse.json(fail(Err.FORBIDDEN, "越权：只能上传自己的资质"), { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  const qualType = form?.get("qualType") as string | null;

  if (!file || !qualType) {
    return NextResponse.json(fail(Err.PARAM, "file/qualType 必填"), { status: 400 });
  }
  if (!QUAL_TYPES.includes(qualType)) {
    return NextResponse.json(fail(Err.PARAM, "qualType 非法（BUSINESS_LICENSE/USCC/FACTORY_PHOTO/TAX_REG/EXPORT_LICENSE/OTHER）"), { status: 400 });
  }
  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json(fail(Err.PARAM, "文件大小超过 20MB 限制"), { status: 400 });
  }

  // 服务端重算 SHA-256（不信前端哈希）+ 落盘
  const buf = Buffer.from(await file.arrayBuffer());
  const { fileUrl, contentSha256, fileSize } = await saveUploadedFile(buf, extFromMime(file.type));

  // 同类资质唯一（upsert 覆盖旧文件）
  const q = await prisma.supplierQualification.upsert({
    where: { supplierId_qualType: { supplierId: id, qualType: qualType as never } },
    update: { fileUrl, fileSha256: contentSha256, fileSize: BigInt(fileSize), uploadedBy: user.id },
    create: {
      supplierId: id,
      qualType: qualType as never,
      fileUrl,
      fileSha256: contentSha256,
      fileSize: BigInt(fileSize),
      uploadedBy: user.id,
    },
  });

  return NextResponse.json(ok({ id: q.id, qualType: q.qualType, contentSha256, fileUrl }));
}
