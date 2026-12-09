import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { SaleManager } from "./sale-manager";

export const metadata = { title: "Flash sales" };

export default async function SalesPage() {
  const { store } = await requireStore();
  const [sales, categories, products] = await Promise.all([
    db.sale.findMany({ where: { storeId: store.id }, orderBy: { endsAt: "desc" } }),
    db.category.findMany({ where: { storeId: store.id }, orderBy: { position: "asc" }, select: { id: true, name: true } }),
    db.product.findMany({ where: { storeId: store.id }, orderBy: { name: "asc" }, take: 500, select: { id: true, name: true, price: true } }),
  ]);
  return (
    <div className="max-w-5xl">
      <PageHeader title="Flash sales" description="Time-boxed price cuts. Shoppers see the sale price everywhere, with a countdown, and pay it at checkout. Coupons still work on top." />
      <SaleManager
        initial={sales.map((s) => ({ ...s, startsAt: s.startsAt.toISOString(), endsAt: s.endsAt.toISOString(), createdAt: s.createdAt.toISOString() }))}
        categories={categories}
        products={products}
      />
    </div>
  );
}
