import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { MEDIA_LIMITS } from "@/lib/media-limits";
import { STUDIO_MODELS, estimate, platformMonthlyCapUsd, studioCreds, submit } from "@/lib/higgsfield";
import { formatUsd, studioRequest, toProviderInput } from "@/lib/studio";
import { monthSpendMicros, resolveSourceImage } from "@/lib/studio-server";
import { enqueue, kickQueue } from "@/lib/queue";

const view = (j: { id: string; kind: string; model: string; prompt: string; status: string; costMicros: number | null; resultUrl: string | null; error: string | null; createdAt: Date; params: unknown }) => ({
  id: j.id,
  kind: j.kind,
  model: j.model,
  prompt: j.prompt,
  status: j.status,
  costMicros: j.costMicros,
  resultUrl: j.resultUrl,
  outputs: ((j.params as { outputs?: string[] } | null)?.outputs ?? (j.resultUrl ? [j.resultUrl] : [])) as string[],
  error: j.error,
  createdAt: j.createdAt,
});
export type JobView = ReturnType<typeof view>;

export const GET = route(async () => {
  const { store } = await apiStore();
  await kickQueue();
  const [jobs, spent] = await Promise.all([
    db.generationJob.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 40 }),
    monthSpendMicros(store.id),
  ]);
  return ok({ jobs: jobs.map(view), monthSpendMicros: spent });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`hf-job:${store.id}`, 30, 60 * 60_000);
  const creds = studioCreds(store);
  if (!creds) throw new ApiError(409, "Connect Higgsfield first.");
  const request = await resolveSourceImage(store, await parseBody(req, studioRequest));

  const [active, media] = await Promise.all([
    db.generationJob.count({ where: { storeId: store.id, status: { in: ["queued", "in_progress"] } } }),
    db.mediaAsset.count({ where: { storeId: store.id } }),
  ]);
  if (active >= 4) throw new ApiError(429, "Four jobs are already running. Wait for one to finish.");
  if (media >= MEDIA_LIMITS[store.plan]) throw new ApiError(403, "Your media library is full. Delete some files first, so there's room to save the result.");

  const input = toProviderInput(request);
  const cost = await estimate(creds, request.model, input).catch(() => null);
  if (creds.source === "platform") {
    // Platform keys are shared, so each store has a monthly allowance.
    const cap = platformMonthlyCapUsd() * 1_000_000;
    const spent = await monthSpendMicros(store.id);
    if (cost === null || spent + cost > cap) {
      throw new ApiError(402, `This would pass your ${formatUsd(cap)} monthly AI allowance. Connect your own Higgsfield keys to keep going.`);
    }
  }

  const job = await db.generationJob.create({
    data: {
      storeId: store.id,
      kind: STUDIO_MODELS[request.model].kind,
      model: request.model,
      prompt: request.prompt,
      params: { ...request, source: creds.source },
      costMicros: cost,
    },
  });
  try {
    // The job id doubles as the idempotency key, so a retried request can't be charged twice.
    const r = await submit(creds, request.model, input, job.id);
    const saved = await db.generationJob.update({ where: { id: job.id }, data: { requestId: r.requestId, status: r.status } });
    // Follow-up in the background, so the result is saved even if the merchant leaves the page.
    await enqueue("studio.poll", { generationId: job.id }, { storeId: store.id, idempotencyKey: `studio.poll:${job.id}`, runAt: new Date(Date.now() + 20_000), maxAttempts: 8 });
    return ok({ job: view(saved) });
  } catch (e) {
    await db.generationJob.update({ where: { id: job.id }, data: { status: "failed", error: e instanceof Error ? e.message : "Couldn't start" } });
    throw e;
  }
});

