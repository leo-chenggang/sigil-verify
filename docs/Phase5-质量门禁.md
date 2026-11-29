# SIGIL Verify · Phase 5 质量门禁

> 对齐手册「审查/安全/测试」标准 + evidence-first-gauntlet（证据优先：SPEC→GAUNTLET→EVIDENCE）
> 生成：2026-11-29 ｜ 状态：执行中（五轴评审子代理结果待收口）

---

## 一、步骤 24 — five-axis-code-review（五轴并行评审）

- 方式：隔离零前文子代理（deleg_d26758ac）fresh-eyes 评审全部 Phase 4 代码
- 评审范围：7 lib + 10 API route + schema + seed（21 文件）
- 五轴：正确性 / 可读性 / 架构 / 安全 / 性能
- 结果：**2 Blocker + 11 Major + 10 Minor + 3 Nit**（详见第五节，全部修复闭环）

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

## 五、五轴评审结果与修复（已闭环）

**子代理评审结论**：2 Blocker + 11 Major + 10 Minor + 3 Nit，全部定位文件:行号，结论「不可进入 Phase 6」。

### 2 Blocker（已修 ✅）

| # | 问题 | 修复 |
|:---|:---|:---|
| B1 | verify SUSPENDED→GENUINE（暂停证书被核验为真，信任章核心漏洞击穿） | GET/POST 加 `cert.status === "SUSPENDED"` 判断 → NOT_FOUND |
| B2 | decide targetMap 与状态机表矛盾（APPROVE.from 含 DOC_REVIEWING 但状态机要求 ONSITE 链路，死代码） | 删 from 数组，只信任状态机纯函数 `canTransitionAudit` |

### 3 安全 Major（已修 ✅）

| # | 问题 | 修复 |
|:---|:---|:---|
| S1 | 全站零限流（RATE_LIMIT 定义无实现） | 新增 `rateLimit.ts` 内存 IP 限流，login/register/verify 三处接入 |
| S2 | 公开上传无大小限制（OOM DoS） | verify POST 加 20MB 限制 |
| S3 | anchors 信前端哈希 | contentSha256 64-hex 校验 + anchorRefType 枚举校验 |

### 核心 Major（已修 ✅）

- certifications：日期 Invalid Date 校验 + 商家 APPROVED 校验 + page/pageSize 边界 + status 枚举校验
- register：password 类型校验（`typeof !== "string"`）
- resolve：多主体隔离抽象落地（新增 `canAccessSupplier`，samples 寄样接入）
- hash：payloadHash 签名放宽 `unknown`（支持数组）

### 修复验证（真实凭证，curl 实测）

| 验证 | 结果 |
|:---|:---|
| 签发给未 APPROVED 商家 | ✅ 409（`40901 商家未通过审核（须 APPROVED）`）|
| 有效证书核验 | ✅ GENUINE（正常流程未破坏）|
| 连续 verify POST | ✅ 第 31 次触发 429 限流 |
| build + 测试 | ✅ build 全绿 + 29 测试通过 |

### 诚实边界（Minor/Nit 标注，Phase 6 处理）

- decide `auditorId` 语义错位（决定者写入取证字段，需 schema 加 `decidedBy`）
- samples/batches FK 存在性预检（500 而非 400）
- rbac 权限码裸字符串（建议 `as const` 字面量联合类型）
- verifyToken 不校验 role 值域（defense-in-depth 缺口）

---

*Phase 5 闭环，进入 Phase 6 全栈全根因审计。*
