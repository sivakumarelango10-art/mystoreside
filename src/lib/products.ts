import "server-only";
import type { Store } from "@prisma/client";
import type { z } from "zod";
import { db } from "./db";
import { ApiError } from "./api";
import { PLANS } from "./plans";
import { slugify } from "./utils";
import type { productSchema } from "./validators";

export type ProductInput = z.infer<typeof productSchema>;

async function uniqueSlug(storeId: string, base: string, exceptId?: string) {
  const root = slugify(base) || "product";
  let slug = root;
  for (let i = 2; i < 500; i++) {
    const hit = await db.product.findUnique({ where: { storeId_slug: { storeId, slug } }, select: { id: true } });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function saveProduct(store: Store, input: ProductInput, id?: string) {
  const plan = PLANS[store.plan];
  if (input.images.length > plan.photosPerProduct) {
    throw new ApiError(402, `Your plan allows ${plan.photosPerProduct} photos per product.`);
  }
  if (!id) {
    const count = await db.product.count({ where: { storeId: store.id } });
    if (count >= plan.products) throw new ApiError(402, `Your plan allows ${plan.products} products. Upgrade to add more.`);
  }
  if (input.categoryId) {
    const cat = await db.category.findFirst({ where: { id: input.categoryId, storeId: store.id } });
    if (!cat) throw new ApiError(400, "Pick a valid category.");
  }
  if (input.compareAtPrice && input.compareAtPrice <= input.price) input.compareAtPrice = null;

  const hasVariants = input.variants.length > 0;
  const stock = hasVariants ? input.variants.reduce((s, v) => s + v.stock, 0) : input.stock;
  const base = {
    name: input.name,
    description: input.description,
    price: input.price,
    compareAtPrice: input.compareAtPrice ?? null,
    costPrice: input.costPrice ?? null,
    sku: input.sku,
    stock,
    trackStock: input.trackStock,
    lowStockThreshold: input.lowStockThreshold,
    weightGrams: input.weightGrams,
    ...(input.taxRate !== undefined ? { taxRate: input.taxRate } : {}),
    ...(input.hsnCode !== undefined ? { hsnCode: input.hsnCode || null } : {}),
    ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle || null } : {}),
    ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription || null } : {}),
    status: input.status,
    featured: input.featured,
    categoryId: input.categoryId || null,
    optionName: hasVariants ? input.optionName || "Option" : null,
  };

  return db.$transaction(async (tx) => {
    let productId = id;
    if (id) {
      const existing = await tx.product.findFirst({ where: { id, storeId: store.id } });
      if (!existing) throw new ApiError(404, "Product not found.");
      const slug = existing.name === input.name ? existing.slug : await uniqueSlug(store.id, input.name, id);
      await tx.product.update({ where: { id }, data: { ...base, slug } });
      await tx.productImage.deleteMany({ where: { productId: id } });
      const keep = input.variants.map((v) => v.id).filter(Boolean) as string[];
      await tx.variant.deleteMany({ where: { productId: id, id: { notIn: keep } } });
    } else {
      const created = await tx.product.create({
        data: { ...base, storeId: store.id, slug: await uniqueSlug(store.id, input.name) },
      });
      productId = created.id;
    }
    if (input.images.length) {
      await tx.productImage.createMany({ data: input.images.map((url, position) => ({ productId: productId!, url, position })) });
    }
    for (const [position, v] of input.variants.entries()) {
      const data = { name: v.name, price: v.price ?? null, stock: v.stock, sku: v.sku, position };
      if (v.id) {
        const updated = await tx.variant.updateMany({ where: { id: v.id, productId }, data });
        if (updated.count) continue;
      }
      await tx.variant.create({ data: { ...data, productId: productId! } });
    }
    return tx.product.findUniqueOrThrow({
      where: { id: productId },
      include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } } },
    });
  });
}
