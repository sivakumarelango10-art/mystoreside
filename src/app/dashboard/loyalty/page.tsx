import { Lock } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { LoyaltyManager } from "./loyalty-manager";

export const metadata = { title: "Loyalty & referrals" };

export default async function LoyaltyPage() {
  const { store } = await requireStore();
  const allowed = PLANS[store.plan].coupons;
  const [top, recent, referrals] = await Promise.all([
    db.customer.findMany({ where: { storeId: store.id, points: { gt: 0 } }, orderBy: { points: "desc" }, take: 25, select: { id: true, name: true, phone: true, points: true, orderCount: true } }),
    db.loyaltyEntry.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 30, include: { customer: { select: { name: true } } } }),
    db.loyaltyEntry.count({ where: { storeId: store.id, reason: "referral" } }),
  ]);
  return (
    <div className="max-w-5xl">
      <PageHeader title="Loyalty & referrals" description="Reward repeat buyers with points, and let happy customers bring their friends. Shoppers see their points and referral code on their order page." />
      {!allowed ? (
        <Card className="p-10 text-center">
          <Lock className="mx-auto size-8 text-muted" />
          <h2 className="mt-3 font-semibold">Loyalty and referrals come with every paid plan</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Give points on every delivered order and a thank-you for every friend a customer brings.</p>
          <LinkButton href="/dashboard/settings/billing" variant="brand" className="mt-5">See plans</LinkButton>
        </Card>
      ) : (
        <LoyaltyManager
          settings={{
            loyaltyEnabled: store.loyaltyEnabled, loyaltyEarnPer100: store.loyaltyEarnPer100, loyaltyPointValue: store.loyaltyPointValue, loyaltyMinRedeem: store.loyaltyMinRedeem,
            referralEnabled: store.referralEnabled, referralPercent: store.referralPercent, referralReward: store.referralReward,
          }}
          top={top}
          recent={recent.map((e) => ({ id: e.id, name: e.customer.name, delta: e.delta, reason: e.reason, note: e.note, createdAt: e.createdAt.toISOString() }))}
          referrals={referrals}
        />
      )}
    </div>
  );
}
