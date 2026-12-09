import { ApiError } from "./api";
import { checkLimit } from "./rate-limit-core";
export { checkLimit } from "./rate-limit-core";

/**
 * Rate limiting for route handlers. Counters live in Redis when configured, so every app instance shares
 * them; otherwise in this process's memory, which is only correct for a single instance.
 */

export class RateLimitError extends ApiError {
  constructor(public limit: number, public retryAfter: number) {
    super(429, `Too many requests. Try again in ${retryAfter < 90 ? `${retryAfter}s` : `${Math.ceil(retryAfter / 60)} minutes`}.`);
  }
}

/** Throws a 429 (with Retry-After) when the key is over its limit. */
export async function rateLimit(key: string, limit: number, windowMs: number) {
  const r = await checkLimit(key, limit, windowMs);
  if (!r.ok) throw new RateLimitError(limit, r.retryAfter);
  return r;
}

/** Paid plans get proportionally more headroom on per-store limits. */
const PLAN_SCALE = { FREE: 1, GROWTH: 3, PRO: 10 } as const;
export function planLimit(plan: keyof typeof PLAN_SCALE, base: number) {
  return base * PLAN_SCALE[plan];
}
