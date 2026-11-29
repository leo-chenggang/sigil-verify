"use client";
// 登录页（调 /api/auth/login，token 存 localStorage）
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const t = useTranslations();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function login() {
    if (!account || !password) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, password }),
      });
      const json = await res.json();
      if (json.code !== 0) {
        setError(json.message || "登录失败");
        return;
      }
      localStorage.setItem("sigil-verify-token", json.data.token);
      router.push("/verify");
    } catch {
      setError("登录请求失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "80px auto", padding: "0 16px" }}>
      <div style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 24 }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>SIGIL<span style={{ color: "#10F5A1" }}>Verify</span> 登录</h1>
        <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>认证工作台 / 商家认证入口</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder="邮箱或手机号"
            style={{ border: "1px solid #d5d9d9", borderRadius: 4, padding: "8px 12px", fontSize: 14 }}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="密码"
            style={{ border: "1px solid #d5d9d9", borderRadius: 4, padding: "8px 12px", fontSize: 14 }}
          />
          {error && <p style={{ color: "#b12704", fontSize: 13 }}>{error}</p>}
          <button
            onClick={login}
            disabled={loading}
            style={{ background: "#00C9A7", border: "none", borderRadius: 4, padding: "10px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}
          >
            {loading ? "登录中…" : "登录"}
          </button>
          <p style={{ fontSize: 12, color: "#565959" }}>
            测试账号：admin@verify.local / Test1234!（其余角色见 seed）
          </p>
        </div>
      </div>
    </div>
  );
}
