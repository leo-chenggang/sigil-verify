# SIGIL Verify · Phase 6 金鱼 drift 评审结果与修复记录

> 金鱼隔离评审（deleg_5cea0209，零前文 drift 检测）发现系统性漂移
> 核心结论：**设计承诺了 A（验真数据链路），代码交付了 A 的表结构 + B 的骨架**
> 诚实标注：Phase 4 交付的是「骨架」（状态机/RBAC/JWT/哈希/限流 + 少数写接口），设计文档承诺的读路径/上传路径/审计路径/预警路径/取证路径/绑定路径六条未落地

---

## 一、已修复（本次 Phase 6，可落地项）

| # | 漂移 | 严重度 | 修复 |
|:---|:---|:---:|:---|
| 1 | 锚定 API 不回填 anchorId（API 主链路断链，公开核验读不到） | Blocker | anchors/route.ts 创建后回填 Certification.anchorId |
| 2 | verify GET（编号查询）无限流 | Major | GET 加 rateLimit 100/min |
| 3 | payloadHash 掺 ts 破坏确定性（幂等重试自毁） | Minor | 去掉 ts: Date.now() |
| 4 | anchors 白名单漏 PRODUCT_BATCH | Minor | 补第 5 值 |
| 5 | verify:cert:create 漏 MIG_ADMIN（与 STRIDE 矩阵矛盾） | Minor | 补 ADMIN |

---

## 二、大工作量项（诚实标注：未修复，需后续 Phase 补齐）

### Blocker 级（2 个）

**B1. 上传/存储链整体缺失**（ADR-010 Appwrite + bytea 双写）
- 现状：node-appwrite 声明依赖但零引用；无上传 API（无 /api/media、无 qualifications、无 samples upload）；bytea 字段在 DDL 层就不存在（MediaAsset 只有 fileUrl）
- 影响：护城河「拍摄验真数据」的载体（证据）无法上传——「卖信任章」的产品，章的证据无法落库
- 决策：需先定存储方案（Appwrite 需外部服务 vs 本地文件系统 + 哈希），再落地上传路由

**B2. i18n 五语种硬编码中文**（铁律 7 en/zh-CN/zh-TW/ru/ky）
- 现状：layout.tsx 硬编码 zh-CN，所有文案写死中文，next-intl 声明依赖零使用
- 影响：铁律被单方面降级为未做，未在文档回写
- 决策：接 next-intl + messages/*.json 五语种文案

### Major 级（8 个）

| # | 缺失功能 | 设计承诺 |
|:---|:---|:---|
| M1 | 过期预警 cron + /api/alerts（expiry.ts 纯函数死代码） | Phase2 R7 + Phase4 步骤21 |
| M2 | AUDITOR 取证通道（权责分离只有「决定」半边） | Phase3-STRIDE L72 |
| M3 | 证书暂停/撤销 API（权限码存在无路由） | Phase3-STRIDE L69 |
| M4 | 批次绑定 API（防调包核心，只有建批无绑定） | Phase2 R6 |
| M5 | inspection_report CRUD | Phase2 §4.1 |
| M6 | 操作日志 / 180 天审计（OperationLog 表缺位） | Phase2 R10 + STRIDE-R |
| M7 | CAPTCHA（只有 IP 限流） | Phase1 ADR-001 |
| M8 | supplier 入驻前端 mock（无提交/无 PIPL 阻断） | Phase3 三级功能点 |

### 其他 Major/Minor

- 多主体隔离读路径缺失（resolveCertSupplierFilter 死代码，SUPPLIER 无读接口）
- 多维搜索缺品类/型号维度
- CertProduct 无创建入口
- InspectionReport.status String 非枚举
- FK 完整性缺失（auditorId/uploadedBy/boundBy 裸 String）
- 自愿性≤5年 / USCC 18 位正则校验缺失

---

## 三、诚实边界结论

1. **Phase 5「闭环」不完整**：其对抗性验证只覆盖 seed 数据路径，未触 API 主链路（锚定不回填、无上传路由、无预警 cron、无 i18n）
2. **Phase 6「架构清晰」是残缺骨架内部的清晰**：依赖方向正确属实，但与设计文档承诺面之间的漂移未收口
3. **根因**：设计文档（Phase1-3 + 金鱼修复）承诺密度 > 代码落地面，Phase 4 只交付了骨架

**后续路径**：B1 上传链 + B2 i18n 是两个 Blocker 级护城河项，需先定方案（存储选型 / i18n 接线）再落地；Major 项（取证/暂停撤销/绑定/预警 cron/审计日志/CAPTCHA）按 P0/P1 排期补齐。
