// JWT 鉴权（jose，Edge 兼容）
// 手册安全铁律：JWT_SECRET 部署时强制校验，禁默认值
import { SignJWT, jwtVerify } from "jose";
import type { CertRole } from "@prisma/client";

export type SessionUser = {
  id: string;
  role: CertRole;
  supplierId?: string; // SUPPLIER 角色的主体标识（多主体隔离）
  supplierLicenseNo?: string; // SSO：门户侧营业执照号（uscc 关联，需 resolve 为 supplierId）
};

// JWT 密钥 fail-fast 校验（生产环境未配置即抛错，禁默认值）
function getJwtSecret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET 未配置，禁止生产部署");
    }
    return new TextEncoder().encode("sigil-verify-local-dev-secret-change-me");
  }
  return new TextEncoder().encode(s);
}

// 签发 JWT（7 天有效期）
export async function signToken(user: SessionUser): Promise<string> {
  return new SignJWT({ role: user.role, supplierId: user.supplierId ?? null, sub: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

// 校验 JWT（失败返回 null，不抛错）
export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      id: payload.sub as string,
      role: payload.role as CertRole,
      supplierId: (payload.supplierId as string) ?? undefined,
      supplierLicenseNo: (payload.supplierLicenseNo as string) ?? undefined,
    };
  } catch {
    return null;
  }
}

// 从 Authorization header 提取 token
export function extractToken(header: string | null): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7);
}
