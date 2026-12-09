/**
 * Minimal Redis client over Upstash's REST API: plain fetch, so it runs in serverless functions and in
 * edge middleware alike. Configure with UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN (or Vercel's
 * KV_REST_API_URL/KV_REST_API_TOKEN). Without them every call returns null and callers fall back.
 */

type Cmd = (string | number)[];

function config() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export const redisEnabled = () => config() !== null;

/** Runs commands in one round trip. Returns null (never throws) if Redis is missing or unreachable. */
export async function redisPipeline(cmds: Cmd[], timeoutMs = 800): Promise<unknown[] | null> {
  const c = config();
  if (!c) return null;
  try {
    const res = await fetch(`${c.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    if (out.some((r) => r.error)) return null;
    return out.map((r) => r.result);
  } catch {
    return null;
  }
}

export async function redis(...cmd: Cmd) {
  const r = await redisPipeline([cmd]);
  return r ? r[0] : null;
}
