import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getStoreBySlug } from "@/lib/storefront";
import { ProductViewTracker } from "@/components/store/cart";
import { ProductDetail } from "@/components/store/product-detail";
import { formatINR } from "@/lib/money";
import { loadProductDetail } from "@/lib/theme/product";

type Props = { params: Promise<{ slug: string; product: string }> };

async function load(slug: string, productSlug: string) {
  const store = await getStoreBySlug(slug);
  if (!store) return null;
  const product = await db.product.findUnique({
    where: { storeId_slug: { storeId: store.id, slug: productSlug } },
    include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } }, category: true },
  });
  if (!product || product.status !== "ACTIVE") return null;
  return { store, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, product } = await params;
  const data = await load(slug, product);
  if (!data) return { title: "Not found" };
  const { product: p } = data;
  const description = (p.seoDescription || p.description || `${p.name} for ${formatINR(p.price)}`).slice(0, 160);
  const title = p.seoTitle || p.name;
  return { title, description, openGraph: { title, description, images: p.images[0] ? [p.images[0].url] : undefined } };
}

export default async function ProductPage({ params }: Props) {
  const { slug, product: productSlug } = await params;
  const data = await load(slug, productSlug);
  if (!data) notFound();
  const { store, product: p } = data;
  const detail = await loadProductDetail(store, p);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description ?? undefined,
    image: p.images.map((i) => i.url),
    sku: p.sku ?? undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (p.price / 100).toFixed(2),
      availability: !p.trackStock || p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    // Only approved reviews from delivered orders count, so this matches what buyers see on the page.
    ...(detail.p.rating
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: detail.p.rating.avg.toFixed(1), reviewCount: detail.p.rating.count, bestRating: 5, worstRating: 1 },
          review: detail.p.reviews.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            datePublished: r.createdAt.slice(0, 10),
            reviewBody: r.body,
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          })),
        }
      : {}),
  };
  return (
    <>
      <ProductViewTracker productId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductDetail {...detail} />
    </>
  );
}
