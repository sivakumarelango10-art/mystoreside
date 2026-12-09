import { Suspense } from "react";
import { CartView } from "@/components/store/cart-view";

export const metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <CartView base={`/s/${slug}`} />
    </Suspense>
  );
}
