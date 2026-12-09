import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { cancel, studioCreds } from "@/lib/higgsfield";
import { advanceGeneration } from "@/lib/studio-advance";

type Ctx = { params: Promise<{ id: string }> };

// Downloading a finished video into storage can take a while.
export const maxDuration = 60;

/** Polled by AI Studio while a job runs. A background job does the same if the merchant leaves. */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  const job = await advanceGeneration(store, id);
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
