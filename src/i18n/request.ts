// next-intl 配置（i18n 五语种，对齐 SIGIL 门户：共享 NEXT_LOCALE cookie + 统一语言代码 zh）
import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

// 与 SIGIL 门户一致的语言代码（门户用 zh 表示简体，此处对齐保证 cookie 共享后语言一致）
const LOCALES = ["en", "zh", "zh-TW", "ru", "ky"] as const;

export default getRequestConfig(async () => {
  // 显式读 NEXT_LOCALE cookie（与门户共享，切语言后回门户保持一致）
  const cookieStore = await cookies();
  const raw = cookieStore.get("NEXT_LOCALE")?.value;
  const locale = (LOCALES as readonly string[]).includes(raw as string) ? (raw as string) : "zh";
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
