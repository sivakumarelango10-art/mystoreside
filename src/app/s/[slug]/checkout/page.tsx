import { notFound } from "next/navigation";
import { getStoreBySlug, publicPaymentInfo } from "@/lib/storefront";
import { CheckoutForm } from "@/components/store/checkout-form";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  return <CheckoutForm base={`/s/${store.slug}`} payments={publicPaymentInfo(store)} storeName={store.name} />;
}
