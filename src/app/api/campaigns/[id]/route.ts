import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { campaignSchema } from "@/lib/campaign-schema";
import { kickQueue } from "@/lib/queue";

type Ctx = { params: Promise<{ id: string }> };

async function own(id: string) {
  const ctx = await apiStore();
  const campaign = await db.campaign.findFirst({ where: { id, storeId: ctx.store.id } });
  if (!campaign) throw new ApiError(404, "Campaign not found");
  return { ...ctx, campaign };
}

/** Also nudges the queue, so a campaign keeps sending while its page is open. */
export const GET = route<Ctx>(async (_req, { params }) => {
  const { campaign } = await own((await params).id);
  if (campaign.status === "SENDING") await kickQueue();
  return ok({ campaign });
});

export const PUT = route<Ctx>(async (req, { params }) => {
  const { campaign } = await own((await params).id);
  if (campaign.status !== "DRAFT") throw new ApiError(409, "Only drafts can be edited.");
  const input = await parseBody(req, campaignSchema);
  return ok({ campaign: await db.campaign.update({ where: { id: campaign.id }, data: input }) });
});

/** Deletes a draft, or stops a campaign that is still sending (what's already sent stays sent). */
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { campaign } = await own((await params).id);
  if (campaign.status === "DRAFT") {
    await db.campaign.delete({ where: { id: campaign.id } });
    return ok({ deleted: true });
  }
  if (campaign.status === "SENDING") {
    await db.campaign.update({ where: { id: campaign.id }, data: { status: "CANCELED" } });
    await db.campaignSend.updateMany({ where: { campaignId: campaign.id, status: "queued" }, data: { status: "canceled" } });
    return ok({ canceled: true });
  }
  throw new ApiError(409, "Sent campaigns are kept for your records.");
});
