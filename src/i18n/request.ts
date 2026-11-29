// next-intl 配置（i18n 五语种接线，金鱼 drift 3.1 修复）
import { getRequestConfig } from "next-intl/server";

const LOCALES = ["en", "zh-CN", "zh-TW", "ru", "ky"];

export default getRequestConfig(async ({ requestLocale }) => {
  // 第一阶段：从 cookie/accept-language 检测，默认 zh-CN（不加 locale 前缀路由，第二阶段补前缀）
  let locale = await requestLocale;
  if (!locale || !LOCALES.includes(locale)) {
    locale = "zh-CN";
  }
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
