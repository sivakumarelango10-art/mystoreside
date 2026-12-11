import Link from "next/link";
import { Boxes, Plus, Upload, Download } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Badge, Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { PLANS, limitLabel } from "@/lib/plans";
import { ProductRowActions } from "@/components/dashboard/product-row-actions";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

export const metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const { store } = await requireStore();
  const { q, filter } = await searchParams;
  const where: Prisma.ProductWhereInput = {
    storeId: store.id,
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
    ...(filter === "draft" ? { status: "DRAFT" } : filter === "active" ? { status: "ACTIVE" } : filter === "low" ? { trackStock: true, stock: { lte: 3 } } : {}),
  };
  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { position: "asc" } }, category: { select: { name: true } }, _count: { select: { variants: true } } },
    }),
    db.product.count({ where: { storeId: store.id } }),
  ]);
  const plan = PLANS[store.plan];
  const tabs = [
    { key: "", label: "All" },
    { key: "active", label: "Live" },
    { key: "draft", label: "Hidden" },
    { key: "low", label: "Low stock" },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description={`${total} of ${limitLabel(plan.products)} products on the ${plan.name} plan`}
        actions={
          <>
            {total > 0 && <a download href="/api/products/export" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:border-ink/40"><Download className="size-4" /> Export CSV</a>}
            <LinkButton href="/dashboard/products/import" variant="secondary"><Upload className="size-4" /> Import CSV</LinkButton>
            <LinkButton href="/dashboard/products/new" variant="brand"><Plus className="size-4" /> Add product</LinkButton>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-full bg-sand p-1">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={`/dashboard/products${t.key ? `?filter=${t.key}` : ""}`}
              className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", (filter ?? "") === t.key ? "bg-white shadow-sm" : "text-ink-2")}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <form className="ml-auto w-full sm:w-64">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <input name="q" defaultValue={q} placeholder="Search name or SKU" className="input h-10" />
        </form>
      </div>
      <Card className="overflow-hidden">
        {products.length === 0 ? (
          <EmptyState
            icon={<Boxes className="size-6" />}
            title={q || filter ? "Nothing matches" : "Add your first product"}
            description={q || filter ? "Try a different search or filter." : "A photo, a name and a price is all you need. You can add more later."}
            action={!q && !filter ? <LinkButton href="/dashboard/products/new" variant="brand">Add product</LinkButton> : undefined}
          />
        ) : (
          <>
          <ul className="divide-y divide-line md:hidden">
            {products.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3 pr-2 pl-4">
                <Link href={`/dashboard/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                    {p.images[0] && <Img src={p.images[0].url} alt="" className="size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{p.name}</div>
                    <div className="text-sm tabular-nums">
                      {formatINR(p.price)}
                      {p.compareAtPrice && <span className="ml-1.5 text-xs text-muted line-through">{formatINR(p.compareAtPrice)}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge tone={p.status === "ACTIVE" ? "ok" : "neutral"}>{p.status === "ACTIVE" ? "Live" : "Hidden"}</Badge>
                      {p.trackStock && <Badge tone={p.stock === 0 ? "bad" : p.stock <= p.lowStockThreshold ? "warn" : "neutral"}>{p.stock === 0 ? "Sold out" : `${p.stock} in stock`}</Badge>}
                    </div>
                  </div>
                </Link>
                <ProductRowActions id={p.id} status={p.status} slug={p.slug} storeSlug={store.slug} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-paper/70 text-left text-[13px] font-medium text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-3 py-3 font-semibold">Price</th>
                  <th className="px-3 py-3 font-semibold">Stock</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Views</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-paper">
                    <td className="px-5 py-3">
                      <Link href={`/dashboard/products/${p.id}`} className="flex items-center gap-3">
                        <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                          {p.images[0] && <Img src={p.images[0].url} alt="" className="size-full object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{p.name}</div>
                          <div className="text-xs text-muted">
                            {p.category?.name ?? "No category"}
                            {p._count.variants > 0 && ` · ${p._count.variants} ${p.optionName?.toLowerCase() ?? "option"}s`}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {formatINR(p.price)}
                      {p.compareAtPrice && <span className="ml-1.5 text-xs text-muted line-through">{formatINR(p.compareAtPrice)}</span>}
                    </td>
                    <td className="px-3 py-3">
                      {!p.trackStock ? (
                        <span className="text-muted">Not tracked</span>
                      ) : (
                        <Badge tone={p.stock === 0 ? "bad" : p.stock <= p.lowStockThreshold ? "warn" : "neutral"}>{p.stock === 0 ? "Sold out" : `${p.stock} in stock`}</Badge>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={p.status === "ACTIVE" ? "ok" : "neutral"}>{p.status === "ACTIVE" ? "Live" : "Hidden"}</Badge>
                      {p.featured && <Badge tone="brand" className="ml-1">Featured</Badge>}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-muted">{p.views}</td>
                    <td className="px-5 py-3 text-right">
                      <ProductRowActions id={p.id} status={p.status} slug={p.slug} storeSlug={store.slug} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
    </div>
  );
}
