import "server-only";
import { db } from "./db";
import { RetryLater, registerHandler } from "./queue";
import { advanceGeneration } from "./studio-advance";

/** Every background job type and its handler. Import this module wherever the queue is processed. */

// Keeps an AI Studio job moving after the merchant closes the tab, and saves its result.
registerHandler("studio.poll", async (job) => {
  const { generationId } = job.payload as { generationId: string };
  const gen = await db.generationJob.findUnique({ where: { id: generationId }, include: { store: true } });
  if (!gen || ["saved", "failed", "nsfw", "canceled"].includes(gen.status)) return;
  if (Date.now() - gen.createdAt.getTime() > 6 * 60 * 60_000) {
    await db.generationJob.update({ where: { id: gen.id }, data: { status: "failed", error: "Timed out waiting for Higgsfield." } });
    return;
  }
  const after = await advanceGeneration(gen.store, gen.id);
  if (after.status !== "saved" && !["failed", "nsfw", "canceled"].includes(after.status)) throw new RetryLater(after.kind === "VIDEO" ? 30_000 : 15_000);
});
