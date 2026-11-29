import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

// i18n 五语种已接 next-intl（金鱼 drift 3.1 修复）
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: false, // 对齐 sigil-portal（避免 StrictMode 双挂载问题）
  productionBrowserSourceMaps: false, // 逆向防御：显式关闭 source-map（防 REA 还原带变量名源码，web-app-reverse-defense 三步法）
  images: {
    // 证照图/拍摄产物 URL 来源：同源 /uploads/（本地文件）+ 外部图床
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
