// Cypress E2E 全局支持：SIGIL Verify 关键路径（API E2E + UI）
// 注意：SIGIL Verify 是 API 为主 + 前端消费，E2E 用 cy.request 测真实 API 逻辑（状态机/RBAC/哈希核验）
import "./commands";

// 全局异常处理：避免 unhandled rejection 中断测试
Cypress.on("uncaught:exception", () => false);
