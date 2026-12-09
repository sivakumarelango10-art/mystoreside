import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/storefront";
import { StoreSections } from "@/components/store/sections";
import { enforcePlan, loadHomeData, resolveTheme } from "@/lib/theme/server";

export const dynamic = "force-dynamic";

export default async function StoreHome({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string; q?: string; sort?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  const theme = enforcePlan(await resolveTheme(store), store);
  // A theme without a catalog still needs somewhere for search and category links to land.
  const sections = theme.sections.some((s) => s.type === "catalog" && !s.hidden)
    ? theme.sections
    : [...theme.sections, { id: "catalog-fallback", type: "catalog" as const, hidden: false, showOn: { desktop: true, mobile: true }, spacing: "md" as const, title: "Shop all", showSort: true, showCategoryFilter: true }];
  const data = await loadHomeData(store, { ...theme, sections }, sp);
  return <StoreSections sections={sections} data={data} />;
}
