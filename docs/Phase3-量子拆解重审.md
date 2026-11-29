# SIGIL Verify · Phase 3 量子拆解重审（独立产品数据模型）

> 性质：复用 `SIGIL原子级拆解-认证端Verify.md`（41 要素 + 11 张 DDL + 5 状态机），按「独立产品」重审
> 对齐：quantum-element-standard（三层深挖法）+ 多主体隔离铁律
> 生成：2026-11-29 ｜ 状态：设计阶段

---

## 一、独立产品数据模型决策（ADR-012 · Supplier/Product 依赖处理）

**问题**：拆解文档 11 张认证表的 DDL 含 `REFERENCES supplier(id)` / `REFERENCES product(id)`，但 Supplier/Product 完整表在 monolith（sigil-portal），独立产品不共享库。

**三选一**（先逆再定）：
| 方案 | 内容 | 优劣 |
|:---|:---|:---|
| A 认证视角精简表 | 独立产品自建认证必需的 Supplier/Product 精简表 | ✅ 自足 ✅ 隔离；⚠️ 与 monolith 双份商家数据需对账 |
| B 外部标识软关联 | 存 supplier_ref/product_ref（门户标识）+ 回链 API 对账 | ✅ 无重复；⚠️ 依赖门户 API 可用性 |
| C 共享库 | 认证表与 monolith 共用 PG 库 | ❌ 违反「新项目=新库」铁律 + 耦合 |

**ADR-012 决策**：采用 **方案 A（认证视角精简表）** + supplier_ref/product_ref 软关联字段。独立产品建精简 `CertSupplier`（companyName/licenseNo/uscc/contactName 等认证必需字段）+ `CertProduct`（spu/name/category 认证必需字段），认证表 FK 指向精简表；同时保留 supplier_ref/product_ref（存门户标识）供回链对账（Phase 9 通过 API 同步，不连库）。**CertSupplier 为认证侧唯一主体标识（Blocker-4 修正）：门户侧 API 反查认证结果，不双向同步，冲突消解以认证侧字段为准。**

**争议点**：商家基础信息双份维护。决策：认证必需字段（公司名/信用代码/资质）以独立产品为准（认证是「验真源头」），门户通过 API 拉取认证结果回填，不反向同步。

---

## 二、6 张缺失表采用确认（monolith 缺 → 独立产品补）

> 完整 DDL 见拆解文档 §四，独立产品全量采用，此处列关键点。

| # | 表 | 关键字段 + 约束 | 状态机 |
|:---|:---|:---|:---|
| 1 | supplier_qualification | qualType(6类) + file_sha256 + UNIQUE(supplier_id,qual_type) | — |
| 2 | supplier_audit | 9 态状态机 + auditor_id + decision_note + valid_from/to | SUBMITTED→DOC_REVIEWING→…→APPROVED/REJECTED/REVOKED |
| 3 | media_asset | content_sha256 + meta_sha256 + is_original + UNIQUE(content_sha256) | — |
| 4 | inspection_report | report_no 唯一 + cert_body + report_type + file_sha256 | ACTIVE/EXPIRED/REVOKED |
| 5 | blockchain_anchor | anchor_ref_type/ref_id + payload_hash + UNIQUE(ref_type,ref_id) | PENDING/CONFIRMED/FAILED |
| 6 | cert_expiry_alert | alert_level(D90/D60/D30/D7/EXPIRED) + UNIQUE(cert_id,level) | PENDING/SENT/ACKED/DISMISSED |

**独立产品重审调整**：
- `supplier_id` → FK 指向 `CertSupplier`（精简表，非 monolith Supplier）。
- `product_id` → FK 指向 `CertProduct`（精简表）。
- 认证表新增 `supplier_ref` / `product_ref` 软关联字段（存门户标识，回链对账用）。

---

## 三、公开核验端新增（monolith 缺 → 独立产品补）

| 模块 | 内容 | 状态 |
|:---|:---|:---|
| 公开核验页 `/cert` | 买家免登录 certNo 查询 + 三态结果 + 多维搜索 + 安全码 | monolith ❌ 缺 → 独立产品 ✅ 补 |
| 上传文件核验 | 上传文件 → 服务端重算哈希 → 比对链上锚定 | monolith ❌ 缺 → 独立产品 ✅ 补 |
| 多维搜索 | certNo / 商家名 / 品类 / 型号 | monolith ❌ 缺 → 独立产品 ✅ 补 |

---

## 四、41 要素覆盖确认（独立产品全量采用）

- 前端 13 要素：认证工作台路由/组件 6 态/商家审核字段/表单校验/埋点/异常空态/i18n/合规弹窗/性能/弱网降级/a11y/灰度开关/组件性能 —— ✅ 全量采用（独立产品按三端重排）。
- 后台 11 要素：列表查询/字段格式化/脱敏/按钮级 RBAC/操作日志/行级隔离/字段联动/审批流/报表/工单 SLA/数据分级 —— ✅ 全量采用。
- 后端 17 要素：API 校验/鉴权/DDL/状态机/幂等锁/限流熔断/消息队列/第三方依赖/缓存/跨境脱敏/SLO/四金信号/容量压测/灰度/风控/履约 SLA/认证质量 —— ✅ 全量采用（链相关降级路径）。

---

## 五、Phase 3 量子拆解结论

**重审闭环**：ADR-012（认证视角精简表 + 软关联）解决 Supplier/Product 依赖；6 张缺失表采用确认（DDL 在拆解文档 §四）；公开核验端新增 3 模块；41 要素全量覆盖确认。

**下一步**：设计审计（fresh-eyes-review 金鱼隔离评审）→ Phase 3 收官。
