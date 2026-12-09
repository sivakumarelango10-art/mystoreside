import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { PageHeader } from "@/components/ui";
import { ShippingSettings } from "@/components/dashboard/shipping-settings";

export const metadata = { title: "Shipping" };

export default async function ShippingPage() {
  const { store } = await requireStore();
  const slabs = await db.weightSlab.findMany({ where: { storeId: store.id }, orderBy: { upToGrams: "asc" } });
  return (
    <div className="max-w-3xl">
      <PageHeader title="Shipping" description="What buyers pay for delivery, and where parcels ship from." />
      <ShippingSettings
        canWeight={PLANS[store.plan].weightShipping}
        initial={{
          shippingMode: store.shippingMode,
          flatShippingFee: String(store.flatShippingFee / 100),
          freeShippingAbove: store.freeShippingAbove ? String(store.freeShippingAbove / 100) : "",
          slabs: slabs.map((s) => ({ upToGrams: String(s.upToGrams), fee: String(s.fee / 100) })),
          shipFromName: store.shipFromName ?? store.name,
          shipFromPhone: store.shipFromPhone ?? store.whatsapp ?? "",
          shipFromLine1: store.shipFromLine1 ?? "",
          shipFromLine2: store.shipFromLine2 ?? "",
          shipFromCity: store.shipFromCity ?? "",
          shipFromState: store.shipFromState ?? "",
          shipFromPincode: store.shipFromPincode ?? "",
          gstin: store.gstin ?? "",
        }}
      />
    </div>
  );
}
