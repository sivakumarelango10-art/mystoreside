import { Lock } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { CouponManager } from "@/components/dashboard/coupon-manager";

export const metadata = { title: "Coupons" };

export default async function CouponsPage() {
  const { store } = await requireStore();
  const allowed = PLANS[store.plan].coupons;
  const coupons = await db.coupon.findMany({ where: { storeId: store.id, referrerId: null, customerId: null }, orderBy: { createdAt: "desc" } });
  return (
    <div className="max-w-4xl">
      <PageHeader title="Coupons" description="Codes buyers type at checkout. Share them in stories and broadcasts." />
      {!allowed ? (
        <Card className="p-10 text-center">
          <Lock className="mx-auto size-8 text-muted" />
          <h2 className="mt-3 font-semibold">Coupons come with every paid plan</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Run festive sales, first-order offers and influencer codes with limits and expiry dates.</p>
          <LinkButton href="/dashboard/settings/billing" variant="brand" className="mt-5">See plans</LinkButton>
        </Card>
      ) : (
        <CouponManager
          initial={coupons.map((c) => ({ ...c, expiresAt: c.expiresAt?.toISOString() ?? null, startsAt: c.startsAt?.toISOString() ?? null, createdAt: c.createdAt.toISOString() }))}
        />
      )}
    </div>
  );
}
