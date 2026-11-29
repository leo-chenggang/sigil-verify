# SIGIL Verify · Phase 5 质量门禁

> 对齐手册「审查/安全/测试」标准 + evidence-first-gauntlet（证据优先：SPEC→GAUNTLET→EVIDENCE）
> 生成：2026-11-29 ｜ 状态：执行中（五轴评审子代理结果待收口）

---

## 一、步骤 24 — five-axis-code-review（五轴并行评审）

- 方式：隔离零前文子代理（deleg_d26758ac）fresh-eyes 评审全部 Phase 4 代码
- 评审范围：7 lib + 10 API route + schema + seed（21 文件）
- 五轴：正确性 / 可读性 / 架构 / 安全 / 性能
- 结果：**待收口**（子代理完成消息回传后补）

---

## 二、步骤 25 — TDD 持久化测试（真实数字）

> 全部 29 测试通过，0 失败。命令：`./node_modules/.bin/tsx --test tests/*.test.ts`

| 测试文件 | 数量 | 覆盖 |
|:---|:---:|:---|
| stateMachine.test.ts | 9 | 5 组状态机（样品/审核/证书/锚定/批次），非法流转 + 终态禁止复活 + 幂等重试 |
| rbac.test.ts | 7 | 权责分离（取证≠决定）+ ADMIN 兜底 + SUPPLIER 无内部权限 + 权限码矩阵完整性（16 码）|
| hash.test.ts | 6 | SHA-256 已知向量 + Buffer/string 一致 + canonical 键排序（嵌套/数组）+ 防篡改 |
| expiry.test.ts | 7 | D90/D60/D30/D7/EXPIRED/NONE 六档阈值边界 + daysUntilExpiry 计算 |

**补实现**：`src/lib/expiry.ts`（证书过期预警分档纯函数）——Phase 4 聚焦核心闭环未实现，Phase 5 补齐（步骤清单 Phase 4 步骤 21「智能算法」）。

---

## 三、步骤 26 — 变异测试 / 证据优先（高风险改动）

> 高风险改动（证书签发 / 上链 / 权限）走证据优先。变异测试证明「测试能 kill bug，非空转」。

**变异测试 4/4 全 kill ✅**（引入真实 bug → 测试必须失败 → 恢复）：

| Mutant | 变异 | 结果 |
|:---|:---|:---:|
| rbac 放行所有权限 | `?? false` → `?? true` | ✅ KILL |
| expiry D7 阈值漂移 | `<= 7` → `< 7` | ✅ KILL |
| hash 去掉 canonical 键排序 | `sortKeys(obj)` → `obj` | ✅ KILL |
| stateMachine 删 SENT→RECEIVED | 删掉合法流转 | ✅ KILL |

**对抗性 pass（curl 实测，敌意输入）**：
- 有效证书 `SGL-2026-000138` → GENUINE（含 anchor 回填）
- 过期证书 `SGL-2025-000042` → EXPIRED
- 不存在 `SGL-9999-000` → NOT_FOUND
- 无 token POST 签发 → 403
- 无 token POST 锚定 → 403
- 登录 cert@verify.local → 200 + token

---

## 四、步骤 27 — 扫 Mock / 硬编码残留

- grep 扫描 `mock/TODO/FIXME/placeholder/硬编码/占位/假数据`：**无残留** ✅
- grep 扫描硬编码密钥/密码：仅 `prisma/seed.ts:9` 的 `bcrypt.hash("Test1234!")`（测试账号密码，seed 测试数据，非生产密钥）✅

---

## 五、待收口

- [ ] 五轴审查子代理结果（Blocker/Major 项修复后闭环）
- [ ] 修复项逐条「报告→批准→修复→验证→提交」

---

*Phase 5 完成后进入 Phase 6 全栈全根因审计。*
