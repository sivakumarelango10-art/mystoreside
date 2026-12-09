import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fraunces, Nunito } from "next/font/google";
import { Instagram, Mail, MessageCircle } from "lucide-react";
import { getStoreBySlug, storeUrl } from "@/lib/storefront";
import { CartProvider, VisitTracker } from "@/components/store/cart";
import { StoreHeader } from "@/components/store/header";
import { whatsappLink } from "@/lib/utils";
import { env } from "@/lib/env";

const classic = Fraunces({ subsets: ["latin"], variable: "--ff-classic", display: "swap" });
const playful = Nunito({ subsets: ["latin"], variable: "--ff-playful", display: "swap" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) return { title: { absolute: "Store not found" } };
  const description = store.seoDescription ?? store.tagline ?? `Shop ${store.name} online. Pay by UPI or cash on delivery.`;
  return {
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
  const fontVar = store.fontStyle === "classic" ? "var(--ff-classic)" : store.fontStyle === "playful" ? "var(--ff-playful)" : "var(--ff-display)";
  const base = `/s/${store.slug}`;
  const policies = [
    ["returns", "Returns", store.returnPolicy],
    ["shipping", "Shipping", store.shippingPolicy],
    ["privacy", "Privacy", store.privacyPolicy],
    ["terms", "Terms", store.termsPolicy],
  ].filter(([, , v]) => v);

  return (
    <div
      className={`store ${classic.variable} ${playful.variable} flex min-h-dvh flex-col bg-white`}
      style={{ "--store-primary": store.themeColor, "--store-accent": store.accentColor, "--store-font": fontVar } as React.CSSProperties}
    >
      <style>{`.store .font-store{font-family:var(--store-font)}`}</style>
      <CartProvider slug={store.slug}>
        <VisitTracker />
        {store.announcement && <div className="bg-sa px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">{store.announcement}</div>}
        <StoreHeader base={base} name={store.name} logoUrl={store.logoUrl} />
        <main className="flex-1">{children}</main>
        <footer className="bg-sa mt-16 text-white/80">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-3">
            <div>
              <div className="font-store text-xl font-bold text-white">{store.name}</div>
              {store.tagline && <p className="mt-2 text-sm">{store.tagline}</p>}
              <div className="mt-4 flex gap-3">
                {store.instagram && <a href={`https://instagram.com/${store.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><Instagram className="size-4" /></a>}
                {store.whatsapp && <a href={whatsappLink(store.whatsapp, `Hi ${store.name}!`)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><MessageCircle className="size-4" /></a>}
                {store.email && <a href={`mailto:${store.email}`} aria-label="Email" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><Mail className="size-4" /></a>}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-white/50">Help</div>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link href={`${base}/track`} className="hover:text-white">Track your order</Link></li>
                {policies.map(([k, label]) => <li key={k}><Link href={`${base}/policy/${k}`} className="hover:text-white">{label} policy</Link></li>)}
              </ul>
            </div>
            {store.about && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white/50">About</div>
                <p className="mt-3 line-clamp-6 text-sm">{store.about}</p>
              </div>
            )}
          </div>
          <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
            © {new Date().getFullYear()} {store.name} · <a href={env.appUrl} className="hover:text-white">Powered by StoreHub</a>
          </div>
        </footer>
        {store.whatsapp && (
          <a href={whatsappLink(store.whatsapp, `Hi ${store.name}! I have a question.`)} target="_blank" rel="noreferrer"
            className="fixed right-4 bottom-4 z-40 grid size-13 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105" aria-label="Chat on WhatsApp">
            <MessageCircle className="size-6" />
          </a>
        )}
      </CartProvider>
    </div>
  );
}
