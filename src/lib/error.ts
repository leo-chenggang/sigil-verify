// 统一 API 信封 + 错误码体系（对齐拆解文档 §5.6）
export type ApiResult<T> = { code: number; message: string; data?: T };

// 错误码（对标 Google AIP / Stripe / AWS Step Functions / 阿里 Sentinel）
export const Err = {
  OK: 0,
  PARAM: 40000, // 参数校验失败（Google AIP 131）
  UNAUTHORIZED: 40101, // 未认证/凭证失效（Auth0）
  FORBIDDEN: 40301, // 无权限（RBAC 权限码不匹配，阿里云 RAM）
  NOT_FOUND: 40401, // 资源不存在（Stripe 404）
  STATE: 40901, // 状态机非法流转（AWS Step Functions）
  HASH_MISMATCH: 40902, // 哈希不一致（文件被篡改/重复上传）
  ANCHOR_FAIL: 42201, // 链上锚定失败（链不可用/交易失败）
  RATE_LIMIT: 42901, // 限流（阿里 Sentinel）
  INTERNAL: 50000, // 内部错误
} as const;

export function ok<T>(data: T): ApiResult<T> {
  return { code: 0, message: "ok", data };
}

export function fail(code: number, message: string): ApiResult<never> {
  return { code, message };
}

// 从 ApiResult 转 HTTP 状态码（错误码 → HTTP）
export function errHttpStatus(code: number): number {
  switch (code) {
    case Err.PARAM:
      return 400;
    case Err.UNAUTHORIZED:
      return 401;
    case Err.FORBIDDEN:
      return 403;
    case Err.NOT_FOUND:
      return 404;
    case Err.STATE:
    case Err.HASH_MISMATCH:
      return 409;
    case Err.ANCHOR_FAIL:
      return 422;
    case Err.RATE_LIMIT:
      return 429;
    default:
      return 500;
  }
}
