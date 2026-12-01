"use client";
// 登录页（SIGIL Cyber Emerald splash 动画 + i18n 五语言 + 登录成功过渡）
// 逆向 Stripe/Linear：framer-motion logo fade-in + scale-up → 登录成功放大淡出 → 跳认证工作台
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function LoginPage() {
  const t = useTranslations();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false); // 登录成功过渡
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
        setError(json.message || t("login.failed"));
        setLoading(false);
        return;
      }
      localStorage.setItem("sigil-verify-token", json.data.token);
      if (json.data.refreshToken) localStorage.setItem("sigil-verify-refresh", json.data.refreshToken);
      if (json.data.user) localStorage.setItem("sigil-verify-user", JSON.stringify(json.data.user)); // 存 user（role 供工作台操作按钮显示）
      setLeaving(true); // 登录成功：splash 放大淡出过渡
      // 角色独立路由（顶级竞品标准）：PHOTOGRAPHER → 样品工作台，其他角色 → 认证工作台
      const role = json.data.user?.role;
      const target = role === "MIG_PHOTOGRAPHER" ? "/samples" : "/verify";
      setTimeout(() => router.push(target), 650);
    } catch {
      setError(t("login.networkError"));
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(1200px 600px at 50% -10%, #142636 0%, #0A1624 55%, #050A10 100%)",
        padding: "0 16px",
      }}
    >
      <AnimatePresence>
        {/* splash logo（盾牌 + 立体 S + 青绿对勾，登录成功时放大淡出） */}
        <motion.div
          key="splash"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.2 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 30 }}
        >
          <svg width="72" height="72" viewBox="0 0 32 32" aria-label="SIGIL Verify">
            <defs>
              <linearGradient id="lg-shield" x1="0" y1="0" x2="0" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#5B87A8" />
                <stop offset="0.5" stopColor="#2D4D68" />
                <stop offset="1" stopColor="#122230" />
              </linearGradient>
              <linearGradient id="lg-s" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#C5DEEE" />
                <stop offset="0.5" stopColor="#729BBF" />
                <stop offset="1" stopColor="#375D80" />
              </linearGradient>
              <linearGradient id="lg-check" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#A5FFD6" />
                <stop offset="0.5" stopColor="#10F5A1" />
                <stop offset="1" stopColor="#008E89" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="30" height="30" rx="6" fill="#0A1624" />
            <path d="M16 4 L26 8 L25 17 C24 22 20 25 16 27 C12 25 8 22 7 17 L6 8 Z" fill="url(#lg-shield)" stroke="#729BBF" strokeWidth="0.8" />
            <path d="M16 5.5 L24 9 L23.3 16 C22.6 20 19.3 22.6 16 24.3 C12.7 22.6 9.4 20 8.7 16 L8 9 Z" fill="#12202E" />
            <path d="M19 11.5c-1.2-.8-2.7-1.1-3.9-.5-1.8.9-1.9 2.3-1.6 3.4.4 1.2 1.9 1.6 3.3 1.9 1.8.4 2.3 1 2.6 2.2.3 1.3-.9 2.4-2.7 2.7-1.8.3-3.1-.4-3.9-1.5" stroke="url(#lg-s)" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M11 19 L14.5 22.5 L22 13.5" stroke="url(#lg-check)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ color: "#fff", fontSize: 22, fontWeight: 800, letterSpacing: 1, marginTop: 12 }}>
            SIGIL<span style={{ color: "#10F5A1" }}>Verify</span>
          </div>
          <div style={{ color: "#729BBF", fontSize: 11, letterSpacing: 3, marginTop: 4, textTransform: "uppercase" }}>
            Certification
          </div>
        </motion.div>
      </AnimatePresence>

      {/* 登录卡片（fade-up） */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ width: "100%", maxWidth: 380 }}
      >
        <div style={{ background: "#fff", borderRadius: 8, padding: 24, boxShadow: "0 12px 40px rgba(0,0,0,0.35)" }}>
          <h1 style={{ fontSize: 18, marginBottom: 2 }}>{t("login.title")}</h1>
          <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>{t("login.subtitle")}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder={t("login.accountPlaceholder")}
              style={{ border: "1px solid #d5d9d9", borderRadius: 4, padding: "10px 12px", fontSize: 14 }}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()}
              placeholder={t("login.passwordPlaceholder")}
              style={{ border: "1px solid #d5d9d9", borderRadius: 4, padding: "10px 12px", fontSize: 14 }}
            />
            {error && <p style={{ color: "#b12704", fontSize: 13 }}>{error}</p>}
            <button
              onClick={login}
              disabled={loading}
              style={{ background: "#00C9A7", border: "none", borderRadius: 4, padding: "10px", fontWeight: 700, cursor: "pointer", fontSize: 14, color: "#0A1624" }}
            >
              {loading ? t("login.loading") : t("login.button")}
            </button>
            <p style={{ fontSize: 12, color: "#565959" }}>{t("login.testAccount")}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
