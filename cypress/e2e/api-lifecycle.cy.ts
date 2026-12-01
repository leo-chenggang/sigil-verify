// 证书生命周期（API E2E）：签发→暂停→撤销 + 权责分离拦截
// 对齐手册：签发=认证负责人(CERT_OFFICER)、撤销=管理员(ADMIN)、签发前须商家 APPROVED
describe("证书生命周期", () => {
  const certNo = `TEST-E2E-${Date.now()}`;
  let supplierId = "";
  let certOfficerToken = "";
  let adminToken = "";
  let auditorToken = "";

  before(() => {
    // 登录三个角色（权责分离验证）
    cy.request({ method: "POST", url: "/api/auth/login", body: { account: "cert@sigil.com", password: "Test1234!" }, failOnStatusCode: false })
      .then((r) => { certOfficerToken = r.body.data.token; });
    cy.request({ method: "POST", url: "/api/auth/login", body: { account: "admin@sigil.com", password: "Test1234!" }, failOnStatusCode: false })
      .then((r) => { adminToken = r.body.data.token; });
    cy.request({ method: "POST", url: "/api/auth/login", body: { account: "auditor@sigil.com", password: "Test1234!" }, failOnStatusCode: false })
      .then((r) => { auditorToken = r.body.data.token; });
    // 查 APPROVED 供应商（cy.then 确保前面 .then 已赋值 token）
    cy.then(() => {
      cy.request({ method: "GET", url: "/api/suppliers", headers: { Authorization: `Bearer ${adminToken}` }, failOnStatusCode: false })
        .then((r) => {
          const approved = r.body.data.list.find((s: any) => s.auditStatus === "APPROVED");
          supplierId = approved ? approved.id : r.body.data.list[0]?.id;
        });
    });
  });

  it("权责分离：AUDITOR 不能签发（403）", () => {
    cy.request({
      method: "POST",
      url: "/api/certifications",
      headers: { Authorization: `Bearer ${auditorToken}` },
      body: { certNo, supplierId, scope: "E2E 测试", validFrom: "2026-01-01", validTo: "2027-01-01" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(403);
    });
  });

  it("权责分离：CERT_OFFICER 签发成功", () => {
    cy.request({
      method: "POST",
      url: "/api/certifications",
      headers: { Authorization: `Bearer ${certOfficerToken}` },
      body: { certNo, supplierId, scope: "E2E 测试 · 轻工鞋类", validFrom: "2026-01-01", validTo: "2027-01-01", origin: "广东惠东", material: "皮革" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.code).to.eq(0);
      expect(res.body.data.certNo).to.eq(certNo);
    });
  });

  it("CERT_OFFICER 暂停 → 证书变 SUSPENDED", () => {
    cy.request({
      method: "POST",
      url: `/api/certifications/${certNo}/suspend`,
      headers: { Authorization: `Bearer ${certOfficerToken}` },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      expect(res.body.data.newStatus).to.eq("SUSPENDED");
    });
  });

  it("权责分离：CERT_OFFICER 不能撤销（403，撤销权归 ADMIN）", () => {
    cy.request({
      method: "POST",
      url: `/api/certifications/${certNo}/revoke`,
      headers: { Authorization: `Bearer ${certOfficerToken}` },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(403);
    });
  });

  it("ADMIN 撤销 → 证书变 REVOKED", () => {
    cy.request({
      method: "POST",
      url: `/api/certifications/${certNo}/revoke`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      expect(res.body.data.newStatus).to.eq("REVOKED");
    });
  });

  it("撤销后公开核验 → NOT_FOUND（等同下架，不暴露详情）", () => {
    cy.request({
      method: "GET",
      url: `/api/certifications/${certNo}/verify`,
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.data.status).to.eq("NOT_FOUND");
    });
  });

  it("签发/暂停/撤销写审计日志（等保：可追溯）", () => {
    cy.request({
      method: "GET",
      url: "/api/audit-logs?pageSize=100",
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((res) => {
      const actions = (res.body.data.list as any[]).map((a) => a.action);
      expect(actions).to.include("cert.issue");
      expect(actions).to.include("cert.suspend");
      expect(actions).to.include("cert.revoke");
    });
  });
});
