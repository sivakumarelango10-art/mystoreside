import { creditsLeft } from "@/lib/ai/run";
import { env } from "@/lib/env";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { storeUrl } from "@/lib/storefront";
import { PageHeader } from "@/components/ui";
import { StorefrontSettings } from "@/components/dashboard/storefront-settings";

export const metadata = { title: "Storefront" };

export default async function StorefrontPage() {
  const { store } = await requireStore();
  const banners = await db.banner.findMany({ where: { storeId: store.id }, orderBy: { position: "asc" } });
  return (
    <div>
      <PageHeader title="Storefront" description="How your store looks and what buyers read before they order." />
      <StorefrontSettings
        url={storeUrl(store.slug)}
        ai={env.anthropicKey ? { credits: creditsLeft(store), categories: (await db.category.findMany({ where: { storeId: store.id }, select: { name: true }, take: 20 })).map((c) => c.name) } : null}
        canTheme={PLANS[store.plan].themeCustomization}
        store={{
          name: store.name,
          tagline: store.tagline ?? "",
          about: store.about ?? "",
          logoUrl: store.logoUrl ?? "",
          themeColor: store.themeColor,
          accentColor: store.accentColor,
          fontStyle: store.fontStyle,
          layout: store.layout,
          announcement: store.announcement ?? "",
          whatsapp: store.whatsapp ?? "",
          email: store.email ?? "",
          instagram: store.instagram ?? "",
          facebook: store.facebook ?? "",
          seoTitle: store.seoTitle ?? "",
          seoDescription: store.seoDescription ?? "",
          returnPolicy: store.returnPolicy ?? "",
          shippingPolicy: store.shippingPolicy ?? "",
          privacyPolicy: store.privacyPolicy ?? "",
          termsPolicy: store.termsPolicy ?? "",
        }}
        banners={banners.map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, imageUrl: b.imageUrl, ctaLabel: b.ctaLabel, ctaUrl: b.ctaUrl, active: b.active }))}
      />
    </div>
  );
}
