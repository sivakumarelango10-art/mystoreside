import "server-only";
import type { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { db } from "./db";
import { log } from "./log";

/** Records who did what. Never throws: an audit write failing must not undo the action itself. */
export async function audit(e: { storeId?: string | null; actorId?: string | null; actorEmail?: string | null; action: string; target?: string; meta?: Prisma.InputJsonValue }) {
  try {
    const h = await headers().catch(() => null);
    const ip = h?.get("x-forwarded-for")?.split(",")[0]?.trim() || h?.get("x-real-ip") || null;
    await db.auditLog.create({ data: { storeId: e.storeId ?? null, actorId: e.actorId ?? null, actorEmail: e.actorEmail ?? null, action: e.action, target: e.target, meta: e.meta, ip } });
  } catch (err) {
    log("error", "audit write failed", { action: e.action, err });
  }
}
