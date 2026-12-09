import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { campaignSchema } from "@/lib/campaign-schema";

export const GET = route(async () => {
  const { store } = await apiStore();
  const campaigns = await db.campaign.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return ok({ campaigns });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  const input = await parseBody(req, campaignSchema);
  const campaign = await db.campaign.create({ data: { ...input, storeId: store.id } });
  return ok({ campaign });
});
