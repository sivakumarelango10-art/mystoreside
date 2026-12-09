import "server-only";
import { db } from "@/lib/db";
import type { SaleInput } from "@/lib/sale-schema";

/** Keeps only categories and products that belong to this store. */
export async function cleanTargets(storeId: string, input: Pick<SaleInput, "scope" | "categoryIds" | "productIds">) {
  const [cats, prods] = await Promise.all([
    input.scope === "CATEGORIES" ? db.category.findMany({ where: { storeId, id: { in: input.categoryIds } }, select: { id: true } }) : [],
    input.scope === "PRODUCTS" ? db.product.findMany({ where: { storeId, id: { in: input.productIds } }, select: { id: true } }) : [],
  ]);
  return { categoryIds: cats.map((c) => c.id), productIds: prods.map((p) => p.id) };
}
