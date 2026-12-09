import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { randomToken, sha256 } from "@/lib/crypto";
import { sendMail } from "@/lib/mail";
import { env } from "@/lib/env";

export const POST = route(async (req) => {
  await rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000);
  const { email } = await parseBody(req, z.object({ email: z.string().trim().toLowerCase().email() }));
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const token = randomToken(32);
    await db.passwordResetToken.create({
      data: { id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 60 * 60_000) },
    });
    await sendMail(
      user.email,
      "Reset your Storehub password",
      `Hi ${user.name},\n\nUse this link to set a new password. It works for one hour.\n\n${env.appUrl}/reset-password?token=${token}\n\nIf you didn't ask for this, ignore this email.`,
    );
  }
  // Same answer either way so emails can't be enumerated.
  return ok({ ok: true });
});
