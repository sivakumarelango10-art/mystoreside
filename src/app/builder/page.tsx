import type { Metadata } from "next";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { storeUrl } from "@/lib/storefront";
import { resolveTheme } from "@/lib/theme/server";
import { Builder } from "@/components/builder/builder";

export const metadata: Metadata = { title: "Store builder", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BuilderPage() {
  const { store } = await requireStore();
  const [theme, categories] = await Promise.all([
    resolveTheme(store, "draft"),
    db.category.findMany({ where: { storeId: store.id }, orderBy: { position: "asc" }, select: { id: true, name: true } }),
  ]);
  const hasUnpublished = store.themeDraft != null && JSON.stringify(store.themeDraft) !== JSON.stringify(store.themePublished);
  return (
    <Builder
      initialTheme={theme}
      publishedAt={store.themePublishedAt?.toISOString() ?? null}
      hasUnpublished={hasUnpublished}
      store={{ name: store.name, slug: store.slug, url: storeUrl(store.slug), plan: PLANS[store.plan].name, logoUrl: store.logoUrl }}
      premium={PLANS[store.plan].themeCustomization}
      categories={categories}
    />
  );
}
