// SIGIL Verify 根布局（Amazon Business 配色，逆向真实色调非 AI 蓝）
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGIL Verify · 认证核验平台",
  description: "第三方拍摄验真 + 结构化证书 + 链上存证 · 公开核验",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
