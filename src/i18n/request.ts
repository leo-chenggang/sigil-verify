// next-intl 配置（i18n 五语种，对齐 SIGIL 门户：统一语言代码 zh）
import { getRequestConfig } from "next-intl/server";

// 与 SIGIL 门户一致的语言代码（门户用 zh 表示简体，此处对齐保证 cookie 共享后语言一致）
const LOCALES = ["en", "zh", "zh-TW", "ru", "ky"];

export default getRequestConfig(async ({ requestLocale }) => {
  // requestLocale 自动从 cookie(NEXT_LOCALE)/accept-language 检测，默认 zh
  let locale = await requestLocale;
  if (!locale || !LOCALES.includes(locale)) {
    locale = "zh";
  }
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
