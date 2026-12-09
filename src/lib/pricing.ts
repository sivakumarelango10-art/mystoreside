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

/* ───────── Flash sales ───────── */

export type SaleLike = {
  id: string;
  name: string;
  type: "PERCENT" | "FLAT";
  value: number;
  scope: "ALL" | "CATEGORIES" | "PRODUCTS";
  categoryIds: string[];
  productIds: string[];
  startsAt: Date;
  endsAt: Date;
  active: boolean;
};

export function saleLive(s: Pick<SaleLike, "active" | "startsAt" | "endsAt">, now = new Date()) {
  return s.active && s.startsAt <= now && s.endsAt > now;
}

export function saleCovers(s: SaleLike, product: { id: string; categoryId: string | null }) {
  if (s.scope === "ALL") return true;
  if (s.scope === "PRODUCTS") return s.productIds.includes(product.id);
  return product.categoryId != null && s.categoryIds.includes(product.categoryId);
}

/** Price after a sale. Percent cuts round down to whole rupees; nothing drops below ₹1. */
export function salePrice(price: number, s: Pick<SaleLike, "type" | "value">) {
  const off = s.type === "PERCENT" ? Math.floor((price * Math.min(90, s.value)) / 100 / 100) * 100 : s.value;
  return Math.max(Math.min(price, 100), price - Math.max(0, off));
}

/** The live sale that gives this product the lowest price, if any. */
export function bestSale(price: number, product: { id: string; categoryId: string | null }, sales: SaleLike[], now = new Date()) {
  let best: { price: number; sale: SaleLike } | null = null;
  for (const s of sales) {
    if (!saleLive(s, now) || !saleCovers(s, product)) continue;
    const p = salePrice(price, s);
    if (p < price && (!best || p < best.price)) best = { price: p, sale: s };
  }
  return best;
}

/* ───────── GST ───────── */

export type TaxLine = { lineTotal: number; rate: number /* basis points */ };

/** Spreads an order-level discount across lines in proportion to their value, to the paisa. */
export function allocateDiscount(totals: number[], discount: number) {
  const sum = totals.reduce((a, b) => a + b, 0);
  if (sum <= 0 || discount <= 0) return totals.map(() => 0);
  const raw = totals.map((t) => (t * Math.min(discount, sum)) / sum);
  const out = raw.map(Math.floor);
  let left = Math.min(discount, sum) - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac).forEach(({ i }) => {
    if (left > 0) { out[i]++; left--; }
  });
  return out;
}

const normState = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");

/**
 * GST on the goods (not shipping). With inclusive prices the tax is the part of each line already in
 * the price; otherwise it's added on top. Same-state orders split into CGST and SGST, others are IGST.
 */
export function computeTax(lines: TaxLine[], discount: number, opts: { inclusive: boolean; sellerState: string | null; buyerState: string | null }) {
  const cuts = allocateDiscount(lines.map((l) => l.lineTotal), discount);
  const perLine = lines.map((l, i) => {
    const net = l.lineTotal - cuts[i];
    if (l.rate <= 0 || net <= 0) return 0;
    return Math.round(opts.inclusive ? (net * l.rate) / (10_000 + l.rate) : (net * l.rate) / 10_000);
  });
  const total = perLine.reduce((a, b) => a + b, 0);
  const intra = Boolean(opts.sellerState) && normState(opts.sellerState) === normState(opts.buyerState);
  const cgst = intra ? Math.floor(total / 2) : 0;
  return { perLine, total, cgst, sgst: intra ? total - cgst : 0, igst: intra ? 0 : total };
}

/** 500 -> "5%", 25 -> "0.25%". */
export const formatRate = (bp: number) => `${(bp / 100).toFixed(2).replace(/\.?0+$/, "")}%`;
