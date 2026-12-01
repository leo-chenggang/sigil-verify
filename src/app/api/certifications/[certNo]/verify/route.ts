// GET/POST /api/certifications/[certNo]/verify — 公开核验（买家免登录，四态）
// 四态（Blocker-2 修正）：GENUINE / NOT_FOUND / MISMATCH / EXPIRED
// 对齐 Phase 1 逆向：核验「签发方 + 完整性」两维度；编号单独不足以核验内容
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sha256Hex } from "@/lib/hash";
import { ok, fail, Err } from "@/lib/error";
import { cacheGet, cacheSet } from "@/lib/cache";

export const dynamic = "force-dynamic"; // 读数据库 GET 防缓存（pitfall 42）
import { rateLimit, clientIp } from "@/lib/rateLimit";

type Params = { params: Promise<{ certNo: string }> };

// 公开核验（编号查询，匿名只读，返回证书状态/范围，不返回报告原文）
export async function GET(req: NextRequest, { params }: Params) {
  // IP 限流（公开核验编号查询防枚举——金鱼 drift 3.2）
  if (!rateLimit(`verify-get:${clientIp(req)}`, 100, 60_000)) {
    return NextResponse.json(fail(Err.RATE_LIMIT, "核验过于频繁，请稍后再试"), { status: 429 });
  }
  const { certNo } = await params;

  // 缓存命中（GENUINE 结果缓存 60s，高频读降 DB 压力；NOT_FOUND/EXPIRED 不缓存因状态可能变）
  const cached = cacheGet<{ status: string; data: Record<string, unknown> }>(`cert:${certNo}`);
  if (cached) {
    return NextResponse.json(ok(cached.data));
  }

  // 核验日志（复制检测，BrandedMark 模式）：记录每次公开核验（fire-and-forget）
  const ua = req.headers.get("user-agent") ?? "";
  void prisma.verificationLog.create({
    data: {
      certNo,
      ip: clientIp(req),
      device: ua.slice(0, 200),
      result: "QUERY",
    },
  }).catch(() => {});

  const cert = await prisma.certification.findUnique({
    where: { certNo },
    include: { supplier: true, anchor: true },
  });

  // 负面信息机制：撤销/不存在 → NOT_FOUND（等同下架，不暴露细节）
  if (!cert || cert.status === "REVOKED" || cert.status === "SUSPENDED") {
    return NextResponse.json(ok({ verified: false, status: "NOT_FOUND" }));
  }

  // 过期判断（status=EXPIRED 或 validTo 已过）
  if (cert.status === "EXPIRED" || new Date(cert.validTo) < new Date()) {
    return NextResponse.json(
      ok({ verified: false, status: "EXPIRED", certNo, validTo: cert.validTo })
    );
  }

  // 有效 → GENUINE（签发方 + 未篡改，结构化字段展示）
  // 复制检测（BrandedMark 模式）：同 certNo 10 分钟内核验 > 5 次 → 标记疑似复制/异常
  const dupCount = await prisma.verificationLog.count({
    where: {
      certNo,
      createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) },
    },
  });
  const dupAlert = dupCount > 5;

  const resultData = {
    verified: true,
    status: "GENUINE",
    certNo: cert.certNo,
    certBody: cert.certBody,
    supplier: cert.supplier.companyName,
    scope: cert.scope,
    certType: cert.certType,
    validFrom: cert.validFrom,
    validTo: cert.validTo,
    origin: cert.origin,
    material: cert.material,
    manufactureDate: cert.manufactureDate,
    dupAlert,
    anchor: cert.anchor
      ? { txid: cert.anchor.txid, anchorStatus: cert.anchor.anchorStatus }
      : null,
  };
  // 缓存 GENUINE 结果 60s（高频读降 DB 压力；签发/暂停/撤销时主动 invalidate）
  cacheSet(`cert:${certNo}`, resultData);

  return NextResponse.json(ok(resultData));
}

// 上传文件核验（主动核验通道：服务端重算 SHA-256 → 比对链上哈希）
// MISMATCH = 哈希不符（疑似篡改），承载上传核验的核心价值
export async function POST(req: NextRequest, { params }: Params) {
  // IP 限流（公开核验上传防刷——M1 修复）
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json(fail(Err.RATE_LIMIT, "核验过于频繁，请稍后再试"), { status: 429 });
  }
  const { certNo } = await params;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;

  if (!file) {
    return NextResponse.json(fail(Err.PARAM, "请上传证书/报告文件"), { status: 400 });
  }

  // 大小限制（防公开上传 OOM DoS——M2 修复）
  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json(fail(Err.PARAM, "文件大小超过 20MB 限制"), { status: 400 });
  }

  // 服务端流式重算 SHA-256（不信前端哈希，防伪造）
  const buf = Buffer.from(await file.arrayBuffer());
  const contentSha256 = sha256Hex(buf);

  const cert = await prisma.certification.findUnique({
    where: { certNo },
    include: { anchor: true },
  });

  if (!cert || cert.status === "REVOKED" || cert.status === "SUSPENDED") {
    return NextResponse.json(ok({ verified: false, status: "NOT_FOUND" }));
  }

  // 未锚定 → NOT_FOUND（无哈希可比对）
  if (!cert.anchor) {
    return NextResponse.json(ok({ verified: false, status: "NOT_FOUND" }));
  }

  // 哈希比对 → MISMATCH（疑似篡改，转人工）
  if (cert.anchor.contentSha256 !== contentSha256) {
    return NextResponse.json(ok({ verified: false, status: "MISMATCH" }));
  }

  // 哈希一致 + 过期判断
  if (cert.status === "EXPIRED" || new Date(cert.validTo) < new Date()) {
    return NextResponse.json(
      ok({ verified: false, status: "EXPIRED", certNo, validTo: cert.validTo })
    );
  }

  // 哈希一致 + 签发有效 → GENUINE
  return NextResponse.json(
    ok({ verified: true, status: "GENUINE", certNo, matchedHash: contentSha256 })
  );
}
