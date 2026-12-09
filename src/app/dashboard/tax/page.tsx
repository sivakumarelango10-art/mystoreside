import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { TaxSettings } from "./tax-settings";

export const metadata = { title: "Tax" };

export default async function TaxPage() {
  const { store } = await requireStore();
  const [custom, total] = await Promise.all([
    db.product.count({ where: { storeId: store.id, taxRate: { not: null } } }),
    db.product.count({ where: { storeId: store.id } }),
  ]);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Tax" description="Charge GST at checkout and show it on invoices. Leave it off if you aren't registered for GST." />
      <TaxSettings
        initial={{ gstEnabled: store.gstEnabled, pricesIncludeTax: store.pricesIncludeTax, defaultTaxRate: store.defaultTaxRate, gstin: store.gstin ?? "", shipFromState: store.shipFromState ?? "" }}
        productCounts={{ custom, total }}
      />
    </div>
  );
}
