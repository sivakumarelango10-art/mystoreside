import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
import { saveProduct } from "@/lib/products";

export const GET = route(async (req) => {
  const { store } = await apiStore();
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim();
  const where: Prisma.ProductWhereInput = {
    storeId: store.id,
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
    ...(sp.get("status") === "ACTIVE" || sp.get("status") === "DRAFT" ? { status: sp.get("status") as "ACTIVE" | "DRAFT" } : {}),
  };
  const products = await db.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { images: { take: 1, orderBy: { position: "asc" } }, category: { select: { name: true } } },
  });
  return ok({ products });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  const input = await parseBody(req, productSchema);
  const product = await saveProduct(store, input);
  return ok({ product });
});
