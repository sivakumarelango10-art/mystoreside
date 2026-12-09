import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, clientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/crypto";
import { createSession, hashPassword } from "@/lib/auth";
import { passwordSchema } from "@/lib/validators";

export const POST = route(async (req) => {
  await rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000);
  const { token, password } = await parseBody(req, z.object({ token: z.string().min(10).max(100), password: passwordSchema }));
  const rec = await db.passwordResetToken.findUnique({ where: { id: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new ApiError(400, "This reset link has expired. Ask for a new one.");
  await db.$transaction([
    db.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(password) } }),
    db.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: rec.userId } }),
  ]);
  await createSession(rec.userId);
  return ok({ ok: true });
});
