"use client";
// 带自动续期的 fetch（诚实边界 3 残留补齐）：401 → refresh → 重试一次
// 前端统一 API client，替代裸 fetch，token 失效时自动换新 access 后重试
const TOKEN_KEY = "sigil-verify-token";
const REFRESH_KEY = "sigil-verify-refresh";

async function refreshToken(): Promise<boolean> {
  const refresh = localStorage.getItem(REFRESH_KEY);
  if (!refresh) return false;
  try {
    const res = await fetch("/api/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    const json = await res.json();
    if (json.code === 0) {
      localStorage.setItem(TOKEN_KEY, json.data.token);
      localStorage.setItem(REFRESH_KEY, json.data.refreshToken);
      return true;
    }
    // refresh 也失效：清空，让用户重新登录
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    return false;
  } catch {
    return false;
  }
}

export async function fetchWithAuth(url: string, init?: RequestInit): Promise<Response> {
  const token = localStorage.getItem(TOKEN_KEY);
  const makeHeaders = (t?: string | null) => ({
    ...(init?.headers as Record<string, string> | undefined),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  });

  const res = await fetch(url, { ...init, headers: makeHeaders(token) });

  // 401 → 尝试 refresh 后重试一次
  if (res.status === 401) {
    const ok = await refreshToken();
    if (ok) {
      const newToken = localStorage.getItem(TOKEN_KEY);
      return fetch(url, { ...init, headers: makeHeaders(newToken) });
    }
  }
  return res;
}
