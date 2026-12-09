import "server-only";
import type { Store } from "@prisma/client";
import { db } from "../db";
import { ApiError } from "../api";
import { withBreaker } from "../breaker";
import { log } from "../log";
import { PLANS, monthKey } from "../plans";
import { costMicroUsd } from "./pricing";
import { ProviderError, providerChain, type AiRequest } from "./providers";

/** Credits left this month for a store, without spending any. */
export function creditsLeft(store: Pick<Store, "plan" | "aiPeriod" | "aiCreditsUsed">) {
  const used = store.aiPeriod === monthKey() ? store.aiCreditsUsed : 0;
  return Math.max(0, PLANS[store.plan].aiCredits - used);
}

/** Takes one credit if the store has one left. Atomic, so parallel requests can't overspend. */
async function reserveCredit(store: Pick<Store, "id" | "plan">) {
  const period = monthKey();
  const limit = PLANS[store.plan].aiCredits;
  const n = await db.$executeRaw`
    UPDATE "Store"
    SET "aiCreditsUsed" = CASE WHEN "aiPeriod" = ${period} THEN "aiCreditsUsed" + 1 ELSE 1 END, "aiPeriod" = ${period}
    WHERE id = ${store.id} AND ("aiPeriod" IS DISTINCT FROM ${period} OR "aiCreditsUsed" < ${limit})`;
  if (!n) throw new ApiError(402, `You've used all ${limit} AI credits this month. They renew on the 1st, or upgrade for more.`);
}

async function refundCredit(storeId: string) {
  await db.$executeRaw`UPDATE "Store" SET "aiCreditsUsed" = GREATEST("aiCreditsUsed" - 1, 0) WHERE id = ${storeId} AND "aiPeriod" = ${monthKey()}`;
}

/**
 * Runs one AI writing task for a store: spends a credit, tries each provider in turn (each behind its
 * own circuit breaker), logs every attempt with tokens and estimated cost, and gives the credit back
 * if nothing worked.
 */
export async function runAi(store: Pick<Store, "id" | "plan">, task: string, req: AiRequest) {
  const chain = providerChain();
  if (!chain.length) throw new ApiError(503, "AI writing isn't set up on this server.");
  await reserveCredit(store);
  let userMessage: string | undefined;
  for (const p of chain) {
    const started = Date.now();
    try {
      const out = await withBreaker(p.id, "AI writing", () => p.generate(req), {
        threshold: 4,
        coolDownMs: 60_000,
        isFailure: (e) => (e instanceof ProviderError ? e.fallThrough : true),
      });
      await db.aiUsage.create({
        data: {
          storeId: store.id, task, provider: p.id, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens,
          costMicroUsd: costMicroUsd(out.model, out.inputTokens, out.outputTokens), ok: true, ms: Date.now() - started,
        },
      });
      return { text: out.text, model: out.model };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await db.aiUsage.create({ data: { storeId: store.id, task, provider: p.id, model: p.model, ok: false, error: msg.slice(0, 300), ms: Date.now() - started } }).catch(() => null);
      log("warn", "ai provider failed", { provider: p.id, task, error: msg });
      if (e instanceof ProviderError && !e.fallThrough) {
        userMessage = e.userMessage;
        break;
      }
      // Anything else (including the breaker being open) moves on to the next provider.
    }
  }
  await refundCredit(store.id);
  throw new ApiError(userMessage ? 422 : 502, userMessage ?? "AI writing is unavailable right now. Your credit wasn't used. Try again in a minute.");
}
