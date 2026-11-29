# SIGIL Verify · 独立认证产品

> 基于 MIG SIGIL 商业背景的**独立纯认证产品**，卖「盖在货上的信任章」——第三方拍摄验真 + 结构化证书 + 链上存证 + 买家免登录公开核验。完成后通过显式 API 回链 MIG SIGIL 门户。

## 定位（金鱼评审修正后）

第一阶段诚实交付「**验真 + 存证**」两层信任：第三方拍摄验真（3D/纤毛微距/纤毛级可见）+ 资质审核 + 哈希存证（防篡改）。**不承诺「权威机构认证背书」**（P2 go/no-go 门禁）。护城河 = 拍摄验真数据（不可复制），而非结构化证书/状态机（标准可复制）。

## 技术栈

- Next.js 16.4.5 + React 19.3 + TypeScript 5
- Prisma 6.19.3 + PostgreSQL（独立库 sigil_verify）
- jose（JWT）+ bcryptjs（密码哈希）
- 端口 3102（本地 dev）

## 目录结构

```
docs/               # Phase 1-3 设计文档（逆向报告/商业/架构/威胁建模/金鱼评审）
prisma/schema.prisma # 15 model + 5 状态机枚举（CertSupplier/CertProduct 精简表 + 6 张认证表）
prisma/seed.ts      # 幂等测试数据（5 角色账号 + 测试证书）
src/lib/            # prisma/auth/rbac/stateMachine/hash/resolve/error
src/app/api/        # auth + certifications(四态核验) + suppliers/samples/anchors/batches
src/app/cert/       # 公开核验端（买家免登录，四态）
src/app/supplier/   # 商家认证端
src/app/verify/     # MIG 认证工作台
src/app/login/      # 登录
tests/              # 状态机纯函数测试
```

## 开发命令

```bash
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"  # 坑：后台进程旧 node 排前
pnpm dev            # 或 npm run dev（端口 3102）
npm run db:push     # prisma db push
npm run db:seed     # seed 幂等
npm run build       # next build --webpack
npm test            # node --test（状态机纯函数）
```

## 测试账号（seed）

| 角色 | 账号 | 密码 |
|:---|:---|:---|
| MIG 管理员 | admin@verify.local | Test1234! |
| 审核员 | auditor@verify.local | Test1234! |
| 拍摄员 | photo@verify.local | Test1234! |
| 认证负责人 | cert@verify.local | Test1234! |

## 核心闭环

1. **公开核验**（买家免登录）：`GET /api/certifications/{certNo}/verify` → 四态 GENUINE / NOT_FOUND / MISMATCH / EXPIRED
2. **上传文件核验**：`POST /api/certifications/{certNo}/verify`（服务端重算 SHA-256 比对链上哈希）
3. **证书签发**（CERT_OFFICER 权责分离）：`POST /api/certifications`
4. **链上存证**（降级路径）：`POST /api/anchors`（先落哈希 PENDING）

## 设计文档（docs/）

- Phase1-逆向报告与ADR.md（三级全录逆向 + 5 ADR）
- Phase2-商业与需求.md（商业闭环 + 需求 P0/P1/P2）
- Phase2补-国企投资逆向.md（国企资金红线）
- Phase3-架构与选型.md（三级架构树 + 5 选型 ADR）
- Phase3-STRIDE威胁建模.md（6 类威胁 + 鉴权矩阵）
- Phase3-金鱼评审修复记录.md（fresh-eyes 评审闭环）
