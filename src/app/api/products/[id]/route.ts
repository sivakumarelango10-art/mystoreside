import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
import { saveProduct } from "@/lib/products";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const product = await db.product.findFirst({
    where: { id, storeId: store.id },
    include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } } },
  });
  if (!product) throw new ApiError(404, "Product not found.");
  return ok({ product });
});

export const PUT = route<Ctx>(async (req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const input = await parseBody(req, productSchema);
  const product = await saveProduct(store, input, id);
  return ok({ product });
});

/** Quick inline edits from the product list (stock, status, featured). */
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  const input = await parseBody(
    req,
    z.object({
      stock: z.number().int().min(0).max(1_000_000).optional(),
      status: z.enum(["ACTIVE", "DRAFT"]).optional(),
      featured: z.boolean().optional(),
    }),
  );
  const p = await db.product.findFirst({ where: { id, storeId: store.id }, include: { _count: { select: { variants: true } } } });
  if (!p) throw new ApiError(404, "Product not found.");
  if (input.stock !== undefined && p._count.variants > 0) throw new ApiError(400, "Edit stock per option on the product page.");
  await db.product.update({ where: { id }, data: input });
  return ok({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { store } = await apiStore();
  const { id } = await params;
  await db.product.deleteMany({ where: { id, storeId: store.id } });
  return ok({ ok: true });
});
