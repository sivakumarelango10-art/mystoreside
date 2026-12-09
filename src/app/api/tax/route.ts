import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { GSTIN_RE, INDIAN_STATES } from "@/lib/gst";

const schema = z.object({
  gstEnabled: z.boolean(),
  pricesIncludeTax: z.boolean(),
  defaultTaxRate: z.number().int().min(0).max(4000),
  gstin: z.string().trim().toUpperCase().max(15).nullable(),
  shipFromState: z.string().trim().max(60).nullable(),
});

export const PUT = route(async (req) => {
  const { store, user } = await apiStore();
  const input = await parseBody(req, schema);
  if (input.gstin && !GSTIN_RE.test(input.gstin)) throw new ApiError(400, "That GSTIN doesn't look right. It's 15 characters, like 22AAAAA0000A1Z5.");
  if (input.shipFromState && !(INDIAN_STATES as readonly string[]).includes(input.shipFromState)) throw new ApiError(400, "Pick your state from the list.");
  if (input.gstEnabled && !input.shipFromState) throw new ApiError(400, "Pick your state, so we can tell same-state orders (CGST + SGST) from others (IGST).");
  await db.store.update({ where: { id: store.id }, data: { ...input, gstin: input.gstin || null } });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "settings.tax", meta: { gstEnabled: input.gstEnabled, inclusive: input.pricesIncludeTax, defaultTaxRate: input.defaultTaxRate } });
  return ok({ ok: true });
});
