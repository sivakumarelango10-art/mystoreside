import "server-only";
import { db } from "./db";
import { sha256 } from "./crypto";

export const INVITE_DAYS = 7;

/** A pending, unexpired invite for this token, with its store. */
export async function findInvite(token: string) {
  if (!/^[\w-]{20,80}$/.test(token)) return null;
  const m = await db.storeMember.findUnique({ where: { inviteTokenHash: sha256(token) }, include: { store: { select: { id: true, name: true, status: true } } } });
  if (!m || m.status !== "INVITED" || Date.now() - m.invitedAt.getTime() > INVITE_DAYS * 86_400_000) return null;
  return m;
}
