import { mailConfigured } from "@/lib/mail";
import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { emailsLeftThisMonth, resolveRecipients } from "@/lib/campaigns";
import { enqueue, kickQueue } from "@/lib/queue";
import { audienceSchema } from "@/lib/segments";

type Ctx = { params: Promise<{ id: string }> };

/** Freezes the recipient list, then hands sending to the background queue. */
export const POST = route<Ctx>(async (_req, { params }) => {
  const { store, user } = await apiStore();
  if (!mailConfigured() && env.isProd) throw new ApiError(503, "Email sending isn't set up on this server yet, so campaigns can't go out.");
  const campaign = await db.campaign.findFirst({ where: { id: (await params).id, storeId: store.id } });
  if (!campaign) throw new ApiError(404, "Campaign not found");
  if (campaign.status !== "DRAFT") throw new ApiError(409, "This campaign has already been sent.");
  const recipients = await resolveRecipients(store.id, audienceSchema.parse(campaign.audience));
  if (!recipients.length) throw new ApiError(400, "Nobody matches this audience yet.");
  const left = await emailsLeftThisMonth(store);
  if (recipients.length > left) throw new ApiError(402, `This would send ${recipients.length} emails, but your plan has ${left} left this month. Narrow the audience or upgrade.`);

  // Claim the draft first, so a double click can't send it twice.
  const claimed = await db.campaign.updateMany({ where: { id: campaign.id, status: "DRAFT" }, data: { status: "SENDING", startedAt: new Date(), recipientCount: recipients.length } });
  if (!claimed.count) throw new ApiError(409, "This campaign has already been sent.");
  await db.campaignSend.createMany({ data: recipients.map((r) => ({ campaignId: campaign.id, subscriberId: r.id, email: r.email })), skipDuplicates: true });
  await enqueue("campaign.send", { campaignId: campaign.id }, { storeId: store.id, idempotencyKey: `campaign.send:${campaign.id}`, maxAttempts: 10 });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "campaign.send", target: campaign.subject, meta: { recipients: recipients.length } });
  await kickQueue();
  return ok({ recipients: recipients.length });
});
