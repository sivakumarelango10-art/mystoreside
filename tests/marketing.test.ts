import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesAudience, presetAudience } from "../src/lib/segments";
import { pointsFor, pointsValue, redeemProblem } from "../src/lib/loyalty-rules";

const now = new Date("2026-12-10T00:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

test("segment presets", () => {
  const regular = { orderCount: 3, totalSpent: 700_000, lastOrderAt: daysAgo(10), city: "Pune" };
  const lapsed = { orderCount: 1, totalSpent: 90_000, lastOrderAt: daysAgo(120), city: "Delhi" };
  assert.ok(matchesAudience(null, presetAudience("all"), now));
  assert.ok(!matchesAudience(null, presetAudience("buyers"), now));
  assert.ok(matchesAudience(null, presetAudience("never"), now));
  assert.ok(!matchesAudience(regular, presetAudience("never"), now));
  assert.ok(matchesAudience(regular, presetAudience("repeat"), now));
  assert.ok(!matchesAudience(lapsed, presetAudience("repeat"), now));
  assert.ok(matchesAudience(lapsed, presetAudience("lapsed"), now));
  assert.ok(!matchesAudience(regular, presetAudience("lapsed"), now));
  assert.ok(matchesAudience(regular, presetAudience("new"), now));
  assert.ok(matchesAudience(regular, presetAudience("big"), now));
  assert.ok(!matchesAudience(lapsed, presetAudience("big"), now));
});

test("a bare preset name still applies its filters", () => {
  const bare = { preset: "buyers", minOrders: null, minSpent: null, lastOrderWithinDays: null, lastOrderOlderThanDays: null, city: null } as const;
  assert.ok(!matchesAudience(null, bare, now));
});

test("custom city filter ignores case and spaces", () => {
  const a = { ...presetAudience("custom"), city: " pune " };
  assert.ok(matchesAudience({ orderCount: 1, totalSpent: 1, lastOrderAt: now, city: "Pune" }, a, now));
  assert.ok(!matchesAudience(null, a, now));
});

test("loyalty points and redemption", () => {
  assert.equal(pointsFor(249_900, 5), 120); // ₹2,499 → 24 whole hundreds × 5
  assert.equal(pointsFor(9_999, 5), 0);
  assert.equal(pointsValue(250, 10), 2_500); // 250 points × 10 paise = ₹25
  assert.equal(pointsValue(255, 10), 2_500); // rounds down to whole rupees
  assert.equal(redeemProblem(500, 100, 200), "You can redeem 200 points or more at a time.");
  assert.equal(redeemProblem(500, 600, 200), "You don't have that many points yet.");
  assert.equal(redeemProblem(500, 300, 200), null);
});
