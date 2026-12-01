// SIGIL Verify 根布局（Amazon Business 配色，逆向真实色调非 AI 蓝）
// i18n 五语种已接 next-intl（金鱼 drift 3.1 修复）
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import Header from "@/components/Header";
import IntroOverlay from "@/components/IntroOverlay";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIGIL Verify · 认证核验平台",
  description: "第三方拍摄验真 + 结构化证书 + 链上存证 · 公开核验",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <body>
        <IntroOverlay />
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Header />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
