import { creditsLeft } from "@/lib/ai/run";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { env } from "@/lib/env";
import { ProductForm } from "@/components/dashboard/product-form";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const { store } = await requireStore();
  const categories = await db.category.findMany({ where: { storeId: store.id }, orderBy: { position: "asc" }, select: { id: true, name: true } });
  return <ProductForm categories={categories} maxPhotos={PLANS[store.plan].photosPerProduct} aiEnabled={Boolean(env.anthropicKey)} aiCredits={creditsLeft(store)} tax={{ enabled: store.gstEnabled, defaultRate: store.defaultTaxRate }} />;
}
