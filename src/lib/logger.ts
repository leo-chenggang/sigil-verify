// 结构化 JSON 日志 + trace_id（大型项目标准：trace_id 关联一次请求的所有日志，配合 ELK/监控检索）
import { randomUUID } from "node:crypto";

type Level = "info" | "warn" | "error";

function emit(level: Level, msg: string, traceId?: string, ctx?: Record<string, unknown>) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    service: "sigil-verify",
    traceId: traceId ?? "-",
    msg,
    ...(ctx ?? {}),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const newTraceId = () => randomUUID().slice(0, 8);

export const logger = {
  info: (msg: string, traceId?: string, ctx?: Record<string, unknown>) => emit("info", msg, traceId, ctx),
  warn: (msg: string, traceId?: string, ctx?: Record<string, unknown>) => emit("warn", msg, traceId, ctx),
  error: (msg: string, traceId?: string, ctx?: Record<string, unknown>) => emit("error", msg, traceId, ctx),
};
