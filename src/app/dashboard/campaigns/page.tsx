import { mailConfigured } from "@/lib/mail";
import { creditsLeft } from "@/lib/ai/run";
import { env } from "@/lib/env";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { PageHeader } from "@/components/ui";
import { CampaignManager } from "./campaign-manager";

export const metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const { store } = await requireStore();
  const [campaigns, subscribers] = await Promise.all([
    db.campaign.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.subscriber.count({ where: { storeId: store.id, unsubscribedAt: null } }),
  ]);
  return (
    <div className="max-w-5xl">
      <PageHeader title="Campaigns" description="Email your subscribers about launches and offers. Only people who signed up get these, and every email has an unsubscribe link." />
      <CampaignManager
        initial={campaigns.map((c) => ({ ...c, createdAt: c.createdAt.toISOString(), sentAt: c.sentAt?.toISOString() ?? null, startedAt: c.startedAt?.toISOString() ?? null, updatedAt: c.updatedAt.toISOString() }))}
        subscribers={subscribers}
        monthly={PLANS[store.plan].emailsPerMonth}
        storeName={store.name}
        aiCredits={env.anthropicKey ? creditsLeft(store) : null}
        mail={mailConfigured() ? "live" : env.isProd ? "off" : "log"}
      />
    </div>
  );
}
