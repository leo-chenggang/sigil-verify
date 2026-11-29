# SIGIL Verify · Phase 8 逆向防御（BLA 守）

> 对齐 web-app-reverse-defense 三步法（audit → protect → verify）+ blind-llm-agents
> 生成：2026-11-29

---

## 一、核心结论（先认清，别误用）

Web 客户端 bundle（Next.js `.next/static`）**必须可读可执行**（浏览器要跑），对 AI 逆向工程（REA）的暴露面天然高。`bla_audit` 的高 exposureScore 是**所有 Web 项目的共性**，不是本项目漏洞。

**BLA 注入加固（Algorithmic Tarpit / Honey Source Maps / Architectural Chaff）针对闭源发布产物（Electron asar / WASM / native binary / pyc），对 Web 客户端 bundle 注入会破坏浏览器可执行性 —— 不适用。**

Web 应用真正的逆向防御只有两条：**敏感逻辑服务端化 + source-map 关闭**。

---

## 二、Step 1 — audit（暴露面基线）

`bla_audit .next` 结果（2.38MB build 产物）：

| 指标 | 值 |
|:---|:---|
| exposureScore | **98**（Web 共性，非漏洞）|
| protectionStatus | UNPROTECTED |
| totalFunctions | 3444 |
| routesDiscovered | 7 |
| staticStringsResolved | 3478 |
| visitedAstNodes | 633987 |

**基线记录**：exposureScore 98 是「可读可执行 bundle」的固有值，用于前后对比（加 source-map 关闭后不应变化，因为 source-map 不改变 bundle 可读性，只移除「还原变量名」的便利）。

---

## 三、Step 2 — protect（source-map 关闭）

`next.config.ts` 显式声明 `productionBrowserSourceMaps: false`（source-map 会把编译后 JS 还原成带变量名的源码，是 REA 逆向第一入口）。

---

## 四、Step 3 — verify（数字核验，真实凭证）

| 核验项 | 结果 |
|:---|:---|
| source-map 关闭 | ✅ `grep -rl sourceMappingURL .next/static` = 0 处 |
| 无硬编码密钥 | ✅ `search_files` sk-/BEGIN PRIVATE KEY/API_KEY = 0 处 |
| .env 不入库 | ✅ `git check-ignore .env` 命中 |
| JWT_SECRET 强制校验 | ✅ auth.ts `NODE_ENV==="production"` 时 `throw` |
| 敏感逻辑服务端化 | ✅ 客户端 page.tsx 零泄漏（prisma/JWT/bcrypt/hash 全在 lib/ + API route）|

---

## 五、诚实边界

1. **BLA 注入加固未执行**（对 Web bundle 不适用，会破坏浏览器可执行性）——这是正确的「不适用」判断，非遗漏。
2. **exposureScore 98 未降低**——Web bundle 的固有暴露面，无法通过 BLA 降低（除非核心算法下沉客户端 + WASM 打包，本项目是服务端推理场景，无此需求）。
3. **服务端逻辑 REA 不可达**——JWT/RBAC/规则引擎/哈希全在 server-side（lib/ + API route），REA 只能拿到客户端 bundle（UI + 展示逻辑）。

---

*Phase 8 逆向防御完成。Web 项目的正确防御边界已落实：服务端化 + source-map 关闭。*
