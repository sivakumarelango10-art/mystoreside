import "server-only";
import type { BackgroundJob, Prisma } from "@prisma/client";
import { db } from "./db";
import { log } from "./log";

/**
 * A Postgres-backed job queue. Jobs are claimed with FOR UPDATE SKIP LOCKED, so any number of instances
 * (request handlers via after(), the cron sweeper) can work the queue without double-processing.
 * Failures retry with exponential backoff and jitter; after maxAttempts the job is marked "dead" and
 * shows up in the admin console for a manual retry.
 */

/** Thrown by a handler to say "not done yet, look again later" without counting as a failure. */
export class RetryLater extends Error {
  constructor(public delayMs: number) {
    super("retry later");
  }
}

export type Handler = (job: BackgroundJob) => Promise<void>;
const handlers = new Map<string, Handler>();
export function registerHandler(type: string, fn: Handler) {
  handlers.set(type, fn);
}

export async function enqueue(
  type: string,
  payload: Prisma.InputJsonValue,
  opts: { storeId?: string; priority?: number; runAt?: Date; idempotencyKey?: string; maxAttempts?: number } = {},
) {
  try {
    return await db.backgroundJob.create({
      data: { type, payload, storeId: opts.storeId, priority: opts.priority ?? 0, runAt: opts.runAt ?? new Date(), idempotencyKey: opts.idempotencyKey, maxAttempts: opts.maxAttempts ?? 5 },
    });
  } catch (e) {
    // Same idempotency key: the job already exists, which is the point.
    if ((e as { code?: string }).code === "P2002" && opts.idempotencyKey) return db.backgroundJob.findUnique({ where: { idempotencyKey: opts.idempotencyKey } });
    throw e;
  }
}

export function backoffMs(attempt: number) {
  const base = Math.min(60 * 60_000, 30_000 * 2 ** Math.max(0, attempt - 1));
  return Math.round(base * (0.8 + Math.random() * 0.4));
}

const STALE_MS = 10 * 60_000;

async function claim(limit: number): Promise<BackgroundJob[]> {
  // A worker that died mid-job leaves it "running"; hand it back to the queue.
  await db.backgroundJob.updateMany({ where: { status: "running", lockedAt: { lt: new Date(Date.now() - STALE_MS) } }, data: { status: "queued", lockedAt: null } });
  return db.$queryRaw<BackgroundJob[]>`
    UPDATE "BackgroundJob" SET status = 'running', "lockedAt" = now(), attempts = attempts + 1, "updatedAt" = now()
    WHERE id IN (
      SELECT id FROM "BackgroundJob"
      WHERE status = 'queued' AND "runAt" <= now()
      ORDER BY priority DESC, "runAt" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *`;
}

/** Works through due jobs until none are left, `max` have run, or the time budget is spent. */
export async function processJobs({ max = 20, budgetMs = 25_000, concurrency = 4 } = {}) {
  const started = Date.now();
  let ran = 0;
  while (ran < max && Date.now() - started < budgetMs) {
    const batch = await claim(Math.min(concurrency, max - ran));
    if (batch.length === 0) break;
    ran += batch.length;
    await Promise.all(batch.map(runOne));
  }
  return { ran };
}

async function runOne(job: BackgroundJob) {
  const handler = handlers.get(job.type);
  try {
    if (!handler) throw new Error(`No handler for job type ${job.type}`);
    await handler(job);
    await db.backgroundJob.update({ where: { id: job.id }, data: { status: "done", lockedAt: null, lastError: null } });
  } catch (e) {
    if (e instanceof RetryLater) {
      // Polling isn't a failure: give the attempt back.
      await db.backgroundJob.update({ where: { id: job.id }, data: { status: "queued", lockedAt: null, attempts: { decrement: 1 }, runAt: new Date(Date.now() + e.delayMs) } });
      return;
    }
    const message = e instanceof Error ? e.message : String(e);
    const dead = job.attempts >= job.maxAttempts;
    log(dead ? "error" : "warn", "background job failed", { id: job.id, type: job.type, attempt: job.attempts, dead, error: message });
    await db.backgroundJob.update({
      where: { id: job.id },
      data: { status: dead ? "dead" : "queued", lockedAt: null, lastError: message.slice(0, 500), runAt: new Date(Date.now() + backoffMs(job.attempts)) },
    });
  }
}

export async function cancelJob(id: string, storeId?: string) {
  const r = await db.backgroundJob.updateMany({ where: { id, status: "queued", ...(storeId ? { storeId } : {}) }, data: { status: "canceled" } });
  return r.count === 1;
}

export async function retryDeadJob(id: string) {
  const r = await db.backgroundJob.updateMany({ where: { id, status: "dead" }, data: { status: "queued", attempts: 0, runAt: new Date(), lastError: null } });
  return r.count === 1;
}

export async function queueStats() {
  const rows = await db.backgroundJob.groupBy({ by: ["status"], _count: true });
  return Object.fromEntries(rows.map((r) => [r.status, r._count])) as Record<string, number>;
}

let lastKick = 0;
/**
 * Works a few due jobs after the current response is sent (Next's after()). Called from busy routes,
 * so the queue keeps moving between cron sweeps. At most once every 20 seconds per instance.
 */
export async function kickQueue() {
  const now = Date.now();
  if (now - lastKick < 20_000) return;
  lastKick = now;
  const { after } = await import("next/server");
  after(async () => {
    await import("./jobs");
    await processJobs({ max: 6, budgetMs: 8_000 }).catch((e) => log("warn", "queue kick failed", { error: String(e) }));
  });
}
