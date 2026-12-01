// 公开核验页 UI（前端 E2E）：/cert 输入 certNo → 四态结果展示
// 对齐手册：UI 消费后端四态（GENUINE/NOT_FOUND/EXPIRED），扫码/拖拽/explorer 交互就位
describe("公开核验页 UI", () => {
  beforeEach(() => {
    cy.visit("/cert");
  });

  it("输入有效证书编号 → 显示 GENUINE 结果 + 签发方 + 范围", () => {
    cy.get("input.sigil-input").first().type("SGL-2026-000138");
    cy.get("[data-testid=verify-button]").click();
    cy.contains("GENUINE", { timeout: 10000 }).should("exist");
    cy.contains("惠东示例鞋业有限公司").should("exist");
  });

  it("输入不存在编号 → 显示 NOT FOUND", () => {
    cy.get("input.sigil-input").first().type("SGL-0000-000000");
    cy.get("[data-testid=verify-button]").click();
    cy.contains("NOT FOUND", { timeout: 10000 }).should("exist");
  });

  it("输入过期编号 → 显示 EXPIRED", () => {
    cy.get("input.sigil-input").first().type("SGL-2025-000042");
    cy.get("[data-testid=verify-button]").click();
    cy.contains("EXPIRED", { timeout: 10000 }).should("exist");
  });

  it("扫码按钮 + 拖拽上传区就位（物网一体 + 上传三铁律）", () => {
    cy.contains("扫码").should("exist");
    cy.contains("拖拽").should("exist");
  });
});
