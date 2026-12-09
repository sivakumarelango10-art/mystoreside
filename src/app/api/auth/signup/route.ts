import { db } from "@/lib/db";
import { ApiError, clientIp, ok, parseBody, route } from "@/lib/api";
import { signupSchema } from "@/lib/validators";
import { createSession, hashPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { currentLegalVersions } from "@/lib/legal";

export const POST = route(async (req) => {
  await rateLimit(`signup:${clientIp(req)}`, 10, 60 * 60_000);
  const input = await parseBody(req, signupSchema);
  const exists = await db.user.findUnique({ where: { email: input.email } });
  if (exists) throw new ApiError(409, "An account with this email already exists. Try logging in.");
  const user = await db.user.create({
    // Record exactly which versions were agreed to, so a later change can ask for re-acceptance.
    data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password), ...(await currentLegalVersions()), termsAcceptedAt: new Date() },
  });
  await createSession(user.id);
  return ok({ ok: true, next: "/onboarding" });
});
