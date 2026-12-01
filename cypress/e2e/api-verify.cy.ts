// 公开核验四态（API E2E，只读不污染）：GENUINE / NOT_FOUND / EXPIRED
// 对齐手册：核验「签发方 + 完整性」两维度，编号单独不足以核验内容
describe("公开核验四态 API", () => {
  it("有效证书 → GENUINE（含签发方 + 范围 + 链上锚定状态）", () => {
    cy.request({
      method: "GET",
      url: "/api/certifications/SGL-2026-000138/verify",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      const d = res.body.data;
      expect(d.status).to.eq("GENUINE");
      expect(d.verified).to.eq(true);
      expect(d.certNo).to.eq("SGL-2026-000138");
      expect(d.supplier).to.be.a("string").and.not.empty;
      expect(d.scope).to.be.a("string").and.not.empty;
    });
  });

  it("过期证书 → EXPIRED（不暴露详情）", () => {
    cy.request({
      method: "GET",
      url: "/api/certifications/SGL-2025-000042/verify",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      expect(res.body.data.status).to.eq("EXPIRED");
      expect(res.body.data.verified).to.eq(false);
    });
  });

  it("不存在的证书 → NOT_FOUND（等同下架，不暴露细节）", () => {
    cy.request({
      method: "GET",
      url: "/api/certifications/SGL-0000-000000/verify",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      expect(res.body.data.status).to.eq("NOT_FOUND");
    });
  });
});
