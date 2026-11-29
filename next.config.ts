import type { NextConfig } from "next";

// 注：i18n 五语种（en/zh-CN/zh-TW/ru/ky）留 Phase 4 后续接 next-intl，先跑通核心闭环
const nextConfig: NextConfig = {
  reactStrictMode: false, // 对齐 sigil-portal（避免 StrictMode 双挂载问题）
  images: {
    // 证照图/拍摄产物 URL 来源：同源 /api/media/[id]（bytea 鉴权图）+ 外部图床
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

export default nextConfig;
