import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { whatsappLink } from "@/lib/utils";
import { env } from "@/lib/env";
import { formatINR } from "@/lib/money";

type Ctx = { params: Promise<{ id: string }> };

/** Marks a cart as nudged and returns a prefilled WhatsApp link for the merchant to send. */
export const POST = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  if (!PLANS[store.plan].cartNudges) throw new ApiError(402, "WhatsApp cart nudges are part of the Growth plan.");
  const { id } = await params;
  const cart = await db.cart.findFirst({ where: { id, storeId: store.id } });
  if (!cart?.phone) throw new ApiError(404, "This cart has no phone number.");
  await db.cart.update({ where: { id }, data: { nudgedAt: new Date() } });
  const link = `${env.appUrl}/s/${store.slug}/cart?restore=${cart.token}`;
  const text = `Hi ${cart.customerName ?? "there"}! You left items worth ${formatINR(cart.subtotal)} in your cart at ${store.name}. They're still saved for you here: ${link}`;
  return ok({ url: whatsappLink(cart.phone, text) });
});
