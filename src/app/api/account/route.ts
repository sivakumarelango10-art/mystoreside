import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiUser, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { optionalPhone, passwordSchema } from "@/lib/validators";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: optionalPhone.optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: passwordSchema.optional(),
});

export const PATCH = route(async (req) => {
  const user = await apiUser();
  const input = await parseBody(req, schema);
  const data: { name?: string; phone?: string | null; passwordHash?: string } = {};
  if (input.name) data.name = input.name;
  if (input.phone !== undefined) data.phone = input.phone;
  if (input.newPassword) {
    const full = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!input.currentPassword || !(await verifyPassword(input.currentPassword, full.passwordHash))) {
      throw new ApiError(400, "Your current password is incorrect.");
    }
    data.passwordHash = await hashPassword(input.newPassword);
  }
  await db.user.update({ where: { id: user.id }, data });
  return ok({ ok: true });
});

export const DELETE = route(async (req) => {
  const user = await apiUser();
  const { password, confirm } = await parseBody(req, z.object({ password: z.string().max(128), confirm: z.literal("DELETE") }));
  const full = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!confirm || !(await verifyPassword(password, full.passwordHash))) throw new ApiError(400, "Password is incorrect.");
  if (full.role === "ADMIN") throw new ApiError(400, "Platform admins can't delete themselves here.");
  await destroySession();
  await db.user.delete({ where: { id: user.id } }); // cascades to stores, products, orders
  return ok({ ok: true });
});
