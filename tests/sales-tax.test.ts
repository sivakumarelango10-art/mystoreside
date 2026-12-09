import { test } from "node:test";
import assert from "node:assert/strict";
import { allocateDiscount, bestSale, computeTax, formatRate, salePrice, type SaleLike } from "../src/lib/pricing";

const now = new Date("2026-12-10T10:00:00Z");
const sale = (o: Partial<SaleLike>): SaleLike => ({
  id: "s", name: "Sale", type: "PERCENT", value: 20, scope: "ALL", categoryIds: [], productIds: [],
  startsAt: new Date("2026-12-01"), endsAt: new Date("2026-12-31"), active: true, ...o,
});

test("percent sales round down to whole rupees and never go below ₹1", () => {
  assert.equal(salePrice(99_900, { type: "PERCENT", value: 15 }), 84_915 + 85); // ₹149.85 off rounds to ₹149
  assert.equal(salePrice(50_000, { type: "FLAT", value: 80_000 }), 100);
  assert.equal(salePrice(50, { type: "FLAT", value: 10 }), 50);
  assert.equal(salePrice(10_000, { type: "PERCENT", value: 99 }), 1_000); // capped at 90%
});

test("bestSale picks the lowest live price and respects scope and dates", () => {
  const p = { id: "p1", categoryId: "c1" };
  const sales = [
    sale({ id: "a", value: 10 }),
    sale({ id: "b", scope: "CATEGORIES", categoryIds: ["c1"], value: 30 }),
    sale({ id: "c", scope: "PRODUCTS", productIds: ["p2"], value: 50 }),
    sale({ id: "d", value: 60, startsAt: new Date("2026-12-20") }),
    sale({ id: "e", value: 70, active: false }),
  ];
  assert.equal(bestSale(100_000, p, sales, now)?.sale.id, "b");
  assert.equal(bestSale(100_000, p, sales, now)?.price, 70_000);
  assert.equal(bestSale(100_000, { id: "p9", categoryId: null }, sales, now)?.sale.id, "a");
  assert.equal(bestSale(100_000, p, [sale({ endsAt: now })], now), null);
});

test("discount allocation adds up exactly", () => {
  const cuts = allocateDiscount([33_333, 33_333, 33_334], 10_001);
  assert.equal(cuts.reduce((a, b) => a + b, 0), 10_001);
  assert.deepEqual(allocateDiscount([500, 500], 2_000), [500, 500]);
  assert.deepEqual(allocateDiscount([500, 500], 0), [0, 0]);
});

test("inclusive GST is carved out of the price", () => {
  const t = computeTax([{ lineTotal: 105_000, rate: 500 }], 0, { inclusive: true, sellerState: "Tamil Nadu", buyerState: "tamil nadu" });
  assert.equal(t.total, 5_000);
  assert.equal(t.cgst + t.sgst, 5_000);
  assert.equal(t.igst, 0);
});

test("exclusive GST is added, inter-state goes to IGST, discounts reduce the taxable value", () => {
  const t = computeTax([{ lineTotal: 100_000, rate: 1800 }, { lineTotal: 100_000, rate: 500 }], 20_000, { inclusive: false, sellerState: "Karnataka", buyerState: "Maharashtra" });
  assert.deepEqual(t.perLine, [16_200, 4_500]);
  assert.equal(t.igst, 20_700);
  assert.equal(t.cgst, 0);
});

test("zero-rated lines and unknown seller state", () => {
  const t = computeTax([{ lineTotal: 10_000, rate: 0 }, { lineTotal: 10_001, rate: 300 }], 0, { inclusive: true, sellerState: null, buyerState: "Delhi" });
  assert.equal(t.perLine[0], 0);
  assert.equal(t.igst, t.total);
  assert.equal(formatRate(25), "0.25%");
  assert.equal(formatRate(1800), "18%");
});
