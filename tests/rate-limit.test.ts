import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLimit } from "../src/lib/rate-limit-core";

// No Upstash env in tests, so this exercises the in-memory sliding window.
test("allows up to the limit, then refuses with a retry time", async () => {
  const t0 = 1_000_000_000_000;
  for (let i = 0; i < 3; i++) assert.equal((await checkLimit("t:a", 3, 60_000, t0 + i)).ok, true);
  const over = await checkLimit("t:a", 3, 60_000, t0 + 10);
  assert.equal(over.ok, false);
  assert.equal(over.remaining, 0);
  assert.ok(over.retryAfter > 0 && over.retryAfter <= 60);
});

test("keys are independent", async () => {
  const t0 = 1_000_000_100_000;
  assert.equal((await checkLimit("t:b", 1, 60_000, t0)).ok, true);
  assert.equal((await checkLimit("t:c", 1, 60_000, t0)).ok, true);
  assert.equal((await checkLimit("t:b", 1, 60_000, t0 + 1)).ok, false);
});

test("the window slides: old hits stop counting", async () => {
  const t0 = 1_000_000_200_000;
  assert.equal((await checkLimit("t:d", 2, 60_000, t0)).ok, true);
  assert.equal((await checkLimit("t:d", 2, 60_000, t0 + 1)).ok, true);
  assert.equal((await checkLimit("t:d", 2, 60_000, t0 + 2)).ok, false);
  assert.equal((await checkLimit("t:d", 2, 60_000, t0 + 125_000)).ok, true);
});
