// JWT 鉴权（jose，Edge 兼容）—— SSO 增强：jti 吊销 + 刷新令牌
// 手册安全铁律：JWT_SECRET 部署时强制校验，禁默认值
import { SignJWT, jwtVerify } from "jose";
import type { CertRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export type SessionUser = {
  id: string;
  role: CertRole;
  supplierId?: string; // SUPPLIER 角色的主体标识（多主体隔离）
  supplierLicenseNo?: string; // SSO：门户侧营业执照号（uscc 关联，需 resolve 为 supplierId）
  jti?: string; // 令牌唯一 id（吊销检查）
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

// 签发 JWT（7 天有效期，含 jti 供吊销）
export async function signToken(user: SessionUser, opts?: { expiresIn?: string }): Promise<string> {
  const jti = randomUUID();
  return new SignJWT({ role: user.role, supplierId: user.supplierId ?? null, sub: user.id, jti })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(opts?.expiresIn ?? "7d")
    .sign(getJwtSecret());
}

// 签发刷新令牌（30 天，仅换新 access，不含角色业务字段）
export async function signRefreshToken(userId: string): Promise<string> {
  const jti = randomUUID();
  return new SignJWT({ sub: userId, jti, typ: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());
}

// 校验 JWT（失败返回 null，不抛错；吊销检查：jti 在黑名单则拒绝）
export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const jti = payload.jti as string | undefined;
    // 吊销检查（诚实边界 3）：jti 在黑名单则拒绝
    if (jti) {
      const revoked = await prisma.tokenRevocation.findUnique({ where: { jti } });
      if (revoked) return null;
    }
    return {
      id: payload.sub as string,
      role: payload.role as CertRole,
      supplierId: (payload.supplierId as string) ?? undefined,
      supplierLicenseNo: (payload.supplierLicenseNo as string) ?? undefined,
      jti,
    };
  } catch {
    return null;
  }
}

// 校验刷新令牌（仅换 access，拒绝 typ 非 refresh）
export async function verifyRefreshToken(token: string): Promise<{ userId: string; jti: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.typ !== "refresh") return null;
    const jti = payload.jti as string;
    const revoked = await prisma.tokenRevocation.findUnique({ where: { jti } });
    if (revoked) return null;
    return { userId: payload.sub as string, jti };
  } catch {
    return null;
  }
}

// 吊销令牌（logout / rotate）
export async function revokeToken(jti: string, reason = "logout"): Promise<void> {
  await prisma.tokenRevocation.upsert({ where: { jti }, update: {}, create: { jti, reason } });
}

// 从 Authorization header 提取 token
export function extractToken(header: string | null): string | null {
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7);
}
