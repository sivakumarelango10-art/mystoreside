import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { redis, redisEnabled } from "@/lib/redis";

export const dynamic = "force-dynamic";

async function timed<T>(fn: () => Promise<T>, ms: number) {
  const start = Date.now();
  try {
    await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
    return { ok: true, ms: Date.now() - start };
  } catch {
    return { ok: false, ms: Date.now() - start };
  }
}

/**
 * Readiness: can this instance serve traffic? The database is required; Redis is optional (we fall back
 * to in-memory limits), so it's reported but never fails the check. Load balancers should route on this.
 */
export async function GET() {
  const database = await timed(() => db.$queryRaw`SELECT 1`, 3000);
  const cache = redisEnabled() ? await timed(async () => { if ((await redis("PING")) !== "PONG") throw new Error("no pong"); }, 1500) : null;
  const ready = database.ok;
  return NextResponse.json(
    { status: ready ? "ready" : "unavailable", checks: { database, redis: cache ?? "not configured" } },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
