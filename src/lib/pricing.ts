/** Pure pricing rules — no database access, unit-tested in tests/pricing.test.ts. */

export type CouponLike = {
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  active: boolean;
};

export type ShippingConfig = {
  shippingMode: "FREE" | "FLAT" | "WEIGHT";
  flatShippingFee: number;
  freeShippingAbove: number | null;
};

export type Slab = { upToGrams: number; fee: number };

export function couponProblem(c: CouponLike, subtotal: number, now = new Date()): string | null {
  if (!c.active) return "This coupon is not active.";
  if (c.startsAt && c.startsAt > now) return "This coupon is not live yet.";
  if (c.expiresAt && c.expiresAt < now) return "This coupon has expired.";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "This coupon has been fully used.";
  if (subtotal < c.minOrder) return `Add items worth ₹${Math.ceil((c.minOrder - subtotal) / 100)} more to use this coupon.`;
  return null;
}

export function couponDiscount(c: CouponLike, subtotal: number) {
  // percent discounts round down to whole rupees so buyers never pay odd paise over UPI
  let d = c.type === "PERCENT" ? Math.floor((subtotal * c.value) / 100 / 100) * 100 : c.value;
  if (c.type === "PERCENT" && c.maxDiscount != null) d = Math.min(d, c.maxDiscount);
  return Math.max(0, Math.min(d, subtotal));
}

export function shippingFee(cfg: ShippingConfig, merchandiseTotal: number, weightGrams: number, slabs: Slab[]) {
  if (merchandiseTotal <= 0) return 0;
  if (cfg.shippingMode === "FREE") return 0;
  if (cfg.freeShippingAbove != null && cfg.freeShippingAbove > 0 && merchandiseTotal >= cfg.freeShippingAbove) return 0;
  if (cfg.shippingMode === "FLAT") return cfg.flatShippingFee;
  const sorted = [...slabs].sort((a, b) => a.upToGrams - b.upToGrams);
  if (sorted.length === 0) return cfg.flatShippingFee;
  const slab = sorted.find((s) => weightGrams <= s.upToGrams);
  if (slab) return slab.fee;
  // heavier than the last slab: charge the last slab's fee for every started block of its size
  const last = sorted[sorted.length - 1];
  return Math.ceil(weightGrams / last.upToGrams) * last.fee;
}
