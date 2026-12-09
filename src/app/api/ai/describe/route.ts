import { z } from "zod";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { creditsLeft, runAi } from "@/lib/ai/run";
import { buildPrompt, parseResult } from "@/lib/ai/tasks";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).optional(),
  keywords: z.string().trim().max(300).optional(),
  tone: z.enum(["warm", "premium", "playful"]).default("warm"),
});

/** Kept for older clients; same as POST /api/ai/write with task "describe". */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`ai:${store.id}`, 30, 60 * 60_000);
  const input = await parseBody(req, schema);
  const { text } = await runAi(store, "describe", buildPrompt({ task: "describe", ...input }));
  const { description } = parseResult("describe", text);
  if (!description) throw new ApiError(502, "AI returned nothing. Try again.");
  const fresh = await db.store.findUnique({ where: { id: store.id }, select: { plan: true, aiPeriod: true, aiCreditsUsed: true } });
  return ok({ description, remaining: fresh ? creditsLeft(fresh) : 0 });
});
