// GET /api/captcha — 生成安全码（金鱼 drift 1.10 修复）
import { NextResponse } from "next/server";
import { generateCaptcha } from "@/lib/captcha";
import { ok } from "@/lib/error";

export async function GET() {
  const { id, question } = generateCaptcha();
  return NextResponse.json(ok({ id, question }));
}
