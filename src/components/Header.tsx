"use client";
// SIGIL Verify 顶部导航（新 logo + 在线核验 + 认证工作台 + 返回门户回链 + 语言切换器）
// 对齐门户：共享 NEXT_LOCALE cookie，切语言后回门户保持一致
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";

const LOCALES = [
  { code: "en", label: "EN" },
  { code: "zh", label: "简体" },
  { code: "zh-TW", label: "繁體" },
  { code: "ru", label: "РУ" },
  { code: "ky", label: "КЫ" },
];

export default function Header() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);

  // 切语言：设 NEXT_LOCALE cookie（与门户共享）→ 刷新
  function switchLocale(locale: string) {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <header className="sigil-header">
      <div className="sigil-header-inner">
        <Link href="/cert" className="sigil-brand">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-label="SIGIL Verify">
            <rect width="32" height="32" rx="6" fill="#142636" />
            <path d="M16 5 L26 9 L25 17 C24 22 20 25 16 27 C12 25 8 22 7 17 L6 9 Z" fill="#12202E" stroke="#10F5A1" strokeWidth="1.2" />
            <path d="M11 16 L15 20 L22 12" stroke="#10F5A1" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="sigil-brand-text">
            SIGIL<span className="sigil-brand-accent">Verify</span>
          </span>
        </Link>
        <span className="sigil-brand-sub">认证核验平台</span>
        <div className="sigil-nav">
          <Link href="/cert" className="sigil-link">{t("nav.publicVerify")}</Link>
          <Link href="/supplier" className="sigil-link">{t("nav.supplier")}</Link>
          <Link href="/login" className="sigil-link">{t("nav.workbench")}</Link>
          <a href={process.env.NEXT_PUBLIC_SIGIL_PORTAL_URL ?? "http://146.56.232.148:3004"} target="_blank" rel="noopener noreferrer" className="sigil-link" style={{ color: "#10F5A1" }}>
            {t("nav.backToPortal")} ↗
          </a>
          {/* 语言切换器（下拉，共享 NEXT_LOCALE cookie 与门户一致） */}
          <div style={{ position: "relative", marginLeft: 4 }}>
            <button
              onClick={() => setOpen(!open)}
              className="sigil-link"
              style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}
              aria-label={t("nav.language")}
            >
              🌐 {t("nav.language")}
            </button>
            {open && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "calc(100% + 6px)",
                  background: "#142636",
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 8,
                  padding: 4,
                  minWidth: 96,
                  zIndex: 100,
                }}
              >
                {LOCALES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => switchLocale(l.code)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      color: "#fff",
                      padding: "6px 10px",
                      cursor: "pointer",
                      fontSize: 13,
                      borderRadius: 5,
                    }}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
