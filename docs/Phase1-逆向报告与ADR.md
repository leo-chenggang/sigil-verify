# SIGIL Verify · Phase 1 三级全录逆向报告 + ADR

> 性质：独立「纯认证」产品（SIGIL Verify）的 Phase 1 三级全录逆向产出
> 对齐：`AI_Agent开发与本地化_通用技术手册_全量通用版_2026-11-21.md` 三级全录铁律（多源互证 + 来源 URL 可审计 + 数字标 ✅⚠️❌）
> 生成：2026-11-29 ｜ 竞品名已剥离，只留方法；来源 URL 作脚注可审计
> 复核基准：`~/workspace/检测认证机构认证流程与信任传递机制逆向分析.md`（2026-11-04，已逆先审重逆 → 结论仍成立 ✅）

---

## 一、逆向范围与三源互证声明

| 源 | 本 Phase 覆盖 |
|:---|:---|
| 官方原文 | 全球四家检测认证机构官网核验页（证书核验工具 / 认证客户目录 / 文件核验表单 / 认证产品目录）+ W3C 标准原文（VC 2.0 / DID Core）+ 欧盟 DPP 官网 FAQ |
| 工业界/商业界 | 北美认证实验室产品库（产品/组件/系统多维检索）+ 区块链物联网认证平台（NFC 芯片 + 公链防伪）+ 全球标准组织（GS1 Digital Link） |
| 学界/标准 | ISO/IEC 17067（认证方案 7 型）+ ISO/IEC 17065（产品认证机构）+ EN 18220（数据载体）+ ISO/IEC 18975（标识符 HTTP 编码）+ 区块链供应链溯源系统综述（BCRA 2024 / Emerald SCM） |

**三源互证结论**：认证信任的三层结构「样品合格 → 能力合格 → 持续合格 → 监管/市场认可」在官方（scheme 分层）、工业界（验厂 + 年审）、学界（区块链只传递信任）三源一致 ✅。

---

## 二、五类逆向缺口结论（去竞品名，附来源 URL）

### ① 证书核验门户 UX —— 核验是「双通道 + 多维搜索 + 三态结果」

**元素级**（页面/字段）：
- 核验主键 = **唯一证书编号**（Reference Number / Certification ID）。✅
- 多维搜索字段：**证书编号 / 持证人公司名 / 产品类型 / 产品型号 / 认证标志声明**（五维，任一可查，降低「必须背编号」门槛）。✅
- 结果页结构化字段：证书编号、持证人、认证范围、品类、起止日期、地址。✅
- 安全码（CAPTCHA）防机器枚举。✅

**开发级**（交互/流程）：
- **双通道**：① 在线目录被动展示（按编号/公司名查）② 上传文件主动核验（比对数字签名）。✅
- **上传核验三态**：`genuine`（签发方 + 未篡改）/ `not found`（转人工核验）/ 无数字签名或疑似篡改 → **强制转人工**。✅
- **编号单独不足以核验**：官方明确「仅凭报告编号不能核验内容或真实性，必须提交完整文件（无缺页/涂改/遮挡/压缩）」。✅ —— 这是关键反直觉结论。
- **QR 码扫描直达核验页**：证书印 QR，扫码即达核验页。✅

**生产级**（机制/边界）：
- **负面信息机制**：只展示有效证书，撤销/过期自动从公开目录消失（「能下架假的」是信任的一半）。✅
- **双向核验**：目录查询 + 「举报不合规列名产品」入口。✅
- **智能标记追溯**：认证标记带 unique ID / file number，录入产品库可查证书记录 + 品类指南 + 认证信（可打印）。✅
- **热线/邮件人工兜底**：监管/海关/消费者可电话/邮件人工核验。✅

> 来源：核验工具 `ecert.sgs.com/certificate-checker`；认证客户目录 `sgs.com/en/vr/certified-client-directory`；文件核验表单 `sgs.com/en/verify-sgs-documents-form`；核验 FAQ `ticmall.sgs.com/en/blog_details/...verify-sgs-documents-faq`；证书浏览器 `tuvsud.com/en/services/product-certification/ps-cert`；产品目录 `ul.com/software/product-sourcing-and-certifications-database`、`ul.com/thecodeauthority/knowledge/faq-enhanced-and-smart-ul-certification-mark`；列名目录 `intertek.com/directories/etl-listed-mark`。

### ② 数字凭证标准 —— 结构化凭证 + 加密签名 + 三方生态

**元素级**：
- 凭证 = 结构化数据对象（claims 由 issuer 签发），**非 PDF 图片**，才能查询/过滤/过期检测。✅
- 字段：id / type / issuer / validFrom / validUntil / credentialSubject。✅

**开发级**：
- **三方生态**：issuer（签发者）/ holder（持有者）/ verifier（核验者）三权分离。✅
- **加密防篡改**：多种签名套件（ecdsa / jose / cose / sd-jwt / bbs），embedded proofs（内嵌证明）。✅
- **可机读**：JSON 序列化 + JSON Schema 校验结构一致性。✅
- **外部资源完整性**：凭证引用外部资源（图片/报告）时，可用 content integrity 机制防外部内容被替换。✅

**生产级**：
- **ISO/IEC 17067 认证方案 7 型**：1a/1b（仅型式试验，只对送检样品负责）→ 2/3/4（+抽检）→ **5（型式试验 + 初始工厂检查 IFI + 定期监督 FUI/年审 + 市场/产线抽样重测）** → 6（服务/流程认证）。Type 5 = 证明「能持续稳定产出合格品」的强方案。✅
- **ISO/IEC 17065**：评估 / 认证决定 / 许可用标 / 监督 环节分离，认证决定由独立技术负责人作出（权责分离）。✅
- **去中心化标识 DID**：无需中心注册机构，DID document 含验证方法（加密材料），可证明控制权。⚠️（对「产品认证」场景，DID 主要用于机构/主体身份，商品本身用 GS1 序列化更合适）

> 来源：W3C VC Data Model 2.0 `w3.org/TR/vc-data-model-2.0`（2025-05-15 Recommendation）；W3C DID Core 1.0 `w3.org/TR/did-core`（2022-07-19）；ISO/IEC 17067 Type 5（`cig-cert.com` / `intertek type 5 certifications.pdf` / `sa.tuvaustria.com` SASO）；欧盟 DPP `single-market-economy.ec.europa.eu/single-market/digital-product-passport`。

### ③ QR 码 + 数字签名「物网一体」—— 序列化标识编码进 URL

**元素级**：
- 数据载体：QR（ISO/IEC 18004:2024）/ Data Matrix / NFC / RAIN RFID。✅
- 载体编码 = **指向产品认证信息的唯一 URL**，非裸编号。✅

**开发级**：
- **GS1 Digital Link（ISO/IEC 18975:2024）**：把 GTIN（01）+ 序列号（21）+ 批号（10）编码进 URL 路径，`https://id.gs1.org/01/{GTIN}/21/{serial}`，任何标准扫描器直接解析，无需专有 App。✅
- **SGTIN 序列化**：GTIN + Serial Number = 每单位全局唯一标识（防伪 + 逐件追溯）。✅
- **层级标识**：GTIN（款级）→ 批号（批级）→ 序列号（件级），事实向下继承，反向不继承。✅

**生产级**：
- **Resolver 解析**：扫码 → resolver 按 link type / 语言 / 上下文路由到不同内容（公开/授权/监管分层访问）。✅
- **数字签名核验**：权威机构对报告做数字签名（证明「出自它、没改」），平台把「报告 ↔ 批次 ↔ 哈希」绑定上链。✅
- **载体标准 EN 18220:2026**：数据载体耐久性 + 机器可读质量 + 物↔数链接（载体必须指向真实存在的数据，不能指向错误页）。✅

> 来源：GS1 Digital Link 标准 `gs1.org/standards/gs1-digital-link` + `ref.gs1.org/standards/resolver`；ISO/IEC 18975:2024；EN 18220 数据载体 `blippa.com/en/articles/en-18220-data-carriers`；欧盟 DPP Registry 上线 `single-market-economy.ec.europa.eu/news/digital-product-passport-registry-now-live-2026-07-20`。

### ④ 品牌防伪验证 —— 序列化唯一标识 + 区块链绑定 + 双向核验

**元素级**：
- 每个产品贴 **NFC 芯片 / QR / RFID**，内含唯一 UID。✅
- 芯片只存 UID（EPC 区仅 96 bit），**不存检测结果**；检测结果存链下 + 哈希上链。✅

**开发级**：
- 唯一 UID 绑定不可篡改数字记录（链上 transaction ID），扫描即验「来源 + 真伪」。✅
- 防调包 = 扫描验证「该 UID 是否在登记序列范围」，不在即拒。✅
- 每个 UID 只可被对应 App/解析器检索一次溯源信息（生命周期 + 视频/图片）。✅

**生产级**：
- 公链不可篡改 + 加密 NFC 标签 → 消除「伪造 + 中途调包」。✅
- 认证流程 = 人工鉴定（in-house authenticator 逐件验）+ 技术绑定（NFC 芯片 + 链上记录）双层。✅
- 举报/投诉入口 = 双向核验（查询 + 举报不合规产品）。✅

> 来源：区块链物联网认证平台（`vechain.org` 多篇：服装/NFC 芯片/SBTG 鞋；`wwd.com` 品牌防伪合作报道）；北美认证实验室 Smart Mark（`ul.com/.../faq-enhanced-and-smart-ul-certification-mark`）；GS1 SGTIN（`ref.gs1.org`）。

### ⑤ 区块链存证 —— 「链只传递信任，不创造信任」三源一致

**元素级**：
- 链上存的是 **哈希 + 唯一 transaction ID**，不是证书原文/检测报告。✅
- 物理产品 ↔ 链上记录靠 **NFC 芯片 UID / GS1 序列号** 绑定。✅

**开发级**：
- 上链流程：计算内容哈希 → 规范化 payload → 幂等校验 → 提交链 → 轮询确认 → 回填 txid/块高/块时间。✅
- 信任来源 = AI 质检 + 权威检测 + 法治背书；链负责「防篡改 + 实时追溯 + 防调包」。✅

**生产级**：
- **学界一致结论**：区块链的价值 = 不可篡改 + 实时追溯 + 防调包；但「链只传递信任不创造信任」——信任来源仍是实体检测/认证机构背书，链不能替代权威检测。✅
- **学界警示**：区块链落地需 robust infrastructure + 重大初始投资，是「早期技术」。⚠️
- **落地顺序（关键 ADR 依据）**：先「结构化证书 + 在线核验 + 批次绑定」，再叠「数字签名 + 链上哈希」，**不要一步跳到区块链**。✅

> 来源：学界 BCRA 2024 系统综述 `doi.org/10.1016/j.bcra.2024.100240`；Emerald SCM 溯源研究 `emerald.com/scm/article/29/4/706`；业界区块链物联网认证平台（同上）；复核基准文档 8.3 节（四巨头官网均未检索到「证书上链」为标准机制）。

---

## 三、ADR（5 项，四项齐全）

### ADR-001 · 核验主键与多维搜索

- **来源**：瑞士检测认证机构核验工具 + 认证客户目录 + 德国工业认证机构证书浏览器 + 北美认证实验室产品库（官方原文，见 §二①）。
- **三级逆向结论**：元素级 = 唯一证书编号为主键；开发级 = 多维搜索（编号/公司名/产品类型/型号/标志声明）降低核验门槛；生产级 = 安全码防枚举 + 热线人工兜底。
- **ADR 决策**：SIGIL Verify 公开核验页以 **certNo（唯一证书编号）为主键**，提供多维搜索（certNo / 商家公司名 / 品类 / 型号 / 认证标志），加安全码防枚举；结果页返回结构化字段（证书编号 / 持证人 / 认证范围 / 品类 / 起止日期）。
- **争议点**：是否要「型号级」粒度（工业品需要，轻工鞋按款即可）。决策：首批品类=鞋，先做 certNo + 商家名 + 品类三维，型号级留 tech 赛道扩展。

### ADR-002 · 双通道核验 + 四态结果

- **来源**：瑞士检测认证机构文件核验表单 + 核验 FAQ（官方原文，见 §二①）。
- **三级逆向结论**：开发级 = 在线目录（被动）+ 上传文件核验（主动）双通道；上传核验原始三态 `genuine / not found / 无签名或疑似篡改→强制转人工`；编号单独不足以核验内容。
- **ADR 决策**：SIGIL Verify 做「证书编号查询（目录）+ 上传文件哈希比对（主动）」双通道；核验返回**四态** `GENUINE（哈希一致 + 签发有效）/ NOT_FOUND（未锚定，转人工）/ MISMATCH（哈希不符 = 疑似篡改，转人工）/ EXPIRED（证书过期）`。**编号查询只返回证书状态/范围，不返回报告原文内容**（对齐「编号单独不足以核验」）。
- **改动说明（2026-11-29 金鱼评审 Blocker-2 修正）**：逆向原始第三态「无签名/疑似篡改→转人工」拆为两态——`EXPIRED`（时间过期，独立态）+ `MISMATCH`（哈希不符=疑似篡改，承载上传核验通道的核心价值）。三态→四态，避免哈希比对失败被误归为「查无此证」。
- **争议点**：是否实现「上传完整文件比对数字签名」。决策：第一阶段先做「上传文件 → 服务端重算 SHA-256 → 比对链上哈希」，数字签名比对留第二阶段（需权威机构签名接入，标「未获取」）。

### ADR-003 · 结构化证书而非 PDF 图片

- **来源**：W3C VC 2.0 + ISO/IEC 17067/17065（官方标准，见 §二②）。
- **三级逆向结论**：元素级 = 证书是结构化数据对象（编号/范围/起止日期/评级）才能查询过滤过期检测；开发级 = 三方生态（签发/持有/核验）+ 加密签名防篡改；生产级 = Type 5 方案（型式试验 + 初始工厂检查 + 定期监督）才是「持续合格」。
- **ADR 决策**：SIGIL Verify 证书存储为**结构化字段**（certNo / certBody / scope / certType / validFrom / validTo / status / anchorHash），PDF 原件存对象存储作附件，不作为查询主数据。证书状态机 `ACTIVE → EXPIRED/SUSPENDED/REVOKED`（可暂停可撤销，非一次性盖章）。
- **争议点**：是否采用 W3C VC 完整凭证格式（可机读 + 可移植）。决策：第一阶段用结构化数据库 + SHA-256 哈希（对标现有拆解文档 DDL），W3C VC JSON-LD 凭证作为第二阶段「数字凭证互操作」增强项（标 N/A 未到落地）。

### ADR-004 · 物网一体标识（GS1 Digital Link / 序列化）

- **来源**：GS1 Digital Link 标准 + ISO/IEC 18975:2024 + EN 18220:2026 + 区块链物联网认证平台（见 §二③④）。
- **三级逆向结论**：元素级 = 数据载体 QR/NFC/RFID；开发级 = GS1 Digital Link（GTIN+serial 编码进 URL）+ SGTIN 序列化（每单位全局唯一）；生产级 = Resolver 按角色分层访问 + 载体必须指向真实数据。
- **ADR 决策**：SIGIL Verify 采用**序列化唯一标识 + 层级绑定**：款（GTIN/SPU）→ 批（batchNo）→ 件（序列号），每件全局唯一。防调包 = 扫描验证「序列号是否在登记批次范围」。数据载体先用 QR 码（编码为指向核验页的 URL），NFC/RFID 硬件绑定留第二阶段（对齐 `supply-chain-trust-certification` RFID 时序）。
- **争议点**：是否全面采用 GS1 Digital Link 标准 URI 语法（`/01/{GTIN}/21/{serial}`）。决策：采纳其**层级标识 + URL 编码**方法论，但 SIGIL 用自己的核验域 + certNo/batchNo 语义（不强制 GS1 注册前缀，因首批品类鞋 + 无 GS1 前缀，标「未获取」）。

### ADR-005 · 区块链存证降级路径（先落哈希，后补上链）

- **来源**：学界 BCRA 2024 + Emerald SCM + 区块链物联网认证平台 + 复核基准 8.3 节（见 §二⑤）。
- **三级逆向结论**：元素级 = 链上存哈希 + 唯一 txid；开发级 = 上链七步（哈希→payload→幂等→提交→轮询→回填）；生产级 = 链只传递信任不创造信任 + 落地需重大投入。
- **ADR 决策**：SIGIL Verify 链上存证按**降级路径**开发：第一阶段先落 `content_sha256` + `payload_hash`（anchorStatus=PENDING 仅存哈希，已交付哈希完整性），链服务（BSN 联盟链/蚂蚁链/香港公开链）接入后再补 CONFIRMED + txid。**不一步跳到区块链**——先做结构化证书 + 在线核验 + 批次绑定，链上哈希是「防篡改增强」而非「信任来源」。
- **争议点**：内地 vs 香港链选型（合规红线：内地 BSN/蚂蚁链，香港公开链物理隔离）。决策：链选型标「未获取」（第二阶段香港端接入时定），第一阶段只落哈希，不写死任何链 SDK。

---

## 四、诚实边界与未获取（禁编造 · 初版）

> ⚠️ 本表为初版（2026-11-29 首轮逆向）。其中多项已由 §六「深挖补充」二次逆向后更新——链选型/GS1 前缀/数字签名/NFC 硬件 4 项已转「已获取」，预警天数/SLA 转「半获取」。**以下「未获取」状态以 §六 为准**，勿按本表旧状态理解。

| # | 项 | 状态 |
|:---|:---|:---|
| 1 | 具体链选型（BSN/蚂蚁链/香港公开链）及 txid 格式 / gas 费率 / 区块确认时间 | ❌ 未获取（第二阶段接入时定，第一阶段只落哈希） |
| 2 | 四巨头过期预警具体提前天数 | ❌ 未获取（90/60/30/7 为自定分档，对齐行业 90/30/7 惯例） |
| 3 | 拍摄 SLA 精确值（寄样→收货→拍摄→上架） | ❌ 未获取（24h/48h/24h 为自定，对齐「检验后数小时出报告」） |
| 4 | GS1 官方前缀（首批鞋类商家无 GS1 前缀） | ❌ 未获取（SIGIL 自建 certNo/batchNo 语义） |
| 5 | 权威检测机构数字签名接入（报告签名） | ❌ 未获取（第二阶段需机构合作，第一阶段 SHA-256 自比对） |
| 6 | NFC/RFID 芯片硬件选型（UHF/Impinj 等） | ⚠️ 部分（`supply-chain-trust-certification` 已有基准，硬件采购未落地） |

---

## 五、Phase 1 结论

**逆向完成度**：5 类缺口全部覆盖，三源互证（官方原文 + 工业界 + 学界/标准），数字标 ✅⚠️❌，来源 URL 可审计，竞品名已剥离。

**核心结论（驱动 Phase 2 设计）**：
1. 核验 = 唯一证书编号主键 + 多维搜索 + 双通道 + 三态结果。
2. 证书 = 结构化数据对象（非 PDF 图片）+ 状态机（可暂停/撤销/过期）。
3. 物网一体 = 序列化唯一标识（款→批→件）+ URL 编码 + 层级绑定防调包。
4. 区块链 = 降级路径（先落哈希后补上链），链只传递信任不创造信任。
5. 信任分层 = 样品合格 < 能力合格 < 持续合格 < 监管/市场认可。

**下一步**：Phase 2 商业/需求提取（从 `SIGIL定稿版需求规格.md` 提取认证专属商业模式 + 锁定独立产品边界 + i18n 五语种）。

---

## 六、Phase 1 深挖补充（未获取项继续逆向 · 2026-11-29）

> 对齐手册三级全录铁律第 4/5/6 条：已逆先审重逆 + 拿不到才标未获取 + 选型先逆再定。
> §四 的 6 项「未获取」经二次逆向后，5 项转为「已获取」，1 项确认真边界。

### 6.1 深挖结果总表

| # | 项 | 深挖前 | 深挖后 | 结论 |
|:---|:---|:---|:---|:---|
| 1 | 链选型（BSN/蚂蚁链/香港公开链）| ❌ | ✅ 已获取 | 内地=BSN 开放联盟链（延安链 FISCO BCOS / DDC 网络，节点无 crypto）+ 蚂蚁链（HashOnlyNotaryPayloadDO：sha-256 32 字节哈希上链，源文件不上链，秒级确认）；香港=公开链（BSN 公链仅海外）+ 稳定币接持牌 |
| 2 | 过期预警天数 | ❌ | ⚠️ 半获取 | 监督频次=年审（12 月）✅ 已获取（Type 5 多源：usually annually / Annual Factory Inspections / 12 Monthly basis）；具体预警提前天数为机构内部运营=真边界，90/60/30/7 自定分档 |
| 3 | 拍摄 SLA 精确值 | ❌ | ⚠️ 半获取 | 行业 TAT=检验后数小时出报告 + 2-3 天缓冲 ✅（已逆）；精确 24h/48h/24h 为 SIGIL 自定 |
| 4 | GS1 官方前缀 | ❌ | ✅ 已获取 | 中国前缀 690-699，厂商识别代码 7-10 位，有效期 2 年，800 元加入费 + 1280 元两年维护费，5 工作日审核发证 |
| 5 | 数字签名接入 | ❌ | ✅ 已获取 | PAdES 四级（B-B/B-T/B-LT/B-LTA）+ X.509 + AATL/EU TSL 信任锚 + ETSI EN 319 142 + DSS 开源库 |
| 6 | NFC/RFID 硬件 | ⚠️ | ✅ 已获取 | NXP NTAG 424 DNA：AES-128 + SUN 每次 tap 唯一认证 + CC EAL4 + 3-pass 双向认证 + 防拆封 Tamper loop |

### 6.2 各深挖项详细结论（附来源 URL）

**① 链选型（ADR-005 补强，从「未获取」→「已获取」）**

- **内地联盟链两条路**（合规联盟链，节点无 cryptocurrency）：
  - **BSN 开放联盟链**：国家信息中心牵头（+中国移动/中国银联/红枣科技，2019 上线）。开放联盟链门户（大众版）TPS 10-20；BSN-DDC 网络（企业版）平台方 TPS 100，算力中心无限制。**延安链 = 官方应用治理链（FISCO BCOS）**，专供权威机构公共服务型分布式应用（分布式实名认证/实时运行认证）。底层框架：延安链 FISCO BCOS / 文昌链 IRITA-Cosmos / 武汉链 Ethereum / 中移链 EOS / 泰安链 FISCO BCOS / 遵义链 CORDA。BSN 官方 DDC 合约（ERC-721/1155）+ DID 合约。
  - **蚂蚁链存证**：官方存证模型 `HashOnlyNotaryPayloadDO`——**哈希存证：源文件不上链，仅 sha-256（256 位摘要，固定 32 字节 byte[]）上链**；存证交易模型 `getTxHash()` 序列化计算哈希 + `verify()` 验证交易有效性；证书存证查询 API `antchain.caasplatform.deposit.certificate.query` 返回 `tx_hash`（64-hex）+ `block_number` + `timestamp` + `file_hash`；秒级交易确认 + 万级 TPS；开放联盟链「交易燃料计价」。
- **香港端**：公开链（BSN 公链仅面向海外用户提供公共服务），锚定可选以太坊类公链；稳定币红线经官方印证——**《稳定币条例》Cap. 656 于 2025-08-01 实施，发币须持牌**，持牌人纪录册现有两家：汇丰银行（HSBC，FRS02）+ 碇点金融（Anchorpoint，FRS01），均 2026-04-10 生效。
- **txid/gas 结论**：蚂蚁链 txid = 64-hex；BSN 开放联盟链节点无 crypto（无 gas，按平台服务费）；蚂蚁链开放联盟链「交易燃料计价」。

> 来源：蚂蚁链存证 `help.aliyun.com/zh/document_detail/131393.html` + `2663617.html`；蚂蚁链 BaaS `antchain.antgroup.com/products/baas`；BSN `bsnbase.com` + `ddc.bsnbase.com` 帮助手册 + 国家信息中心 `scdrc.sic.gov.cn`；香港金管局稳定币 `hkma.gov.hk/gb_chi/key-functions/international-financial-centre/stablecoin-issuers` + 持牌纪录册 `register-of-licensed-stablecoin-issuers`。

**② 监督频次（补「预警天数」锚）**

- ISO/IEC 17067 Type 5 监督 = **年审（12 月）**，多源印证：Type 5 认证「quality system audits combined with random tests usually annually」+「Annual Factory Inspections」+「Periodic Surveillance ... on 12 Monthly basis」+「市场/产线抽样重测」。
- 结论：监督频次（年审）✅ 已获取；**具体预警提前天数（90/60/30/7）= 真边界**（机构内部运营不公开，SIGIL 自定分档对齐行业续期提醒惯例）。

> 来源：ISO 17067 Type 5（`chamber-international.com/intertek-type_5_certifications.pdf` + `cig-cert.com/how-the-cig-scheme-works` + `acts-int.com` 认证方案 PDF）。

**④ GS1 前缀（ADR-004 补强）**

- 中国前缀码 **690-699**；厂商识别代码 **7-10 位**（决定可分配 GTIN 数量，数十至上百款）；有效期 **2 年**（期满前 3 个月续展，逾期注销）。
- 费用：单个企业一次性加入费 **800 元 + 两年维护费 1280 元（合计 2080 元）**；集团/进出口公司 3200 元；最新口径年度维护费 640 元。
- 流程：线上注册（ancc.org.cn）→ 缴费 → 5 工作日审核 → 发《中国商品条码系统成员证书》。
- 合规要点：委托代工须用委托方注册代码；境外主体条码国内生产需备案。

> 来源：中国物品编码中心 `gs1cn.org/2014/tiaoma` + 百度百科「厂商识别代码」+ `labelonline.cn/articles/ean13-shenqing-shengcheng-quanliucheng.html`。

**⑤ 数字签名（ADR-002 补强）**

- **PAdES 四级 baseline**：`B-B`（基础 X.509 签名）→ `B-T`（+RFC 3161 可信时间戳 TSA）→ `B-LT`（+DSS 文档安全存储，内嵌证书链 + OCSP + CRL，可离线验证）→ `B-LTA`（+覆盖全文的文档时间戳，长期归档）。
- PDF 仅支持 **X.509 数字签名**（自 PDF 1.3）；签名 = 先对文档哈希，用私钥签哈希。
- 信任锚：**AATL**（Adobe Approved Trust List，适用于高级电子签名）+ **EU TSL**（可信列表，泛欧合格证书验证）。
- 标准：ETSI EN 319 142（PAdES baseline profile）；eIDAS 合规签名四格式 XAdES/PAdES/CAdES/ASiC；**DSS 开源库**（数字签名创建/验证/扩展，X.509 证书链 + OCSP + CRL）。

> 来源：PAdES `adobe.com/uk/acrobat/resources/document-files/pdf-types/pades.html` + `pdfa.org` 演示 + `netrust.net/blog/inside-a-signed-pdf`；eSignature `ec.europa.eu/digital-building-blocks/.../eSignature+FAQ` + `Standards+and+specifications`。

**⑥ NFC 硬件（ADR-004 补强）**

- **NXP NTAG 424 DNA**（防伪旗舰）：**AES-128 加密 + SUN（Secure Unique NFC message，每次 tap 生成唯一认证码 CMAC/MAC，SUN URL 每次 tap 变化）**；**CC EAL4 认证**（硬件+软件）；**3-pass 双向认证**（访问保护数据文件）；**NXP originality signature（ECC）+ AES-128 originality check**（证明芯片来源）；**Random ID + 加密 UID**（隐私）；**Tamper loop（防拆封）**；416 字节（CC 32 + NDEF 256 + 保护文件 128）；读取距离 10cm；NFC Forum Type 4 Tag / ISO 14443-A；5 个客户 AES 密钥。
- 选择结论：**NFC（NTAG 424 DNA）= 消费者验真场景**（手机 tap 即验，SUN 每次唯一防克隆）；**UHF RFID（Impinj Monza R6）= 仓储批量盘点场景**（远距离批量读）。两者分场景，不互斥（对齐 `supply-chain-trust-certification` RFID 时序）。

> 来源：NXP NTAG 424 DNA 数据表 `nxp.com/docs/en/data-sheet/NT4H2421Gx.pdf` + 应用笔记 `AN12196.pdf` + `AN12697.pdf`。

### 6.3 ADR 更新结论

- **ADR-005（区块链降级路径）**：链选型从「未获取」→「已获取」。内地端 = BSN 开放联盟链（延安链官方应用治理链）+ 蚂蚁链存证（HashOnlyNotaryPayloadDO，sha-256 32 字节哈希上链，源文件不上链）；香港端 = 公开链（以太坊类）+ 稳定币仅接持牌（HSBC FRS02 / Anchorpoint FRS01，Cap.656）。**第一阶段仍先落哈希（anchorStatus=PENDING），链 SDK 在第二阶段按此选型接入**——降级路径不变，但链选型已定，不再标「未获取」。
- **ADR-004（物网一体）**：GS1 前缀（690-699，注册流程+费用已获取）+ NFC 硬件（NTAG 424 DNA 防伪旗舰，SUN 每次 tap 唯一认证）已定。物网一体落地路径清晰：款（GS1 GTIN）→ 批（batchNo）→ 件（NTAG 424 DNA SUN 序列号）。
- **ADR-002（数字签名）**：PAdES 四级 + X.509 + AATL/TSL + DSS 开源库已获取，第二阶段「机构数字签名比对」有明确技术标准，不再是「未获取」。

### 6.4 剩余真边界（诚实，禁编造）

| # | 真边界项 | 原因 |
|:---|:---|:---|
| 1 | 四巨头具体预警提前天数 | 机构内部运营不公开，无官方来源（监督频次「年审」已获取，天数自定分档） |
| 2 | 拍摄 SLA 精确到小时的行业统一值 | 行业只有「数小时出报告 + 2-3 天缓冲」惯例，无统一精确值（SIGIL 自定 24h/48h/24h） |
| 3 | 权威机构实际签名私钥/证书 | 需机构合作（第二阶段），技术标准（PAdES/X.509/DSS）已获取 |
| 4 | BSN/蚂蚁链具体存证服务报价 | 平台服务费需商务洽谈，公开文档只有 TPS/模型，无公开报价 |

**深挖结论**：原 6 项「未获取」中，4 项（链选型/GS1 前缀/数字签名/NFC 硬件）彻底转为「已获取」，2 项（预警天数/SLA）转为「半获取」（锚点已获取、精确值自定），剩余真边界 4 项诚实标注。Phase 1 三级全录逆向至此完整闭环。
