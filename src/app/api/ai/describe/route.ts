import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { PLANS, monthKey } from "@/lib/plans";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).optional(),
  keywords: z.string().trim().max(300).optional(),
  tone: z.enum(["warm", "premium", "playful"]).default("warm"),
});

const SYSTEM = `You write product descriptions for small Indian online sellers who share their store link on Instagram and WhatsApp.
Write 60-110 words of plain text: one short opening line that sells the feeling, then 3-4 short lines covering material, size or use, and care where it makes sense.
Use simple, friendly Indian English. No emojis, no hashtags, no headings, no markdown, no made-up facts such as certifications, exact measurements or brand claims the seller did not give.
Return only the description.`;

export const POST = route(async (req) => {
  const { store } = await apiStore();
  if (!env.anthropicKey) throw new ApiError(503, "AI writing isn't set up on this server.");
  await rateLimit(`ai:${store.id}`, 20, 60 * 60_000);
  const input = await parseBody(req, schema);

  const period = monthKey();
  const used = store.aiPeriod === period ? store.aiCreditsUsed : 0;
  const limit = PLANS[store.plan].aiCredits;
  if (used >= limit) throw new ApiError(402, `You've used all ${limit} AI descriptions this month. Upgrade for more.`);

  const client = new Anthropic({ apiKey: env.anthropicKey });
  let text = "";
  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Product: ${input.name}\nCategory: ${input.category || "not given"}\nSeller's notes: ${input.keywords || "none"}\nTone: ${input.tone}`,
        },
      ],
    });
    if (response.stop_reason === "refusal") throw new ApiError(422, "We couldn't write this one. Try different notes.");
    for (const block of response.content) if (block.type === "text") text += block.text;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new ApiError(429, "AI is busy right now. Try again in a minute.");
    if (e instanceof Anthropic.APIError) {
      console.error("[ai] api error", e.status, e.message);
      throw new ApiError(502, "AI writing failed. Try again.");
    }
    throw e;
  }
  text = text.trim();
  if (!text) throw new ApiError(502, "AI returned nothing. Try again.");

  await db.store.update({ where: { id: store.id }, data: { aiPeriod: period, aiCreditsUsed: used + 1 } });
  return ok({ description: text, remaining: limit - used - 1 });
});
