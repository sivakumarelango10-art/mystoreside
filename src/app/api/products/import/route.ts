import Papa from "papaparse";
import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { productSchema } from "@/lib/validators";
import { saveProduct } from "@/lib/products";
import { toPaise } from "@/lib/money";
import { slugify } from "@/lib/utils";

/**
 * CSV columns (header row required):
 * name, price, compare_at_price, stock, description, category, sku, weight_grams, image_urls (separated by |), status
 */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  if (!PLANS[store.plan].csvImport) throw new ApiError(402, "Bulk CSV import is part of the Growth plan.");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose a CSV file.");
  if (file.size > 2 * 1024 * 1024) throw new ApiError(413, "CSV must be under 2 MB.");
  const text = await file.text();
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_") });
  if (parsed.data.length === 0) throw new ApiError(400, "The CSV has no rows.");
  if (parsed.data.length > 500) throw new ApiError(400, "Import at most 500 rows at a time.");

  const categories = new Map((await db.category.findMany({ where: { storeId: store.id } })).map((c) => [c.name.toLowerCase(), c.id]));
  const results: { row: number; name: string; ok: boolean; error?: string }[] = [];

  for (const [i, r] of parsed.data.entries()) {
    const row = i + 2;
    try {
      let categoryId: string | null = null;
      const catName = r.category?.trim();
      if (catName) {
        categoryId = categories.get(catName.toLowerCase()) ?? null;
        if (!categoryId) {
          const c = await db.category.create({
            data: { storeId: store.id, name: catName, slug: `${slugify(catName) || "category"}-${categories.size + 1}`, position: categories.size },
          });
          categories.set(catName.toLowerCase(), c.id);
          categoryId = c.id;
        }
      }
      const input = productSchema.parse({
        name: r.name,
        price: toPaise(r.price ?? ""),
        compareAtPrice: r.compare_at_price ? toPaise(r.compare_at_price) : null,
        stock: Number.parseInt(r.stock ?? "0", 10) || 0,
        description: r.description || null,
        sku: r.sku || null,
        weightGrams: Number.parseInt(r.weight_grams ?? "250", 10) || 250,
        images: (r.image_urls ?? "").split("|").map((s) => s.trim()).filter((s) => /^https?:\/\//.test(s)),
        status: r.status?.toUpperCase() === "DRAFT" ? "DRAFT" : "ACTIVE",
        categoryId,
      });
      await saveProduct(store, input);
      results.push({ row, name: input.name, ok: true });
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : e instanceof Error && "issues" in e ? "Invalid values (check name and price)" : "Could not import";
      results.push({ row, name: r.name ?? "", ok: false, error: msg });
      if (e instanceof ApiError && e.status === 402) break;
    }
  }
  return ok({ imported: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok) });
});
