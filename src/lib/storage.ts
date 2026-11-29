// 本地文件存储（第一阶段替代 Appwrite：本地文件系统 + 哈希落库）
// ADR-010 落地：对象存储第二阶段接入，第一阶段诚实交付「文件落盘 + SHA-256 落库」
import { createHash } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

// 保存上传文件：服务端算 SHA-256 + 写磁盘，返回 { fileUrl, contentSha256, fileSize }
// 文件名 = contentSha256（哈希命名，同文件自动去重）
export async function saveUploadedFile(buf: Buffer, ext: string) {
  const contentSha256 = createHash("sha256").update(buf).digest("hex");
  const fileSize = buf.length;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, `${contentSha256}${ext}`), buf);
  return { fileUrl: `/uploads/${contentSha256}${ext}`, contentSha256, fileSize };
}

// 从 MIME 推导扩展名（白名单，未命中回退 .bin）
export function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "model/gltf-binary": ".glb",
  };
  return map[mime] ?? ".bin";
}
