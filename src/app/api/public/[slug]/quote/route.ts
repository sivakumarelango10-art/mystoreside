import { z } from "zod";
import { ok, parseBody, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { quoteCart } from "@/lib/checkout";
import { cartLineSchema } from "@/lib/validators";

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const store = await apiPublicStore(slug);
  const { items, couponCode } = await parseBody(
    req,
    z.object({ items: z.array(cartLineSchema).max(50), couponCode: z.string().max(20).nullable().optional() }),
  );
  const quote = await quoteCart(store, items, couponCode);
  return ok({ quote });
});
