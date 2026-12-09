import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route, clientIp } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { cartLineSchema } from "@/lib/validators";
import { quoteCart } from "@/lib/checkout";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ slug: string }> };

const schema = z.object({
  token: z.string().min(12).max(64),
  items: z.array(cartLineSchema).max(50),
  customerName: z.string().trim().max(80).optional().nullable(),
  phone: z.string().trim().max(15).optional().nullable(),
  email: z.string().trim().max(120).optional().nullable(),
});

/** Saves the shopper's cart so abandoned carts show up for the merchant. */
export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  await rateLimit(`cart:${clientIp(req)}`, 120, 60 * 60_000);
  const input = await parseBody(req, schema);
  const phone = input.phone?.replace(/\D/g, "").slice(-10) || null;
  const existing = await db.cart.findUnique({ where: { token: input.token } });
  if (existing && existing.storeId !== store.id) return ok({ ok: true });
  if (input.items.length === 0) {
    if (existing && !existing.recoveredOrderId) await db.cart.delete({ where: { token: input.token } });
    return ok({ ok: true });
  }
  const { lines, subtotal } = await quoteCart(store, input.items);
  const items = lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity, name: l.name, variantName: l.variantName }));
  const data = {
    items,
    subtotal,
    ...(input.customerName ? { customerName: input.customerName } : {}),
    ...(phone && phone.length === 10 ? { phone } : {}),
    ...(input.email ? { email: input.email } : {}),
  };
  if (existing) {
    if (!existing.recoveredOrderId) await db.cart.update({ where: { token: input.token }, data });
  } else {
    await db.cart.create({ data: { ...data, token: input.token, storeId: store.id } });
  }
  return ok({ ok: true });
});

/** Restores a saved cart (used by WhatsApp recovery links). */
export const GET = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const cart = await db.cart.findUnique({ where: { token } });
  if (!cart || cart.storeId !== store.id || cart.recoveredOrderId) return ok({ items: [] });
  const items = (cart.items as { productId: string; variantId: string | null; quantity: number }[]).map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
    quantity: i.quantity,
  }));
  return ok({ items });
});
