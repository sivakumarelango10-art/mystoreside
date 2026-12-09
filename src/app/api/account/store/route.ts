import { cookies } from "next/headers";
import { z } from "zod";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { STORE_COOKIE, apiUser, switchableStores } from "@/lib/auth";

/** Switches the store the dashboard works on. Only stores the user owns or is an active member of. */
export const POST = route(async (req) => {
  const user = await apiUser();
  const { storeId } = await parseBody(req, z.object({ storeId: z.string().min(1).max(40) }));
  if (!(await switchableStores(user.id)).some((s) => s.id === storeId)) throw new ApiError(403, "You don't have access to that store.");
  (await cookies()).set(STORE_COOKIE, storeId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return ok({ ok: true });
});
