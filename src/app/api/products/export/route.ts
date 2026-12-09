import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { csvResponse, csvSafe } from "@/lib/csv";
import { env } from "@/lib/env";

const rupees = (paise: number | null) => (paise == null ? "" : (paise / 100).toFixed(2));

/** Same columns as the CSV importer, so an export can be edited and imported again. */
export const GET = route(async () => {
  const { store } = await apiStore();
  const products = await db.product.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "asc" },
    include: { category: { select: { name: true } }, images: { orderBy: { position: "asc" }, select: { url: true } } },
  });
  return csvResponse(
    products.map((p) => ({
      name: csvSafe(p.name),
      price: rupees(p.price),
      compare_at_price: rupees(p.compareAtPrice),
      stock: p.stock,
      description: csvSafe(p.description),
      category: csvSafe(p.category?.name),
      sku: csvSafe(p.sku),
      weight_grams: p.weightGrams,
      // absolute links, because the importer only accepts http(s) image URLs
      image_urls: p.images.map((i) => new URL(i.url, env.appUrl).toString()).join("|"),
      status: p.status,
    })),
    `${store.slug}-products.csv`,
  );
});
