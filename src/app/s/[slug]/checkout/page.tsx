import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getStoreBySlug, publicPaymentInfo } from "@/lib/storefront";
import { currentShopper } from "@/lib/shopper";
import { CheckoutForm } from "@/components/store/checkout-form";

export const metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  // Signed-in shoppers start with the details from their last order here.
  const shopper = await currentShopper(store);
  const last = shopper
    ? await db.order.findFirst({
        where: { storeId: store.id, email: { equals: shopper.email, mode: "insensitive" } },
        orderBy: { createdAt: "desc" },
        select: { customerName: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, pincode: true },
      })
    : null;
  const prefill = shopper
    ? { email: shopper.email, ...(last ? { ...last, addressLine2: last.addressLine2 ?? "", phone: last.phone.replace(/^\+?91/, "").slice(-10) } : {}) }
    : undefined;
  return <CheckoutForm base={`/s/${store.slug}`} payments={publicPaymentInfo(store)} storeName={store.name} prefill={prefill} signedInAs={shopper?.email ?? null} />;
}
