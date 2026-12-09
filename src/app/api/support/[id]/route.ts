import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiUser } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

/** Reply on a ticket — merchants on their own tickets, platform admins on any. */
export const POST = route<Ctx>(async (req, { params }) => {
  const user = await apiUser();
  const { id } = await params;
  const { body, close } = await parseBody(req, z.object({ body: z.string().trim().max(4000).default(""), close: z.boolean().optional() }));
  const ticket = await db.supportTicket.findUnique({ where: { id } });
  const isStaff = user.role === "ADMIN";
  if (!ticket || (!isStaff && ticket.userId !== user.id)) throw new ApiError(404, "Ticket not found.");
  if (!body && !close) throw new ApiError(400, "Write a message.");
  await db.supportTicket.update({
    where: { id },
    data: {
      status: close ? "CLOSED" : isStaff ? "ANSWERED" : "OPEN",
      ...(body ? { messages: { create: { body, fromStaff: isStaff } } } : {}),
    },
  });
  return ok({ ok: true });
});
