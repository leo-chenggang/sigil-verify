// SIGIL Verify 顶部导航（新 logo 盾牌 + 青绿对勾 + 在线核验 + 认证工作台登录 + 返回 SIGIL 门户回链）
// UI/UX 全量迁移（诚实边界 1）：内联 style → 统一 class
import Link from "next/link";

export default function Header() {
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
          <Link href="/cert" className="sigil-link">在线核验</Link>
          <Link href="/login" className="sigil-link">认证工作台</Link>
          <a href={process.env.NEXT_PUBLIC_SIGIL_PORTAL_URL ?? "http://146.56.232.148:3004"} target="_blank" rel="noopener noreferrer" className="sigil-link" style={{ color: "#10F5A1" }}>
            返回 SIGIL 门户 ↗
          </a>
        </div>
      </div>
    </header>
  );
}
