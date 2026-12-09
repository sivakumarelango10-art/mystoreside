import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { creditsLeft, runAi } from "@/lib/ai/run";
import { buildPrompt, parseResult, taskInput } from "@/lib/ai/tasks";
import { db } from "@/lib/db";

/** Store SEO belongs to settings; campaigns to marketing; product copy to the catalogue. */
const NEEDS = { describe: "catalog", product_seo: "catalog", store_seo: "design", campaign: "marketing" } as const;

/** One AI writing task. Costs one credit; the credit comes back if writing fails. */
export const POST = route(async (req) => {
  const { store, access } = await apiStore();
  const input = await parseBody(req, taskInput);
  if (!access.owner && !access.permissions.includes(NEEDS[input.task])) throw new ApiError(403, "Your staff account doesn't have access to this.");
  await rateLimit(`ai:${store.id}`, 30, 60 * 60_000);
  const { text } = await runAi(store, input.task, buildPrompt(input));
  let fields: Record<string, string>;
  try {
    fields = parseResult(input.task, text);
  } catch {
    throw new ApiError(502, "The AI answer came back in an odd shape. Try again.");
  }
  const fresh = await db.store.findUnique({ where: { id: store.id }, select: { plan: true, aiPeriod: true, aiCreditsUsed: true } });
  return ok({ ...fields, remaining: fresh ? creditsLeft(fresh) : 0 });
});

/** Credits left, so the UI can say what a click will cost before it's made. */
export const GET = route(async () => {
  const { store } = await apiStore();
  return ok({ remaining: creditsLeft(store) });
});
