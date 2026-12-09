import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { randomToken, sha256 } from "@/lib/crypto";
import { env } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { PERMISSIONS, sanitizePermissions } from "@/lib/permissions";

const STAFF_LIMIT = { FREE: 1, GROWTH: 5, PRO: 25 } as const;

export const GET = route(async () => {
  const { store } = await apiStore();
  const members = await db.storeMember.findMany({ where: { storeId: store.id }, orderBy: { invitedAt: "asc" }, include: { user: { select: { name: true } } } });
  return ok({
    limit: STAFF_LIMIT[store.plan],
    members: members.map((m) => ({ id: m.id, email: m.email, name: m.user?.name ?? null, permissions: m.permissions, status: m.status, invitedAt: m.invitedAt, acceptedAt: m.acceptedAt })),
  });
});

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(160),
  permissions: z.array(z.string()).min(1, "Pick at least one area").max(20),
});

/** Invites someone by email. Inviting an address again re-sends the invite with a fresh link. */
export const POST = route(async (req) => {
  const { user, store, access } = await apiStore();
  if (!access.owner) throw new ApiError(403, "Only the store owner can manage staff.");
  await rateLimit(`invite:${store.id}`, 20, 60 * 60_000);
  const input = await parseBody(req, schema);
  const permissions = sanitizePermissions(input.permissions);
  if (!permissions.length) throw new ApiError(400, "Pick at least one area");
  if (input.email === user.email) throw new ApiError(400, "You already own this store.");
  const existing = await db.storeMember.findUnique({ where: { storeId_email: { storeId: store.id, email: input.email } } });
  if (existing?.status === "ACTIVE") throw new ApiError(409, "That person is already on your team. Change their access instead.");
  if (!existing && (await db.storeMember.count({ where: { storeId: store.id } })) >= STAFF_LIMIT[store.plan]) {
    throw new ApiError(402, `Your plan includes ${STAFF_LIMIT[store.plan]} staff account${STAFF_LIMIT[store.plan] === 1 ? "" : "s"}. Upgrade to add more.`);
  }
  const token = randomToken(24);
  const member = await db.storeMember.upsert({
    where: { storeId_email: { storeId: store.id, email: input.email } },
    create: { storeId: store.id, email: input.email, permissions, inviteTokenHash: sha256(token) },
    update: { permissions, inviteTokenHash: sha256(token), invitedAt: new Date() },
  });
  const areas = permissions.map((p) => PERMISSIONS[p].toLowerCase()).join("; ");
  await sendMail(
    input.email,
    `${user.name} invited you to help run ${store.name} on Storehub`,
    `${user.name} has invited you to join ${store.name} on Storehub as staff.\n\nYou'll be able to work on: ${areas}.\n\nAccept the invite (the link works for 7 days):\n${env.appUrl}/invite/${token}\n\nIf you weren't expecting this, you can ignore this email.`,
  );
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: existing ? "staff.reinvite" : "staff.invite", target: input.email, meta: { permissions } });
  return ok({ id: member.id });
});
