import { ProductCardSkeleton } from "@/components/store/product-card";

/** Shown inside the store's header and footer while a storefront page loads. */
export default function StoreLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto max-w-6xl px-5 py-8 sm:px-6">
      <div className="skeleton aspect-[4/5] w-full !rounded-2xl sm:aspect-[21/9]" />
      <div className="skeleton mt-10 h-7 w-48" />
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </div>
  );
}
