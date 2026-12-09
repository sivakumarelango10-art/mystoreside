import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const stores = await db.store.findMany({
    where: { status: "ACTIVE" },
    select: { slug: true, updatedAt: true, products: { where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true }, take: 500 } },
    take: 5000,
  });
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/pricing` },
    { url: `${base}/tools` },
    ...stores.flatMap((s) => [
      { url: `${base}/s/${s.slug}`, lastModified: s.updatedAt },
      ...s.products.map((p) => ({ url: `${base}/s/${s.slug}/p/${p.slug}`, lastModified: p.updatedAt })),
    ]),
  ];
}
