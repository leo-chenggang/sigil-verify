# SIGIL Verify · Phase 9 回链 MIG SIGIL 方案

> 本项目独有收尾环节：独立认证产品 SIGIL Verify 回链 MIG SIGIL 门户
> 生成：2026-11-29 ｜ 部署态：SIGIL Verify @3102 + sigil-portal @3004（同机 146.56.232.148）

---

## 一、回链方案（三选一，倾向都实现）

| 方案 | 说明 | 落点 | 状态 |
|:---|:---|:---|:---|
| ① SSO 单点登录 | 门户登录态互通认证服务（JWT 域共享 / OIDC） | 商家从门户跳认证无感 | 待定（需域共享）|
| ② 公开核验 API | 门户商品页调用认证服务公开核验 | `GET /api/certifications/{certNo}/verify`（免登录）| ✅ 已部署 |
| ③ 徽章回链 | 认证结果回写门户 Product 认证字段 | `Product.certStatus`/`verifiedMediaBy`/`anchorHash` | 待落地 |

---

## 二、数据契约（跨库显式 API，禁直连库）

| 字段 | SIGIL Verify | MIG SIGIL（sigil-portal） | 对账方式 |
|:---|:---|:---|:---|
| **certNo** | `Certification.certNo`（唯一主键）| `Certification.certNo` | 唯一主键，跨库对账锚点 |
| **anchorHash** | `BlockchainAnchor.contentSha256`（64-hex）| `Product.anchorHash` | 哈希一致 = 未篡改 |
| **anchorTxHash** | `BlockchainAnchor.txid`（第二阶段）| `Product.anchorTxHash` | 链上验证 |
| **batchNo** | `Batch.batchNo`（唯一）| `ProductBatchBinding` | 批次绑定对账 |
| **verifiedMediaBy** | `MediaAsset`（MIG 拍摄产物）| `Product.verifiedMediaBy` | 验真操作人 |
| **certStatus** | `Certification.status`（ACTIVE/SUSPENDED/REVOKED/EXPIRED）| `Product.certStatus`（CertificationStatus）| 状态同步 |

**契约原则**：跨库引用走**显式 HTTP API**（sigil-portal 调 SIGIL Verify 公开核验 API），**禁止直接连对方数据库**。

---

## 三、回链落地（最小可用）

### 3.1 公开核验 API 回链（已具备，需接线）

SIGIL Verify 公开核验 API（免登录）：
```
GET http://146.56.232.148:3102/api/certifications/{certNo}/verify
→ { verified, status: GENUINE/NOT_FOUND/MISMATCH/EXPIRED, certNo, supplier, scope, anchor }
```

sigil-portal 接线点：
- 商品详情页「MIG 验真」徽章 → 点击跳转 `http://146.56.232.148:3102/cert?certNo={certNo}`
- 认证端 /verify → 核验链接

### 3.2 徽章回链（第二阶段，需回调）

SIGIL Verify 签发/撤销/暂停时，通过回调或门户主动拉取，回写 `Product.certStatus` + `verifiedMediaBy` + `anchorHash`。

### 3.3 SSO（第三阶段，需域共享）

两个服务共享 JWT 域（同域 cookie）或接 OIDC provider（authentik）。

---

## 四、红线复核（三大红线，回链逐条确认不触线）

| # | 红线 | 复核结论 |
|:---|:---|:---|
| 1 | **转口合规** | 认证服务只验「商品真实性 + 批次检测」，不出原产地证明、不碰海关 HS 编码申报 ✅ |
| 2 | **国企资金只进认证实体股权** | SIGIL Verify 纯认证收费（认证费 + 按双使用费），国企资金只投「检测认证实体」股权，不碰代币/流水池/稳定币 ✅ |
| 3 | **稳定币只接持牌机构** | 认证服务无支付环节（收费走门户既有支付通道），稳定币（若接）只接香港持牌（HSBC FRS02 / Anchorpoint FRS01）✅ |

---

## 五、诚实边界

1. **SSO（方案①）**：需两个服务共享 JWT 域或接 OIDC，是较大改动，标注为第三阶段（当前两服务独立 JWT）。
2. **徽章回链（方案③）**：需 SIGIL Verify 签发/撤销时回调门户，或门户定时拉取，是第二阶段（当前公开核验 API 已可跨服务验证）。
3. **公开核验 API（方案②）**：已部署可用，第一阶段最小可用回链 = sigil-portal 商品页/认证端加「核验链接」。
