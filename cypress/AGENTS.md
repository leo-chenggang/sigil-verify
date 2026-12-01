# Cypress E2E 治理（SIGIL Verify）

> 本目录是 SIGIL Verify 的关键路径 E2E 测试。修改/新增测试前必读。

## 三条链路 spec 映射

| spec | 链路 | 类型 |
|:---|:---|:---|
| `api-verify.cy.ts` | 公开核验四态（GENUINE/NOT_FOUND/EXPIRED）| API E2E（只读）|
| `api-auth.cy.ts` | 登录 + RBAC 权限（匿名/错误密码/无权限拒绝）| API E2E |
| `api-lifecycle.cy.ts` | 证书生命周期（签发→暂停→撤销 + 权责分离拦截 + 审计）| API E2E（写数据）|
| `ui-cert.cy.ts` | 公开核验页 UI（四态展示 + 扫码/拖拽就位）| 前端 UI |

## Mock 铁律

- **禁止依赖远程生产服务器/真实账号**：E2E 用「本地服务（next dev -p 3102）+ 本地库 sigil_verify + seed 测试数据」
- 测试账号：`admin@sigil.com`/`cert@sigil.com`/`auditor@sigil.com`（密码 `Test1234!`，seed 生成）
- 测试证书：`SGL-2026-000138`（GENUINE）/`SGL-2025-000042`（EXPIRED），seed 幂等生成

## 新增测试规则

1. spec 命名：`api-*.cy.ts`（API）/ `ui-*.cy.ts`（前端 UI）
2. 写数据的 spec（lifecycle）用「独立 certNo（TEST-E2E-${Date.now()}）+ 撤销收尾」，不污染 seed 数据
3. 登录时序：多角色登录用 `cy.then()` 包裹后续请求（避免 token 未赋值即用）
4. UI 选择器：优先 `data-testid`，禁 `cy.contains()` 模糊匹配（会命中标题/多义文案）

## 运行

```bash
npm run e2e            # 全量（需本地服务 next dev -p 3102 运行中）
npm run e2e:verify     # 单链路
npm run e2e:lifecycle
npm run e2e:ui
```

## 已知坑（2026-12-01 实测）

1. **turbopack + Tailwind4**：`next dev` 需装 `@tailwindcss/turbopack`（devDependencies），否则 `Cannot find module` 500
2. **globals.css `//` 注释**：turbopack 严格解析 CSS，`//` 注释报「Invalid empty selector」，必须用 `/* */`
3. **cy.request 时序**：`before` 里多角色登录，`.then` 赋值是异步的，后续请求必须 `cy.then()` 包裹
