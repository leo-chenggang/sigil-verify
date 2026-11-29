# SIGIL Verify · Phase 6 全栈全根因审计

> 对齐手册「全栈审计」标准 + fullstack-root-cause-audit 铁律（逐模块「报告→批准→修复→验证→提交」全闭环）
> 生成：2026-11-29 ｜ 状态：执行中

---

## 一、步骤 28 — fresh-eyes-review 金鱼隔离评审

- 方式：隔离零前文子代理（deleg_5cea0209）drift 检测（文档↔代码漂移）
- 检测 4 类漂移向量：缺失功能 / 不完整模型 / 逻辑捷径 / 架构分歧
- 结果：**待收口**

---

## 二、步骤 29 — code-review-graph 图谱索引 + 架构总览

**图谱索引**（codebase-memory-mcp，project `Users-cg-workspace-sigil-verify`）：

| 指标 | 值 |
|:---|:---|
| 节点 / 边 | 186 / 305 |
| 语言 | TypeScript 24 文件 + HTML 1 + CSS 1 |
| 排除目录 | node_modules / docs / .next / .git / samples |

**架构分层**（清晰单向依赖）：

```
app（entry，42 次出向调用）→ lib（core，42 in / 0 out）→ seed（internal）
```

- **依赖方向正确**：app → lib 单向，lib 纯核心层无出向（零循环依赖）✅
- **hotspots（高 fan-in 核心函数）**：`ok`(9) / `fail`(8) / `extractToken`(5) / `verifyToken`(5) / `hasPermission`(5) —— 全部已被 Phase 5 测试覆盖 ✅
- **高风险节点**：0（无 transitive_loop_depth≥2 / linear_scan_in_loop≥1 / cyclomatic≥10，代码无复杂算法）✅

---

## 三、步骤 30 — 全栈全根因审计（先计数）

**模块清单**（先计数铁律）：

| 类别 | 数量 | 明细 |
|:---|:---:|:---|
| 页面（page.tsx） | 5 | cert（公开核验）/ login / 首页重定向 / supplier / verify（工作台）|
| API 路由（route.ts） | 11 | anchors / login / register / batches / certifications×2 / samples×4 / audit-decide |
| 布局（layout.tsx） | 1 | 根布局 |
| lib | 9 | auth / error / expiry / hash / prisma / rateLimit / rbac / resolve / stateMachine |

**待逐模块审计**（铁律：每模块「报告→批准→修复→验证→提交」全闭环，禁批量）。

---

*Phase 6 进行中：金鱼 drift 评审结果收口后，进入逐模块全根因审计。*
