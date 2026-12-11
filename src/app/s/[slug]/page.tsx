import { notFound } from "next/navigation";
import { newSection } from "@/lib/theme/schema";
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
    : [...theme.sections, newSection("catalog", "catalog-fallback")];
  const data = await loadHomeData(store, { ...theme, sections }, sp);
  // Only a "hero" section renders an <h1>; otherwise give the page a heading for screen readers and search.
  const hasH1 = sections.some((s) => s.type === "hero" && !s.hidden);
  return (
    <>
      {!hasH1 && <h1 className="sr-only">{store.name}</h1>}
      <StoreSections sections={sections} data={data} />
    </>
  );
}
