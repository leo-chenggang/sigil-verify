// SIGIL Verify 顶部导航（新 logo 盾牌 + 青绿对勾 + 在线核验 + 认证工作台登录 + 返回 SIGIL 门户回链）
import Link from "next/link";

export default function Header() {
  return (
    <header style={{ background: "#0A1624", color: "#fff", padding: "12px 24px" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <Link href="/cert" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: "#fff" }}>
          <svg width="26" height="26" viewBox="0 0 32 32" aria-label="SIGIL Verify">
            <rect width="32" height="32" rx="6" fill="#142636" />
            <path d="M16 5 L26 9 L25 17 C24 22 20 25 16 27 C12 25 8 22 7 17 L6 9 Z" fill="#12202E" stroke="#10F5A1" strokeWidth="1.2" />
            <path d="M11 16 L15 20 L22 12" stroke="#10F5A1" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 18, fontWeight: 700 }}>
            SIGIL<span style={{ color: "#10F5A1" }}>Verify</span>
          </span>
        </Link>
        <span style={{ fontSize: 12, color: "#729BBF" }}>认证核验平台</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 16, alignItems: "center" }}>
          <Link href="/cert" style={{ color: "#fff", textDecoration: "none", fontSize: 14 }}>在线核验</Link>
          <Link href="/login" style={{ color: "#fff", textDecoration: "none", fontSize: 14 }}>认证工作台</Link>
          <a href={process.env.NEXT_PUBLIC_SIGIL_PORTAL_URL ?? "http://146.56.232.148:3004"} target="_blank" rel="noopener noreferrer" style={{ color: "#10F5A1", textDecoration: "none", fontSize: 14 }}>
            返回 SIGIL 门户 ↗
          </a>
        </div>
      </div>
    </header>
  );
}
