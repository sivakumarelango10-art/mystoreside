import type { Metadata } from "next";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadHomeData, resolveTheme, toPublicStore } from "@/lib/theme/server";
import { loadProductDetail } from "@/lib/theme/product";
import { PreviewClient } from "@/components/builder/preview-client";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Rendered inside the builder's iframe. Shows the draft and follows edits sent from the editor. */
export default async function BuilderPreview() {
  const { store } = await requireStore();
  const theme = await resolveTheme(store, "draft");
  const [data, product] = await Promise.all([
    loadHomeData(store, theme, {}, { everything: true }),
    db.product.findFirst({
      where: { storeId: store.id, status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } }, category: true },
    }),
  ]);
  const detail = product ? await loadProductDetail(store, product) : null;
  return <PreviewClient store={toPublicStore(store)} initialTheme={theme} data={data} detail={detail} />;
}
