import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore, apiUser } from "@/lib/auth";
import { createStoreSchema, storeSettingsSchema } from "@/lib/validators";
import { RESERVED_SLUGS } from "@/lib/utils";
import { PLANS } from "@/lib/plans";

const DEFAULT_POLICIES = {
  returnPolicy:
    "We accept returns for damaged or wrong items reported within 48 hours of delivery with an unboxing video. Message us on WhatsApp with your order number to start a return.",
  shippingPolicy:
    "Orders are packed within 1–2 working days and delivered in 3–7 working days across India. You'll get tracking details once your order ships.",
  privacyPolicy:
    "We only use your name, phone and address to deliver your order and send order updates. We never sell your details.",
  termsPolicy:
    "Prices include applicable taxes. Product colours may vary slightly from photos. Orders are confirmed once payment is verified or COD is accepted.",
};

/** Create the merchant's store (onboarding). */
export const POST = route(async (req) => {
  const user = await apiUser();
  const input = await parseBody(req, createStoreSchema);
  if (RESERVED_SLUGS.has(input.slug)) throw new ApiError(400, "That link is reserved. Try another.");
  const existing = await db.store.findFirst({ where: { ownerId: user.id } });
  if (existing) throw new ApiError(400, "You already have a store.");
  if (await db.store.findUnique({ where: { slug: input.slug } })) throw new ApiError(409, "That store link is taken. Try another.");
  const store = await db.store.create({
    data: {
      ownerId: user.id,
      name: input.name,
      slug: input.slug,
      niche: input.niche,
      whatsapp: input.whatsapp ?? user.phone,
      email: user.email,
      ...DEFAULT_POLICIES,
      notifications: {
        create: {
          kind: "system",
          title: "Welcome to StoreHub 👋",
          body: "Add a product, set your UPI ID, then share your link on Instagram and WhatsApp.",
          link: "/dashboard/products/new",
        },
      },
    },
  });
  if (input.whatsapp && !user.phone) await db.user.update({ where: { id: user.id }, data: { phone: input.whatsapp } });
  return ok({ store: { id: store.id, slug: store.slug } });
});

/** Update storefront / profile settings. */
export const PATCH = route(async (req) => {
  const { store } = await apiStore();
  const input = await parseBody(req, storeSettingsSchema);
  const plan = PLANS[store.plan];
  if (!plan.themeCustomization && (input.fontStyle && input.fontStyle !== store.fontStyle || input.accentColor && input.accentColor.toLowerCase() !== store.accentColor.toLowerCase())) {
    throw new ApiError(402, "Fonts and accent colours are part of the Growth plan. Your brand colour and logo can be changed on any plan.");
  }
  const updated = await db.store.update({ where: { id: store.id }, data: input });
  return ok({ ok: true, store: { id: updated.id } });
});
