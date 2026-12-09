import type { Metadata } from "next";
import { bannerSale } from "@/lib/sales";
import { notFound } from "next/navigation";
import { getStoreBySlug, storeUrl } from "@/lib/storefront";
import { StoreChrome } from "@/components/store/chrome";
import { enforcePlan, resolveTheme, toPublicStore } from "@/lib/theme/server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) return { title: { absolute: "Store not found" } };
  const description = store.seoDescription ?? store.tagline ?? `Shop ${store.name} online. Pay by UPI or cash on delivery.`;
  // A store's own favicon (from the builder), else its logo; otherwise the platform icon applies.
  const icon = (await resolveTheme(store)).favicon || store.logoUrl;
  return {
    icons: icon ? { icon: [{ url: icon }], apple: [{ url: icon }] } : undefined,
    title: { absolute: store.seoTitle ?? store.name, template: `%s · ${store.name}` },
    description,
    alternates: { canonical: storeUrl(store.slug) },
    openGraph: { title: store.seoTitle ?? store.name, description, siteName: store.name, images: store.logoUrl ? [store.logoUrl] : undefined, type: "website" },
    robots: store.status === "ACTIVE" ? undefined : { index: false },
  };
}

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  if (store.status !== "ACTIVE") {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper p-6 text-center">
        <div>
          <h1 className="h-display text-3xl">{store.name} is taking a break</h1>
          <p className="mt-2 text-muted">This store isn't accepting orders right now. Please check back later.</p>
        </div>
      </div>
    );
  }
  const theme = enforcePlan(await resolveTheme(store), store);
  return (
    <StoreChrome store={{ ...toPublicStore(store), sale: await bannerSale(store.id) }} theme={theme}>
      {children}
    </StoreChrome>
  );
}
