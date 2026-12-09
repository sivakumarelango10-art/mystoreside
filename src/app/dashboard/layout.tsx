import type { Metadata } from "next";
import { requireStore, switchableStores } from "@/lib/auth";
import { storeUrl } from "@/lib/storefront";
import { DashboardShell } from "@/components/dashboard/shell";
import { PLANS } from "@/lib/plans";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · Storehub" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, store, access } = await requireStore();
  const [pendingOrders, stores] = await Promise.all([db.order.count({ where: { storeId: store.id, status: "PENDING" } }), switchableStores(user.id)]);
  return (
    <DashboardShell
      store={{ name: store.name, slug: store.slug, url: storeUrl(store.slug), plan: PLANS[store.plan].name, logoUrl: store.logoUrl }}
      user={{ name: user.name, email: user.email, isAdmin: user.role === "ADMIN" }}
      pendingOrders={pendingOrders}
      access={access}
      stores={stores}
      currentStoreId={store.id}
    >
      {children}
    </DashboardShell>
  );
}
