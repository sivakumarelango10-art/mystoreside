import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Package } from "lucide-react";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { getStoreBySlug, storeUrl } from "@/lib/storefront";
import { currentShopper, shopperAccountsAvailable, shopperCustomers, shopperOrders } from "@/lib/shopper";
import { pointsFor } from "@/lib/loyalty-rules";
import { ORDER_STATUS_LABEL, cn, formatDate } from "@/lib/utils";
import { RewardsCard } from "@/components/store/rewards-card";
import { AccountSignIn, SignOutButton } from "./account-forms";
import { Img } from "@/components/img";

export const metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store || store.status !== "ACTIVE") notFound();
  const base = `/s/${store.slug}`;

  if (!shopperAccountsAvailable()) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-store text-3xl font-bold">Your orders</h1>
        <p className="sf-muted mt-3">Sign-in isn&apos;t available for this store yet. Use the link in your order confirmation to track an order.</p>
        <Link href={`${base}/track`} className="sf-btn mt-6 inline-flex h-12 items-center px-6 font-semibold">Track an order</Link>
      </div>
    );
  }

  const account = await currentShopper(store);
  if (!account) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <h1 className="font-store text-3xl font-bold">Sign in to {store.name}</h1>
        <p className="sf-muted mt-2">See your orders and rewards. We&apos;ll email you a 6-digit code; no password needed.</p>
        <AccountSignIn slug={store.slug} />
      </div>
    );
  }

  const [orders, customers] = await Promise.all([shopperOrders(account), shopperCustomers(account)]);
  const points = customers.reduce((n, c) => n + c.points, 0);
  // Rewards act through an order's private link; use the newest order that belongs to a customer record.
  const rewardsOrder = orders.find((o) => o.customerId && o.status !== "CANCELLED") ?? orders.find((o) => o.customerId);
  const rewardsCustomer = rewardsOrder ? customers.find((c) => c.id === rewardsOrder.customerId) : undefined;
  const [refCode, myCoupons] = rewardsCustomer
    ? await Promise.all([
        store.referralEnabled ? db.coupon.findFirst({ where: { storeId: store.id, referrerId: rewardsCustomer.id }, select: { code: true } }) : null,
        db.coupon.findMany({ where: { storeId: store.id, customerId: { in: customers.map((c) => c.id) }, active: true, expiresAt: { gt: new Date() } }, select: { code: true, value: true, usedCount: true, usageLimit: true } }),
      ])
    : [null, []];
  const pending = store.loyaltyEnabled
    ? orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).reduce((n, o) => n + pointsFor(o.subtotal - o.discount, store.loyaltyEarnPer100), 0)
    : 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-store text-3xl font-bold">Your account</h1>
          <p className="sf-muted mt-1 text-sm">Signed in as {account.email}</p>
        </div>
        <SignOutButton slug={store.slug} />
      </div>

      {rewardsOrder && rewardsCustomer && (store.loyaltyEnabled || store.referralEnabled) && (
        <RewardsCard
          token={rewardsOrder.publicToken}
          coupons={myCoupons.filter((c) => c.usedCount < (c.usageLimit ?? 1)).map((c) => ({ code: c.code, value: c.value }))}
          storeName={store.name}
          shopUrl={storeUrl(store.slug)}
          pendingScope="account"
          loyalty={store.loyaltyEnabled ? { points: rewardsCustomer.points, pointValue: store.loyaltyPointValue, minRedeem: store.loyaltyMinRedeem, earnPer100: store.loyaltyEarnPer100, pending } : null}
          referral={store.referralEnabled ? { percent: store.referralPercent, reward: store.referralReward, code: refCode?.code ?? null } : null}
        />
      )}
      {customers.length > 1 && store.loyaltyEnabled && (
        <p className="sf-muted mt-2 text-xs">You&apos;ve ordered with {customers.length} phone numbers. Points are kept per number: {points} in total, and the card above uses the number from your latest order.</p>
      )}

      <h2 className="mt-10 font-semibold">Orders</h2>
      {orders.length === 0 ? (
        <div className="mt-3 rounded-3xl border border-black/10 px-6 py-10 text-center">
          <Package className="mx-auto size-7 opacity-40" />
          <p className="sf-muted mt-2 text-sm">No orders with {account.email} yet. Orders placed with this email show up here.</p>
          <Link href={base} className="sf-btn mt-5 inline-flex h-11 items-center px-6 text-sm font-semibold">Start shopping</Link>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-black/10 overflow-hidden rounded-3xl border border-black/10">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`${base}/order/${o.publicToken}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-black/[0.03]">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((it, i) => (
                    <div key={i} className="size-11 overflow-hidden rounded-xl border-2 border-white bg-black/5">
                      {it.imageUrl ? <Img src={it.imageUrl} alt="" className="size-full object-cover" /> : <Package className="m-3 size-5 opacity-30" />}
                    </div>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">#{o.number}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", o.status === "CANCELLED" ? "bg-black/5 opacity-70" : o.status === "DELIVERED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>{ORDER_STATUS_LABEL[o.status]}</span>
                  </div>
                  <div className="sf-muted truncate text-xs">{formatDate(o.createdAt)} · {o.items.map((i) => i.name).join(", ")}</div>
                </div>
                <div className="text-right text-sm font-semibold tabular-nums">{formatINR(o.total)}</div>
                <ChevronRight className="size-4 opacity-40" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
