import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getStoreBySlug } from "@/lib/storefront";
import { ProductCard } from "@/components/store/product-card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  new: [{ createdAt: "desc" }],
  low: [{ price: "asc" }],
  high: [{ price: "desc" }],
  popular: [{ views: "desc" }],
};

export default async function StoreHome({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string; q?: string; sort?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  const base = `/s/${store.slug}`;
  const [banners, categories] = await Promise.all([
    db.banner.findMany({ where: { storeId: store.id, active: true }, orderBy: { position: "asc" } }),
    db.category.findMany({ where: { storeId: store.id, products: { some: { status: "ACTIVE" } } }, orderBy: { position: "asc" } }),
  ]);
  const activeCat = categories.find((c) => c.slug === sp.c);
  const q = sp.q?.trim();
  const sort = SORTS[sp.sort ?? ""] ? sp.sort! : "new";
  const where: Prisma.ProductWhereInput = {
    storeId: store.id,
    status: "ACTIVE",
    ...(activeCat ? { categoryId: activeCat.id } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [products, featured] = await Promise.all([
    db.product.findMany({ where, orderBy: SORTS[sort], take: 120, include: { images: { take: 1, orderBy: { position: "asc" } } } }),
    !activeCat && !q
      ? db.product.findMany({ where: { storeId: store.id, status: "ACTIVE", featured: true }, take: 8, orderBy: { updatedAt: "desc" }, include: { images: { take: 1, orderBy: { position: "asc" } } } })
      : Promise.resolve([]),
  ]);
  const card = (p: (typeof products)[number]) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, trackStock: p.trackStock, image: p.images[0]?.url ?? null });
  const large = store.layout === "list";
  const href = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ c: activeCat?.slug, q, sort: sort === "new" ? undefined : sort, ...o })) if (v) p.set(k, v);
    const s = p.toString();
    return `${base}${s ? `?${s}` : ""}#products`;
  };

  return (
    <div>
      {!activeCat && !q && (
        banners.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-5">
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
              {banners.map((b) => (
                <div key={b.id} className="bg-sa relative aspect-[16/9] w-full shrink-0 snap-center overflow-hidden rounded-3xl sm:aspect-[16/6]">
                  {b.imageUrl && <img src={b.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
                  <div className="relative flex h-full max-w-lg flex-col justify-end p-6 text-white sm:justify-center sm:p-10">
                    <h2 className="font-store text-3xl font-bold leading-tight sm:text-5xl">{b.title}</h2>
                    {b.subtitle && <p className="mt-2 text-sm text-white/85 sm:text-base">{b.subtitle}</p>}
                    {b.ctaLabel && (
                      <a href={b.ctaUrl || "#products"} className="mt-4 w-fit rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink">{b.ctaLabel}</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="mx-auto max-w-6xl px-4 pt-10 pb-2 text-center sm:px-5">
            <h1 className="font-store text-4xl font-bold tracking-tight sm:text-5xl">{store.name}</h1>
            {store.tagline && <p className="mx-auto mt-3 max-w-xl text-muted">{store.tagline}</p>}
          </section>
        )
      )}

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-5">
          <h2 className="font-store text-2xl font-bold">Bestsellers</h2>
          <div className="mt-4 flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
            {featured.map((p) => (
              <div key={p.id} className="w-40 shrink-0 snap-start sm:w-52"><ProductCard p={card(p)} base={base} large /></div>
            ))}
          </div>
        </section>
      )}

      <section id="products" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-10 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-store text-2xl font-bold">{q ? `Results for “${q}”` : activeCat ? activeCat.name : "Shop all"}</h2>
          <div className="flex gap-1 text-sm">
            {[["new", "Newest"], ["popular", "Popular"], ["low", "Price ↑"], ["high", "Price ↓"]].map(([k, l]) => (
              <Link key={k} href={href({ sort: k === "new" ? undefined : k })} className={cn("rounded-full px-3 py-1.5", sort === k ? "bg-black text-white" : "text-ink-2 hover:bg-black/5")}>{l}</Link>
            ))}
          </div>
        </div>
        {categories.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Link href={href({ c: undefined })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium", !activeCat ? "btn-store border-transparent" : "border-black/10 hover:border-black/30")}>All</Link>
            {categories.map((c) => (
              <Link key={c.id} href={href({ c: c.slug })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium", activeCat?.id === c.id ? "btn-store border-transparent" : "border-black/10 hover:border-black/30")}>{c.name}</Link>
            ))}
          </div>
        )}
        {products.length === 0 ? (
          <div className="py-20 text-center text-muted">{q ? "Nothing matches that search." : "New products are coming soon."}</div>
        ) : (
          <div className={cn("mt-6 grid gap-x-4 gap-y-8", large ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}>
            {products.map((p) => <ProductCard key={p.id} p={card(p)} base={base} large={large} />)}
          </div>
        )}
      </section>
    </div>
  );
}
