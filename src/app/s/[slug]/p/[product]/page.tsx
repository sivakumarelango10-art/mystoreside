import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { getStoreBySlug, publicPaymentInfo } from "@/lib/storefront";
import { ProductCard } from "@/components/store/product-card";
import { ProductBuyBox } from "@/components/store/buy-box";
import { ProductGallery } from "@/components/store/gallery";
import { ProductViewTracker } from "@/components/store/cart";
import { formatINR } from "@/lib/money";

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
  const description = (p.description ?? `${p.name} for ${formatINR(p.price)}`).slice(0, 160);
  return { title: p.name, description, openGraph: { title: p.name, description, images: p.images[0] ? [p.images[0].url] : undefined } };
}

export default async function ProductPage({ params }: Props) {
  const { slug, product: productSlug } = await params;
  const data = await load(slug, productSlug);
  if (!data) notFound();
  const { store, product: p } = data;
  const base = `/s/${store.slug}`;
  const related = await db.product.findMany({
    where: { storeId: store.id, status: "ACTIVE", id: { not: p.id }, ...(p.categoryId ? { categoryId: p.categoryId } : {}) },
    take: 4,
    orderBy: { views: "desc" },
    include: { images: { take: 1, orderBy: { position: "asc" } } },
  });
  const pay = publicPaymentInfo(store);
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
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-5 sm:pt-8">
      <ProductViewTracker productId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-4 flex items-center gap-1 text-sm text-muted">
        <Link href={base} className="hover:text-ink">Home</Link>
        {p.category && (<><ChevronRight className="size-3.5" /><Link href={`${base}?c=${p.category.slug}#products`} className="hover:text-ink">{p.category.name}</Link></>)}
      </nav>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductGallery images={p.images.map((i) => i.url)} name={p.name} />
        <div>
          <h1 className="font-store text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{p.name}</h1>
          <ProductBuyBox
            base={base}
            storeName={store.name}
            whatsapp={store.whatsapp}
            product={{
              id: p.id,
              slug: p.slug,
              name: p.name,
              price: p.price,
              compareAtPrice: p.compareAtPrice,
              stock: p.stock,
              trackStock: p.trackStock,
              image: p.images[0]?.url ?? null,
              optionName: p.optionName,
              variants: p.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock })),
            }}
          />
          <ul className="mt-6 grid gap-2 rounded-2xl bg-[#f7f5f1] p-4 text-sm text-ink-2">
            <li className="flex items-center gap-2.5"><ShieldCheck className="size-4 text-sp" />{[pay.upi && "UPI", pay.razorpay && "cards & netbanking", pay.cod && "cash on delivery"].filter(Boolean).join(", ") || "Secure checkout"}</li>
            {store.freeShippingAbove ? <li className="flex items-center gap-2.5"><Truck className="size-4 text-sp" />Free delivery above {formatINR(store.freeShippingAbove)}</li> : store.shippingMode === "FREE" ? <li className="flex items-center gap-2.5"><Truck className="size-4 text-sp" />Free delivery across India</li> : null}
            {store.returnPolicy && <li className="flex items-center gap-2.5"><RotateCcw className="size-4 text-sp" /><Link href={`${base}/policy/returns`} className="underline underline-offset-2">Returns policy</Link></li>}
          </ul>
          {p.description && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Details</h2>
              <div className="mt-3 whitespace-pre-line leading-relaxed text-ink-2">{p.description}</div>
            </div>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-store text-2xl font-bold">You may also like</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} base={base} p={{ id: r.id, slug: r.slug, name: r.name, price: r.price, compareAtPrice: r.compareAtPrice, stock: r.stock, trackStock: r.trackStock, image: r.images[0]?.url ?? null }} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
