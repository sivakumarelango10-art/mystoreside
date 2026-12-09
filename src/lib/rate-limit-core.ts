import { redisPipeline } from "./redis";

/**
 * Sliding-window counter (two fixed windows, the previous one weighted by how much of it still overlaps).
 * Shared through Redis when configured; otherwise per-process memory. Edge-safe: no Node or Prisma imports.
 */
const memory = new Map<string, { count: number; expires: number }>();
function memIncr(key: string, ttl: number, now: number) {
  const e = memory.get(key);
  if (!e || e.expires < now) {
    memory.set(key, { count: 1, expires: now + ttl });
    if (memory.size > 50_000) for (const [k, v] of memory) if (v.expires < now) memory.delete(k);
    return 1;
  }
  return ++e.count;
}
const memGet = (key: string, now: number) => {
  const e = memory.get(key);
  return e && e.expires >= now ? e.count : 0;
};

export type LimitResult = { ok: boolean; limit: number; remaining: number; retryAfter: number };

export async function checkLimit(key: string, limit: number, windowMs: number, now = Date.now()): Promise<LimitResult> {
  const slot = Math.floor(now / windowMs);
  const cur = `rl:${key}:${slot}`;
  const prev = `rl:${key}:${slot - 1}`;
  let count: number;
  let before: number;
  const r = await redisPipeline([["INCR", cur], ["PEXPIRE", cur, windowMs * 2], ["GET", prev]]);
  if (r) {
    count = Number(r[0]) || 0;
    before = Number(r[2]) || 0;
  } else {
    count = memIncr(cur, windowMs * 2, now);
    before = memGet(prev, now);
  }
  const elapsed = (now % windowMs) / windowMs;
  const weighted = before * (1 - elapsed) + count;
  const ok = weighted <= limit;
  const retryAfter = ok ? 0 : Math.max(1, Math.ceil((windowMs - (now % windowMs)) / 1000));
  return { ok, limit, remaining: Math.max(0, Math.floor(limit - weighted)), retryAfter };
}
