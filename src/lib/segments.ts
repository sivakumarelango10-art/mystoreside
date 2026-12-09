import { z } from "zod";

/**
 * Who a campaign goes to. Campaigns only ever reach newsletter subscribers who haven't unsubscribed;
 * these filters narrow that list using what each subscriber has bought (matched by email).
 */
export const audienceSchema = z.object({
  preset: z.enum(["all", "buyers", "repeat", "lapsed", "big", "new", "never", "custom"]).default("all"),
  minOrders: z.number().int().min(0).max(1000).nullable().default(null),
  minSpent: z.number().int().min(0).nullable().default(null),
  lastOrderWithinDays: z.number().int().min(1).max(3650).nullable().default(null),
  lastOrderOlderThanDays: z.number().int().min(1).max(3650).nullable().default(null),
  city: z.string().trim().max(60).nullable().default(null),
});
export type Audience = z.infer<typeof audienceSchema>;

export const PRESETS: { key: Audience["preset"]; label: string; hint: string; a: Partial<Audience> }[] = [
  { key: "all", label: "Everyone", hint: "All your subscribers", a: {} },
  { key: "buyers", label: "Buyers", hint: "Subscribers who have ordered", a: { minOrders: 1 } },
  { key: "repeat", label: "Repeat buyers", hint: "Ordered two or more times", a: { minOrders: 2 } },
  { key: "new", label: "Recent buyers", hint: "Ordered in the last 30 days", a: { minOrders: 1, lastOrderWithinDays: 30 } },
  { key: "lapsed", label: "Lapsed buyers", hint: "No order in 60 days", a: { minOrders: 1, lastOrderOlderThanDays: 60 } },
  { key: "big", label: "Top spenders", hint: "Spent ₹5,000 or more", a: { minSpent: 500_000 } },
  { key: "never", label: "Not bought yet", hint: "Subscribed but never ordered", a: { minOrders: 0 } },
];

export function presetAudience(key: Audience["preset"]): Audience {
  return audienceSchema.parse({ preset: key, ...(PRESETS.find((p) => p.key === key)?.a ?? {}) });
}

/** Named presets always mean what their label says; only "custom" takes its filters from the request. */
export function normalizeAudience(a: Audience): Audience {
  return a.preset === "custom" ? a : { ...presetAudience(a.preset), city: a.city };
}

export type BuyerStats = { orderCount: number; totalSpent: number; lastOrderAt: Date | null; city: string | null };

export function matchesAudience(buyer: BuyerStats | null, audience: Audience, now = new Date()) {
  const a = normalizeAudience(audience);
  const orders = buyer?.orderCount ?? 0;
  if (a.preset === "never") return orders === 0;
  if (a.minOrders != null && orders < a.minOrders) return false;
  if (a.minSpent != null && (buyer?.totalSpent ?? 0) < a.minSpent) return false;
  const last = buyer?.lastOrderAt?.getTime() ?? null;
  const day = 86_400_000;
  if (a.lastOrderWithinDays != null && (last == null || now.getTime() - last > a.lastOrderWithinDays * day)) return false;
  if (a.lastOrderOlderThanDays != null && (last == null || now.getTime() - last <= a.lastOrderOlderThanDays * day)) return false;
  if (a.city && (buyer?.city ?? "").trim().toLowerCase() !== a.city.trim().toLowerCase()) return false;
  return true;
}
