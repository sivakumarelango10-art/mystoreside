import type { Metadata } from "next";
import { requireStore } from "@/lib/auth";
import { storeUrl } from "@/lib/storefront";
import { DashboardShell } from "@/components/dashboard/shell";
import { PLANS } from "@/lib/plans";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · StoreHub" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, store } = await requireStore();
  const pendingOrders = await db.order.count({ where: { storeId: store.id, status: "PENDING" } });
  return (
    <DashboardShell
      store={{ name: store.name, slug: store.slug, url: storeUrl(store.slug), plan: PLANS[store.plan].name, logoUrl: store.logoUrl }}
      user={{ name: user.name, email: user.email, isAdmin: user.role === "ADMIN" }}
      pendingOrders={pendingOrders}
    >
      {children}
    </DashboardShell>
  );
}
