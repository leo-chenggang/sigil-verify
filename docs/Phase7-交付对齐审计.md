# SIGIL Verify · Phase 7 交付对齐审计

> 对齐 fullstack-dev-pitfalls「交付前对齐审计清单 13 项」+ 65 条 pitfalls
> 生成：2026-11-29

---

## 一、13 项交付前对齐审计（逐项结果）

| # | 审计项 | 结论 | 说明 |
|:---|:---|:---:|:---|
| 1 | 字段三对照 | ⚠️ | API 层字段齐全，cert 核验页显示核心字段（certNo/supplier/scope/validTo/anchor）；无后台管理 UI（Phase 4 步骤19 未做） |
| 2 | 后台四件套 | ✅ | 证书：create/suspend/revoke/list 四态齐全（证书不可变，编辑=撤销重签符合设计）；商家：register/audit/list（审核状态机替代编辑）|
| 3 | 数据流闭环 | ⚠️ | 证书→核验消费 ✅；取证 findings/预警 alerts/资质 qualifications **无前端消费点**（有入口无出口，pitfall 28/35）|
| 4 | 软删过滤 | ✅ | 用状态机 status（无 isActive），核验页过滤 REVOKED/SUSPENDED→NOT_FOUND |
| 5 | seed 幂等 | ✅ | findFirst + create / upsert，无 deleteMany 业务数据 |
| 6 | 文件上传持久 | ⚠️ | 本地 public/uploads/（文件系统），云环境部署会覆盖（pitfall 31，Phase 10 部署改对象存储/DB bytea）|
| 7 | 多语言 | ✅ | i18n 框架 + 4 页面接入 useTranslations（详细文案仍有中文残留，后续补）|
| 8 | 残留清理 | ✅ | 无定位变更 |
| 9 | favicon | ✅ | icon.svg 已配（SIGIL 品牌 S 标记）|
| 10 | 中文打包 | — | Phase 10 部署时用 Python zipfile |
| 11 | 空值覆盖 | ✅ | 无编辑场景（只有注册/创建），save 无空值覆盖风险 |
| 12 | POST/PUT 对称 | ✅ | 无 PUT 编辑接口（POST 创建 + 状态机流转）|
| 13 | force-dynamic | ✅ | 4 个读数据库 GET API 已加 `force-dynamic`（pitfall 42）|

---

## 二、本次修复（真实凭证）

| 修复 | 内容 | 验证 |
|:---|:---|:---|
| force-dynamic | certifications/verify/samples/alerts 4 个 GET API | ✅ grep 回读 4/4 + build |
| favicon | src/app/icon.svg（深蓝#131921 + 橙#ff9900 S 标记） | ✅ build 识别 /icon.svg |
| i18n 文案化 | cert/login/verify/supplier 4 页面接入 useTranslations（标题/按钮/四态标签/nav） | ✅ build + 29 测试 |

---

## 三、诚实边界（Phase 7 剩余 / 后续补）

1. **数据流闭环消费点**（pitfall 28/35）：
   - 取证 findings → 无展示页（MIG 工作台应显示审核 findings）
   - 预警 alerts → 无展示页（MIG 工作台应显示过期预警列表）
   - 资质 qualifications → 无展示页（审核时应能查看商家资质）
2. **i18n 详细文案**：4 页面关键文案已 i18n，但表单标签/错误提示/详细描述仍有中文残留（逐条替换是后续工作）
3. **文件上传持久**：本地文件系统方案（Phase 6 决策），云环境需改对象存储/DB bytea（Phase 10 部署时处理）
4. **后台管理 UI**：Ant Design ProTable（Phase 4 步骤 19）未做，当前是「API 层 + 轻量前端」

---

*Phase 7 交付对齐审计完成。核心 13 项中 8 项 ✅、4 项 ⚠️、1 项 —。*
