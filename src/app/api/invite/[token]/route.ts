import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ApiError, clientIp, ok, route } from "@/lib/api";
import { STORE_COOKIE, apiUser } from "@/lib/auth";
import { findInvite } from "@/lib/invites";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ token: string }> };

/** Accepts an invite. The signed-in account's email must match the invited address. */
export const POST = route<Ctx>(async (req, { params }) => {
  const { token } = await params;
  await rateLimit(`invite-accept:${clientIp(req)}`, 20, 15 * 60_000);
  const user = await apiUser();
  const invite = await findInvite(token);
  if (!invite) throw new ApiError(404, "This invite has expired or was already used. Ask the store owner to send a new one.");
  if (invite.email !== user.email.toLowerCase()) throw new ApiError(403, `This invite is for ${invite.email}. Log in with that email to accept it.`);
  await db.storeMember.update({ where: { id: invite.id }, data: { status: "ACTIVE", userId: user.id, inviteTokenHash: null, acceptedAt: new Date() } });
  (await cookies()).set(STORE_COOKIE, invite.storeId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  await audit({ storeId: invite.storeId, actorId: user.id, actorEmail: user.email, action: "staff.accept", target: user.email });
  return ok({ next: "/dashboard" });
});
