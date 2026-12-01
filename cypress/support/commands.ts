// Cypress 自定义命令：登录拿 token（真实 API，本地服务 + 本地库）
declare global {
  namespace Cypress {
    interface Chainable {
      login(account: string, password: string): Chainable<{ token: string; role: string; name: string }>;
    }
  }
}

// 登录并返回 token + role（真实 API 登录，本地服务）
Cypress.Commands.add("login", (account: string, password: string) => {
  cy.request({
    method: "POST",
    url: "/api/auth/login",
    body: { account, password },
    failOnStatusCode: false,
  }).then((res) => {
    const data = res.body.data;
    return { token: data?.token, role: data?.user?.role, name: data?.user?.name };
  });
});
