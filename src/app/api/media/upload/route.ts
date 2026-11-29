// POST /api/media/upload — 拍摄产物上传（PHOTOGRAPHER，绑定拍摄任务）
// 上传/存储链落地（金鱼 drift 1.3）：4 类拍摄产物（3D/照片/视频/微距）落盘 + 哈希落库
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, extractToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { saveUploadedFile, extFromMime } from "@/lib/storage";
import { ok, fail, Err } from "@/lib/error";

const ASSET_TYPES = ["THREE_D_SCAN", "PHOTO", "VIDEO", "MACRO_DETAIL"];

export async function POST(req: NextRequest) {
  const token = extractToken(req.headers.get("authorization"));
  const user = token ? await verifyToken(token) : null;
  if (!user || !hasPermission(user.role, "verify:sample:upload")) {
    return NextResponse.json(fail(Err.FORBIDDEN, "无上传权限（拍摄员）"), { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  const taskId = form?.get("taskId") as string | null;
  const assetType = form?.get("assetType") as string | null;

  if (!file || !taskId || !assetType) {
    return NextResponse.json(fail(Err.PARAM, "file/taskId/assetType 必填"), { status: 400 });
  }
  if (!ASSET_TYPES.includes(assetType)) {
    return NextResponse.json(fail(Err.PARAM, "assetType 非法（THREE_D_SCAN/PHOTO/VIDEO/MACRO_DETAIL）"), { status: 400 });
  }
  if (file.size > 100 * 1024 * 1024) {
    return NextResponse.json(fail(Err.PARAM, "文件大小超过 100MB 限制"), { status: 400 });
  }

  // 服务端重算 SHA-256 + 落盘
  const buf = Buffer.from(await file.arrayBuffer());
  const { fileUrl, contentSha256, fileSize } = await saveUploadedFile(buf, extFromMime(file.type));

  // 防重复上传：同哈希已存在则返回已有记录（去重）
  const existing = await prisma.mediaAsset.findUnique({ where: { contentSha256 } });
  if (existing) {
    return NextResponse.json(ok({ id: existing.id, contentSha256, duplicated: true }));
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      taskId,
      assetType: assetType as never,
      fileUrl,
      contentSha256,
      fileSize: BigInt(fileSize),
      fileData: buf, // bytea 兜底（pitfall 31：云环境文件系统被覆盖时从 DB 读取）
      isOriginal: true,
    },
  });

  return NextResponse.json(ok({ id: asset.id, contentSha256, fileUrl }));
}
