import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:3102",
    // 关键路径测试：公开核验 + 登录 + 签发/暂停/撤销 + 权限（API E2E + UI）
    specPattern: "cypress/e2e/**/*.cy.ts",
    supportFile: "cypress/support/e2e.ts",
    video: false,
    defaultCommandTimeout: 10000,
    setupNodeEvents(on, config) {
      // 部署门禁（CYPRESS_GATE=1 时，任一失败 → 退出码 1 阻断部署）
      if (process.env.CYPRESS_GATE === "1") {
        on("after:spec", (_spec, results) => {
          if (results.stats.failures > 0) process.exitCode = 1;
        });
      }
      return config;
    },
  },
});
