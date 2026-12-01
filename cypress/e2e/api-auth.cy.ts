// 登录 + 权限（RBAC，API E2E）：登录成功 / 无权限拒绝 / 匿名拒绝
// 对齐手册：权责分离（签发=认证负责人、决定=认证负责人、撤销=管理员）
describe("登录 + 权限 RBAC", () => {
  it("admin 登录成功 → 返回 token + role", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/login",
      body: { account: "admin@sigil.com", password: "Test1234!" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.body.code).to.eq(0);
      expect(res.body.data.token).to.be.a("string").and.have.length.gt(50);
      expect(res.body.data.user.role).to.eq("MIG_ADMIN");
    });
  });

  it("错误密码 → 401 账号或密码错误", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/login",
      body: { account: "admin@sigil.com", password: "wrong-password" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(401);
    });
  });

  it("匿名访问证书列表 → 403 无权限", () => {
    cy.request({
      method: "GET",
      url: "/api/certifications",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(403);
    });
  });

  it("无 token 访问审计日志 → 403（等保：审计仅管理员可查）", () => {
    cy.request({
      method: "GET",
      url: "/api/audit-logs",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(403);
    });
  });
});
