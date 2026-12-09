import "server-only";
import { db } from "./db";
import { RetryLater, registerHandler } from "./queue";
import { advanceGeneration } from "./studio-advance";
import { renderCampaign, unsubUrl } from "./campaigns";
import { sendMail } from "./mail";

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

// Sends a campaign in batches. Each recipient row is claimed before sending, so a retried batch never
// emails anyone twice; failures are recorded per recipient and the rest carry on.
registerHandler("campaign.send", async (job) => {
  const { campaignId } = job.payload as { campaignId: string };
  const campaign = await db.campaign.findUnique({ where: { id: campaignId }, include: { store: true } });
  if (!campaign || campaign.status !== "SENDING") return;
  // Only one run of a job happens at a time, so rows still "sending" were left by a run that crashed.
  // We can't tell whether those emails went out, so mark them failed rather than risk a double send.
  const orphaned = await db.campaignSend.updateMany({ where: { campaignId, status: "sending" }, data: { status: "failed", error: "Interrupted while sending" } });
  if (orphaned.count) await db.campaign.update({ where: { id: campaignId }, data: { failedCount: { increment: orphaned.count } } });
  const batch = await db.campaignSend.findMany({ where: { campaignId, status: "queued" }, take: 40 });
  for (const r of batch) {
    const claimed = await db.campaignSend.updateMany({ where: { id: r.id, status: "queued" }, data: { status: "sending" } });
    if (!claimed.count) continue;
    const unsub = unsubUrl(campaign.store, r.subscriberId);
    const mail = renderCampaign(campaign.store, campaign.subject, campaign.body, unsub);
    try {
      await sendMail(r.email, mail.subject, mail.text, {
        html: mail.html,
        fromName: campaign.store.name,
        headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      });
      await db.campaignSend.update({ where: { id: r.id }, data: { status: "sent", sentAt: new Date() } });
      await db.campaign.update({ where: { id: campaignId }, data: { sentCount: { increment: 1 } } });
    } catch (e) {
      await db.campaignSend.update({ where: { id: r.id }, data: { status: "failed", error: String(e).slice(0, 300) } });
      await db.campaign.update({ where: { id: campaignId }, data: { failedCount: { increment: 1 } } });
    }
  }
  const left = await db.campaignSend.count({ where: { campaignId, status: { in: ["queued", "sending"] } } });
  if (left > 0) throw new RetryLater(2_000);
  await db.campaign.updateMany({ where: { id: campaignId, status: "SENDING" }, data: { status: "SENT", sentAt: new Date() } });
});
