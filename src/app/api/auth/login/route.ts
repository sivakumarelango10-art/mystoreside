import { db } from "@/lib/db";
import { ApiError, clientIp, ok, parseBody, route } from "@/lib/api";
import { loginSchema } from "@/lib/validators";
import { createSession, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

// Equalises timing between unknown-email and wrong-password responses.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5V2f8Xv1h9eWj6bKQ4lD6QX7m1pY5e6";

export const POST = route(async (req) => {
  const ip = clientIp(req);
  await rateLimit(`login-ip:${ip}`, 30, 15 * 60_000);
  const input = await parseBody(req, loginSchema);
  await rateLimit(`login:${input.email}`, 8, 15 * 60_000);
  const user = await db.user.findUnique({ where: { email: input.email } });
  const valid = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, "Email or password is incorrect.");
  await createSession(user.id);
  const store =
    (await db.store.findFirst({ where: { ownerId: user.id }, select: { id: true } })) ??
    (await db.storeMember.findFirst({ where: { userId: user.id, status: "ACTIVE" }, select: { id: true } }));
  return ok({ ok: true, next: user.role === "ADMIN" ? "/admin" : store ? "/dashboard" : "/onboarding" });
});
