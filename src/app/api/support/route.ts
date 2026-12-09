import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiUser, getCurrentStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const POST = route(async (req) => {
  const user = await apiUser();
  await rateLimit(`ticket:${user.id}`, 10, 60 * 60_000);
  const store = await getCurrentStore();
  const input = await parseBody(req, z.object({ subject: z.string().trim().min(3).max(120), body: z.string().trim().min(5).max(4000) }));
  const ticket = await db.supportTicket.create({
    data: { userId: user.id, storeId: store?.id, subject: input.subject, messages: { create: { body: input.body } } },
  });
  return ok({ ticket: { id: ticket.id } });
});
