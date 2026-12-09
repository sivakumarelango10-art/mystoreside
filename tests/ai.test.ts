import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPrompt, parseResult, taskInput } from "../src/lib/ai/tasks";
import { costMicroUsd } from "../src/lib/ai/pricing";

test("cost estimates per model", () => {
  // 1,000 in + 500 out on Opus 5.5 at $4/$20 per MTok = $0.004 + $0.01
  assert.equal(costMicroUsd("claude-opus-5-5", 1000, 500), 14_000);
  assert.equal(costMicroUsd("claude-haiku-5-5", 1000, 500), 350);
  // Dated snapshot ids price like their family; unknown models price like the dearest listed.
  assert.equal(costMicroUsd("claude-haiku-5-5-20261001", 1000, 500), 350);
  assert.equal(costMicroUsd("mystery-model", 1000, 500), 14_000);
});

test("parses SEO answers and keeps them short", () => {
  const out = parseResult("product_seo", "TITLE: Handloom cotton saree in rust | Threads & Co.\nDESCRIPTION: Soft, breathable handloom cotton saree in a warm rust tone. Easy to drape for work days and family functions alike, shipped from Chennai.");
  assert.equal(out.title, "Handloom cotton saree in rust | Threads & Co.");
  assert.ok(out.description!.length <= 170);
  const long = parseResult("store_seo", `TITLE: ${"Very long title words ".repeat(8)}\nDESCRIPTION: ok`);
  assert.ok(long.title!.length <= 70 && !long.title!.endsWith(" "));
  assert.throws(() => parseResult("product_seo", "Here is a great title for you"));
});

test("parses campaign drafts", () => {
  const out = parseResult("campaign", "SUBJECT: Our festive edit is here\nBODY:\nHi there!\n\nTwelve new pieces just landed.\n\nTake a look this week.");
  assert.equal(out.subject, "Our festive edit is here");
  assert.equal(out.body, "Hi there!\n\nTwelve new pieces just landed.\n\nTake a look this week.");
});

test("inputs are validated per task and land in the prompt", () => {
  assert.equal(taskInput.safeParse({ task: "campaign", storeName: "X", brief: "hi" }).success, false);
  const input = taskInput.parse({ task: "describe", name: "Brass diya set", keywords: "set of 4, hand-polished" });
  const { prompt, system } = buildPrompt(input);
  assert.match(prompt, /Brass diya set/);
  assert.match(system, /Never invent facts/);
});
