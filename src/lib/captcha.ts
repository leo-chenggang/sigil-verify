// 简单安全码（内存 CAPTCHA，防机器人刷核验）
// 金鱼 drift 1.10 修复：Phase1 ADR-001「加安全码防枚举」未落地
import { randomInt } from "crypto";

type Captcha = { answer: string; expiresAt: number };
const store = new Map<string, Captcha>();

export function generateCaptcha(): { id: string; question: string } {
  const id = randomInt(100000, 999999).toString(36) + Date.now().toString(36);
  const a = randomInt(1, 10);
  const b = randomInt(1, 10);
  store.set(id, { answer: String(a + b), expiresAt: Date.now() + 5 * 60_000 });
  return { id, question: `${a} + ${b} = ?` };
}

export function verifyCaptcha(id: string, answer: string): boolean {
  const c = store.get(id);
  if (!c || Date.now() > c.expiresAt) return false;
  store.delete(id); // 一次性使用
  return c.answer === String(answer).trim();
}
