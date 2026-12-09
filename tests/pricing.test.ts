import { test } from "node:test";
import assert from "node:assert/strict";
import { couponDiscount, couponProblem, shippingFee, type CouponLike } from "../src/lib/pricing";

const coupon = (over: Partial<CouponLike> = {}): CouponLike => ({
  code: "SAVE",
  type: "PERCENT",
  value: 10,
  minOrder: 0,
  maxDiscount: null,
  usageLimit: null,
  usedCount: 0,
  startsAt: null,
  expiresAt: null,
  active: true,
  ...over,
});

test("percent coupon rounds down to whole rupees and respects max discount", () => {
  assert.equal(couponDiscount(coupon({ value: 15 }), 99_999), 14_900);
  assert.equal(couponDiscount(coupon({ value: 50, maxDiscount: 20_000 }), 100_000), 20_000);
});

test("flat coupon never exceeds the subtotal", () => {
  assert.equal(couponDiscount(coupon({ type: "FLAT", value: 50_000 }), 30_000), 30_000);
  assert.equal(couponDiscount(coupon({ type: "FLAT", value: 10_000 }), 30_000), 10_000);
});

test("coupon eligibility rules", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  assert.equal(couponProblem(coupon(), 1_000, now), null);
  assert.match(couponProblem(coupon({ active: false }), 1_000, now)!, /not active/);
  assert.match(couponProblem(coupon({ startsAt: new Date("2026-07-01") }), 1_000, now)!, /not live/);
  assert.match(couponProblem(coupon({ expiresAt: new Date("2026-05-01") }), 1_000, now)!, /expired/);
  assert.match(couponProblem(coupon({ usageLimit: 5, usedCount: 5 }), 1_000, now)!, /fully used/);
  assert.match(couponProblem(coupon({ minOrder: 50_000 }), 20_050, now)!, /₹300 more/);
});

const flat = { shippingMode: "FLAT" as const, flatShippingFee: 7_900, freeShippingAbove: 99_900 };

test("flat shipping with free-above threshold", () => {
  assert.equal(shippingFee(flat, 50_000, 300, []), 7_900);
  assert.equal(shippingFee(flat, 99_900, 300, []), 0);
  assert.equal(shippingFee(flat, 0, 0, []), 0);
  assert.equal(shippingFee({ ...flat, freeShippingAbove: null }, 500_000, 300, []), 7_900);
  assert.equal(shippingFee({ ...flat, shippingMode: "FREE" }, 10_000, 300, []), 0);
});

test("weight slabs pick the first slab that fits, then charge per block beyond the last", () => {
  const cfg = { shippingMode: "WEIGHT" as const, flatShippingFee: 5_000, freeShippingAbove: null };
  const slabs = [
    { upToGrams: 1_000, fee: 9_000 },
    { upToGrams: 500, fee: 6_000 },
  ];
  assert.equal(shippingFee(cfg, 10_000, 200, slabs), 6_000);
  assert.equal(shippingFee(cfg, 10_000, 500, slabs), 6_000);
  assert.equal(shippingFee(cfg, 10_000, 800, slabs), 9_000);
  assert.equal(shippingFee(cfg, 10_000, 2_500, slabs), 27_000);
  assert.equal(shippingFee(cfg, 10_000, 800, []), 5_000);
});
