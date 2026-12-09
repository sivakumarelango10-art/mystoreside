import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sanitizePermissions } from "@/lib/permissions";

type Ctx = { params: Promise<{ id: string }> };

async function ownerAndMember(id: string) {
  const ctx = await apiStore();
  if (!ctx.access.owner) throw new ApiError(403, "Only the store owner can manage staff.");
  const member = await db.storeMember.findFirst({ where: { id, storeId: ctx.store.id } });
  if (!member) throw new ApiError(404, "Staff member not found");
  return { ...ctx, member };
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { user, store, member } = await ownerAndMember(id);
  const { permissions } = await parseBody(req, z.object({ permissions: z.array(z.string()).max(20) }));
  const clean = sanitizePermissions(permissions);
  if (!clean.length) throw new ApiError(400, "Pick at least one area, or remove this person instead.");
  await db.storeMember.update({ where: { id: member.id }, data: { permissions: clean } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "staff.update", target: member.email, meta: { from: member.permissions, to: clean } });
  return ok({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { user, store, member } = await ownerAndMember(id);
  await db.storeMember.delete({ where: { id: member.id } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "staff.remove", target: member.email });
  return ok({ removed: true });
});
