import { creditsLeft } from "@/lib/ai/run";
import { notFound } from "next/navigation";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { env } from "@/lib/env";
import { ProductForm } from "@/components/dashboard/product-form";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { store } = await requireStore();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findFirst({
      where: { id, storeId: store.id },
      include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } } },
    }),
    db.category.findMany({ where: { storeId: store.id }, orderBy: { position: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();
  return (
    <ProductForm
      categories={categories}
      maxPhotos={PLANS[store.plan].photosPerProduct}
      aiEnabled={Boolean(env.anthropicKey)}
      aiCredits={creditsLeft(store)}
      storeSlug={store.slug}
      tax={{ enabled: store.gstEnabled, defaultRate: store.defaultTaxRate }}
      product={{
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        costPrice: product.costPrice,
        sku: product.sku,
        stock: product.stock,
        trackStock: product.trackStock,
        lowStockThreshold: product.lowStockThreshold,
        weightGrams: product.weightGrams,
        taxRate: product.taxRate,
        hsnCode: product.hsnCode,
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        status: product.status,
        featured: product.featured,
        categoryId: product.categoryId,
        optionName: product.optionName,
        images: product.images.map((i) => i.url),
        variants: product.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock, sku: v.sku })),
      }}
    />
  );
}
