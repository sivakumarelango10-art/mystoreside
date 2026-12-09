import { test } from "node:test";
import assert from "node:assert/strict";
import { formatUsd, studioRequest, toProviderInput } from "../src/lib/studio";

test("image requests map to Higgsfield Soul's input with defaults", () => {
  const r = studioRequest.parse({ model: "image", prompt: "brass diya on marble" });
  assert.deepEqual(toProviderInput(r), { prompt: "brass diya on marble", aspect_ratio: "1:1", resolution: "1080p", batch_size: 1, enhance_prompt: true });
});

test("video requests only allow Wan's supported lengths and sizes", () => {
  assert.equal(studioRequest.safeParse({ model: "video", prompt: "slow pan", duration: 7 }).success, false);
  assert.equal(studioRequest.safeParse({ model: "video", prompt: "slow pan", resolution: "480p" }).success, false);
  const r = studioRequest.parse({ model: "video", prompt: "slow pan", duration: 10 });
  assert.deepEqual(toProviderInput(r), { prompt: "slow pan", duration: 10, resolution: "720p" });
});

test("animating needs a source image and allows 480p", () => {
  assert.equal(studioRequest.safeParse({ model: "animate", prompt: "fabric sways" }).success, false);
  const r = studioRequest.parse({ model: "animate", prompt: "fabric sways", imageUrl: "https://x.blob.vercel-storage.com/a.jpg", resolution: "480p" });
  assert.equal(toProviderInput(r).image_url, "https://x.blob.vercel-storage.com/a.jpg");
});

test("prompts must say something, and not too much", () => {
  assert.equal(studioRequest.safeParse({ model: "image", prompt: "  " }).success, false);
  assert.equal(studioRequest.safeParse({ model: "image", prompt: "x".repeat(1501) }).success, false);
  assert.equal(studioRequest.safeParse({ model: "image", prompt: "ok then", count: 2 }).success, false);
});

test("costs are shown in dollars with sensible precision", () => {
  assert.equal(formatUsd(94_000), "$0.094");
  assert.equal(formatUsd(1_250_000), "$1.25");
  assert.equal(formatUsd(0), "$0");
});
