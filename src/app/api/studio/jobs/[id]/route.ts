import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { TERMINAL, cancel, status as hfStatus, studioCreds, type HfStatus } from "@/lib/higgsfield";
import { saveRemote } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

// Downloading a finished video into storage can take a while.
export const maxDuration = 60;

const NAMES = { IMAGE: "AI image", VIDEO: "AI video" } as const;

/**
 * Polled by AI Studio while a job runs. When Higgsfield finishes, the result is copied into the
 * store's media library straight away, because Higgsfield's own links expire after a week.
 */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  let job = await db.generationJob.findFirst({ where: { id, storeId: store.id } });
  if (!job) throw new ApiError(404, "Job not found");

  if (job.requestId && !TERMINAL.includes(job.status as HfStatus) && job.status !== "saved" && job.status !== "saving") {
    const creds = studioCreds(store);
    if (!creds) throw new ApiError(409, "Connect Higgsfield to check on this job.");
    const r = await hfStatus(creds, job.requestId);
    const outputs = r.urls;
    job = await db.generationJob.update({
      where: { id: job.id },
      data: {
        status: r.status,
        error: r.status === "nsfw" ? "Higgsfield blocked this as unsafe content. You weren't charged." : r.status === "failed" ? "Generation failed. You weren't charged." : null,
        params: { ...(job.params as object), providerOutputs: outputs },
      },
    });
  }

  // A save that died mid-way (function timeout) is retried after a few minutes.
  if (job.status === "saving" && Date.now() - job.updatedAt.getTime() > 3 * 60_000) {
    job = await db.generationJob.update({ where: { id: job.id }, data: { status: "completed" } });
  }

  if (job.status === "completed") {
    // Claim the save so two polls can't store the same result twice.
    const claim = await db.generationJob.updateMany({ where: { id: job.id, status: "completed" }, data: { status: "saving" } });
    if (claim.count === 1) {
      const urls = ((job.params as { providerOutputs?: string[] }).providerOutputs ?? []).slice(0, 4);
      try {
        if (!urls.length) throw new Error("no output");
        const saved: string[] = [];
        let firstAsset: string | null = null;
        for (const [i, url] of urls.entries()) {
          const file = await saveRemote(store.id, url);
          const asset = await db.mediaAsset.create({
            data: { storeId: store.id, url: file.url, size: file.size, type: file.type, name: `${NAMES[job.kind]}${urls.length > 1 ? ` ${i + 1}` : ""}: ${job.prompt}`.slice(0, 120) },
          });
          firstAsset ??= asset.id;
          saved.push(file.url);
        }
        job = await db.generationJob.update({
          where: { id: job.id },
          data: { status: "saved", resultUrl: saved[0], mediaAssetId: firstAsset, params: { ...(job.params as object), outputs: saved } },
        });
      } catch (e) {
        job = await db.generationJob.update({
          where: { id: job.id },
          data: { status: "completed", error: `Finished, but couldn't save it to your library: ${e instanceof Error ? e.message : "unknown error"}. Open this job again to retry.` },
        });
      }
    }
  }

  const outputs = (job.params as { outputs?: string[] }).outputs ?? [];
  return ok({ job: { id: job.id, status: job.status, resultUrl: job.resultUrl, outputs, error: job.error, costMicros: job.costMicros } });
});

/** Cancels a job that hasn't started yet (Higgsfield only allows cancelling queued jobs). */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  const job = await db.generationJob.findFirst({ where: { id, storeId: store.id } });
  if (!job) throw new ApiError(404, "Job not found");
  if (job.status !== "queued" || !job.requestId) throw new ApiError(409, "Only jobs still waiting in the queue can be cancelled.");
  const creds = studioCreds(store);
  if (!creds) throw new ApiError(409, "Connect Higgsfield to cancel this job.");
  await cancel(creds, job.requestId);
  await db.generationJob.update({ where: { id: job.id }, data: { status: "canceled", error: null } });
  return ok({ canceled: true });
});
