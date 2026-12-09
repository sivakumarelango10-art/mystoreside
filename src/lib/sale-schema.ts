import { z } from "zod";

/** Shared by the sales API and form. Prices in paise; percent 1-90. */
export const saleSchema = z
  .object({
    name: z.string().trim().min(2, "Give the sale a name").max(60),
    type: z.enum(["PERCENT", "FLAT"]),
    value: z.number().int().positive(),
    scope: z.enum(["ALL", "CATEGORIES", "PRODUCTS"]),
    categoryIds: z.array(z.string().max(40)).max(100).default([]),
    productIds: z.array(z.string().max(40)).max(500).default([]),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    active: z.boolean().default(true),
    showBanner: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (v.type === "PERCENT" && v.value > 90) ctx.addIssue({ code: "custom", path: ["value"], message: "Keep percent sales at 90% or less" });
    if (v.type === "FLAT" && v.value > 10_000_000) ctx.addIssue({ code: "custom", path: ["value"], message: "That's too large an amount" });
    if (v.endsAt <= v.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The sale must end after it starts" });
    if (v.endsAt.getTime() - v.startsAt.getTime() > 92 * 86_400_000) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Sales can run for up to 3 months" });
    if (v.scope === "CATEGORIES" && !v.categoryIds.length) ctx.addIssue({ code: "custom", path: ["categoryIds"], message: "Pick at least one category" });
    if (v.scope === "PRODUCTS" && !v.productIds.length) ctx.addIssue({ code: "custom", path: ["productIds"], message: "Pick at least one product" });
  });
export type SaleInput = z.infer<typeof saleSchema>;
