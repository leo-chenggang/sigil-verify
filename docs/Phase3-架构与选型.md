# SIGIL Verify · Phase 3 架构与选型

> 性质：独立「纯认证」产品的架构设计 + 技术选型（先逆再定）
> 对齐：手册「开发项目工作流」（UIUX→架构→选型→量子拆解→原型）+ three-tier-architecture-design（三级架构树）+ 决策铁律（选型先逆再定）
> 输入：Phase 1 逆向报告（认证核验 UX / 数字凭证 / 物网一体 / 链存证）+ Phase 2 商业需求 + SIGIL 门户现有认证模块结构
> 生成：2026-11-29 ｜ 状态：设计阶段

---

## 一、独立产品切分（与 SIGIL 门户的边界）

**现状**（sigil-portal monolith 内认证模块，已实现但简化）：
- MIG 认证工作台 `/verify`（`src/app/verify/page.tsx` + `src/app/api/verify/*`）
- 商家端寄样/证书 `/supplier/samples` + `/supplier/certification`
- 链上存证 `src/lib/chainAnchor.ts`
- **缺失**：公开核验端（买家免登录）+ 6 张认证核心表（supplier_qualification / supplier_audit / media_asset / inspection_report / blockchain_anchor / cert_expiry_alert）

**独立产品 sigil-verify 决策**：新建独立仓库 + 独立 PG 库，把认证能力从 monolith 拆出重构，补齐公开核验端 + 6 张表，完成后通过显式 API 回链 SIGIL 门户。

| 维度 | sigil-portal（主门户） | sigil-verify（本产品） |
|:---|:---|:---|
| 定位 | 7 产品面全栈门户 | 纯认证产品 |
| 数据 | 交易/仓储/物流/金融 | 认证/证书/存证/批次 |
| 回链 | 消费认证结果 | 暴露认证结果（API + 徽章） |

---

## 二、三级架构树（一级入口 / 二级导航 / 三级功能点）

### 一级入口（3 个）

| 入口 | 路由 | 角色 | 鉴权 |
|:---|:---|:---|:---|
| 商家认证端 | `/supplier` | SUPPLIER | JWT + RBAC |
| MIG 认证工作台 | `/verify` | MIG_ADMIN / MIG_AUDITOR / MIG_PHOTOGRAPHER / MIG_CERT_OFFICER | JWT + RBAC |
| 公开核验端 | `/cert` | 匿名（买家免登录） | 无（只读 + 限流） |

### 二级导航（模块）

```
商家认证端 /supplier
  ├─ 入驻申请（资质提交 + 审核状态机）
  ├─ 寄样管理（寄样单 + 物流单号 + 拍摄进度）
  └─ 我的证书（证书列表 + 有效期 + 过期预警）

MIG 认证工作台 /verify
  ├─ 商家审核（资质审核 + 状态机 + 权责分离）
  ├─ 样品拍摄（拍摄工单 + 4 类产物 + 哈希）
  ├─ 证书管理（证书签发 + 状态机 + 多维搜索）
  ├─ 链上存证（锚定 + txid + 核验）
  ├─ 批次绑定（商品 ↔ 批次防调包）
  └─ 过期预警（D90/D60/D30/D7/EXPIRED）

公开核验端 /cert（买家免登录）
  ├─ 证书核验（certNo 查询 + 三态结果）
  ├─ 多维搜索（certNo / 商家名 / 品类）
  └─ 报告上传核验（文件哈希比对）
```

### 三级功能点（5 要素标注：字段 / 校验 / 交互 / 权限 / 状态）

| 功能点 | 字段 | 校验 | 交互 | 权限 | 状态 |
|:---|:---|:---|:---|:---|:---|
| 商家入驻申请 | supplierName/qualType/uscc/fileUrl/fileSha256 | 营业执照必填+≤10MB；USCC 18 位正则 | 拖拽上传 + 资质类型选择 + PIPL 同意弹窗 | verify:supplier:submit | SUBMITTED→DOC_REVIEWING→ONSITE→APPROVED/REJECTED |
| 资质审核 | qualType/auditStatus/auditor/decisionNote | 审核决定必填 note | 通过/驳回按钮 + 脱敏显示（前6后4） | verify:supplier:audit | 同上状态机 |
| 寄样单 | sampleNo/trackingNo/supplierId/productId | sampleNo 唯一；trackingNo 必填 | 建单表单 + 物流单号录入 | verify:sample:create | SENT→RECEIVED→SHOOTING→SHOOT_DONE→LISTED |
| 拍摄产物上传 | assetType/contentSha256/metaSha256/exifDevice | sha256 前后端双校验一致 | 4 类产物（3D/PHOTO/VIDEO/MACRO）分块上传 + Web Worker 哈希 | verify:sample:upload | SHOOTING→SHOOT_DONE |
| 证书签发 | certNo/certBody/scope/certType/validFrom/validTo | certNo 唯一；valid_to>valid_from；自愿性≤5年 | 双人复核（审核员取证≠负责人决定） | verify:cert:create | ACTIVE→SUSPENDED/REVOKED/EXPIRED |
| 公开核验 | certNo/商家名/品类 | 安全码防枚举 | 三态结果 + 结构化字段展示 | 匿名（只读） | GENUINE/NOT_FOUND/EXPIRED |
| 链上锚定 | anchorRefType/anchorRefId/contentSha256/payloadHash | 幂等键 UNIQUE(refType,refId) | 提交锚定 + txid 轮询 | verify:anchor:create | PENDING→CONFIRMED/FAILED |
| 批次绑定 | batchNo/productId/qty | batchNo 唯一；qty>0 | 建批次 + 绑定商品 | verify:batch:create | CREATED→BOUND→VERIFIED→REVOKED（认证语义；物流状态留门户，Major-6 修正） |
| 过期预警 | certificationId/alertLevel/dueDate | UNIQUE(certId,level) | cron 扫描 + 通知 | verify:alert:view/ack | D90/D60/D30/D7/EXPIRED |

---

## 三、技术选型 ADR（先逆再定）

### ADR-007 · 独立仓库 + 独立 PG 库

- **来源**：腾讯云路由铁律（新项目=新端口+新库，禁止共用）+ sigil-portal 部署现状（146.56.232.148:3004，PG sigil）。
- **三级逆向结论**：元素级 = 独立 repo；开发级 = 独立 PG 库 + 独立端口；生产级 = 回链走显式 API 非共享库。
- **ADR 决策**：新建 `sigil-verify` 仓库 + 独立 PG 库 `sigil_verify` + 独立端口（避开 3000/3003/3004，具体 Phase 10 定）。认证结果通过 `GET /api/certifications/{certNo}` 公开 API 回链 SIGIL 门户（不是连库）。
- **争议点**：是否复用 sigil-portal 的 User 表（SSO）。决策：认证产品独立 User 表，回链时 SSO 或 API 对账（Phase 9 定），不共享库。

### ADR-008 · 技术栈 = Next.js + Prisma + PostgreSQL + Ant Design

- **来源**：sigil-portal 同栈（实战验证）+ 拆解文档后台对标（Ant Design Pro ProTable）+ 手册十八（Appwrite 复用）。
- **三级逆向结论**：元素级 = Next.js App Router；开发级 = Prisma 6 + PostgreSQL；生产级 = `next build --webpack`（服务器不支持 turbopack）。
- **ADR 决策**：与 sigil-portal 完全同栈（Next.js 16 + Prisma 6 + PostgreSQL + Ant Design），降低回链成本 + 复用踩坑经验。
- **争议点**：是否用独立前端框架。决策：不用（同栈回链成本最低）。

### ADR-009 · 认证 = JWT + RBAC 按钮级权限码

- **来源**：Phase 1 逆向（按钮级 RBAC 对标阿里云 RAM）+ sigil-portal auth.config.ts + 拆解文档权限码。
- **三级逆向结论**：元素级 = JWT；开发级 = RBAC 权限码粒度到按钮；生产级 = 行级隔离（多主体）+ 权责分离。
- **ADR 决策**：JWT + RBAC，权限码 `verify:supplier:audit` / `verify:sample:publish` / `verify:cert:revoke` 等粒度到按钮；审核员取证 ≠ 认证负责人决定（权责分离：AUDITOR 取证、CERT_OFFICER 决定、ADMIN 兜底）；商家/买家按「角色+主体」双重过滤（多主体隔离铁律）。
- **主体身份唯一来源（2026-11-29 金鱼评审 Blocker-4 修正）**：**CertSupplier 为认证侧唯一主体标识**（独立 User 表 + CertSupplier 精简表，userId 关联），多主体隔离的 WHERE 条件以 CertSupplier.id 为准；门户侧通过 API 反查认证结果，**不双向同步**（冲突消解：认证侧字段为准）。SSO 降级为「登录凭证共享」可选增强，不再是主体标识前置依赖。
- **争议点**：是否接 OIDC。决策：第一阶段 JWT 自建（同 sigil-portal），OIDC 留 Phase 9 SSO 增强。

### ADR-010 · 文件上传 = Appwrite Storage + bytea 双写兜底

- **来源**：手册十八（Appwrite 复用 + 双写兜底）+ 上传三铁律（拖拽 + EXIF 正图 + 持久化）。
- **三级逆向结论**：元素级 = 拖拽+高清文件；开发级 = 上传双写（Storage 存 fileId + bytea 兜底）；生产级 = 读取优先 getFileView 失败 fallback bytea（对象存储不可用仍能读）。
- **ADR 决策**：样品拍摄产物（3D/照片/视频/纤毛微距）+ 资质文件上传走 Appwrite Storage + 本地 bytea 双写兜底（对齐 SIGIL 已验证方案）。
- **争议点**：3D/视频大文件是否也双写 bytea。决策：大文件只存 Storage + 哈希，bytea 双写仅小文件（资质/照片），避免 DB 膨胀。**大文件兜底（Major-3 修正）**：大文件哈希 + 元数据始终落 DB 可读，对象存储故障时公开核验页降级为「证据暂不可展示」而非白屏——验真数据是护城河，不丢。

### ADR-011 · 链上存证 = 降级路径（先落哈希后补上链）

- **来源**：Phase 1 ADR-005（链只传递信任不创造信任）+ 深挖（BSN 延安链 + 蚂蚁链 HashOnlyNotaryPayloadDO）。
- **三级逆向结论**：元素级 = sha-256 32 字节哈希上链；开发级 = 幂等键 + 轮询确认；生产级 = 先落哈希 PENDING 后补 CONFIRMED。
- **ADR 决策**：第一阶段 anchorStatus=PENDING 仅存 content_sha256 + payload_hash（已交付哈希完整性），链 SDK（BSN/蚂蚁链）第二阶段按选型接入。
- **争议点**：内地 BSN 延安链 vs 蚂蚁链。决策：两地双轨（内地 BSN/蚂蚁链，香港公开链），物理隔离（红线3），第一阶段都不接，只落哈希。

---

## 四、独立产品数据模型（补 6 张缺失表）

> 复用 `SIGIL原子级拆解-认证端Verify.md` 的 11 张 DDL，独立产品重审后补 monolith 缺失的 6 张表。

| # | 表 | monolith 现状 | 独立产品 |
|:---|:---|:---|:---|
| 1 | supplier_qualification | ❌ 缺 | ✅ 补（资质材料 + file_sha256 唯一） |
| 2 | supplier_audit | ❌ 缺 | ✅ 补（审核状态机 9 态） |
| 3 | media_asset | ❌ 缺 | ✅ 补（拍摄产物 + content_sha256 唯一去重） |
| 4 | inspection_report | ❌ 缺 | ✅ 补（检测报告 + report_no 唯一） |
| 5 | blockchain_anchor | ❌ 缺（现有 Product.anchorHash 散字段） | ✅ 补（独立锚定表 + UNIQUE(refType,refId)） |
| 6 | cert_expiry_alert | ❌ 缺 | ✅ 补（过期预警 + UNIQUE(certId,level)） |
| 7 | certification | ✅ 有（简化） | 🔧 重审（补 scope/validFrom/isVoluntary 字段） |
| 8 | sample / sample_shoot_task | ✅ 有（简化） | 🔧 重审（补 sample_no/tracking_no/4 类产物） |
| 9 | batch / product_batch_binding | ✅ 有 | ✅ 保留（补 batch_no 追溯） |

**完整 DDL 见拆解文档 §四**（11 张表 + CHECK 约束 + 唯一索引，独立产品全量采用）。

---

## 五、Phase 3 结论

**架构闭环**：三级架构树（3 入口 / 12 模块 / 9 功能点 5 要素）锁定；独立产品切分（拆出 monolith 认证模块 + 补公开核验端 + 6 张表）；5 项技术选型 ADR 四项齐全（先逆再定）。

**下一步**：HTML 原型（对标竞品，可浏览逐项验收）→ 量子拆解重审 → STRIDE 威胁建模 → 金鱼审计。
