import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { renderCampaign } from "@/lib/campaigns";
import { mailConfigured, sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";

type Ctx = { params: Promise<{ id: string }> };

/** Sends the campaign to the signed-in user only, so they can check it in a real inbox. */
export const POST = route<Ctx>(async (_req, { params }) => {
  const { store, user } = await apiStore();
  if (!mailConfigured() && env.isProd) throw new ApiError(503, "Email sending isn't set up on this server yet.");
  await rateLimit(`campaign-test:${store.id}`, 10, 60 * 60_000);
  const campaign = await db.campaign.findFirst({ where: { id: (await params).id, storeId: store.id } });
  if (!campaign) throw new ApiError(404, "Campaign not found");
  const mail = renderCampaign(store, `[Test] ${campaign.subject}`, campaign.body, `${env.appUrl}/s/${store.slug}`);
  await sendMail(user.email, mail.subject, mail.text, { html: mail.html, fromName: store.name });
  return ok({ to: user.email });
});
