import "server-only";
import type { Prisma, Store } from "@prisma/client";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { publicPaymentInfo } from "@/lib/storefront";
import { toCard } from "./server";
import type { ProductDetailData, TrustInfo } from "@/components/store/product-detail";

type FullProduct = Prisma.ProductGetPayload<{ include: { images: true; variants: true; category: true } }>;

/** Props for <ProductDetail>, shared by the live product page and the builder preview. */
export async function loadProductDetail(store: Store, p: FullProduct) {
  const related = await db.product.findMany({
    where: { storeId: store.id, status: "ACTIVE", id: { not: p.id }, ...(p.categoryId ? { categoryId: p.categoryId } : {}) },
    take: 4,
    orderBy: { views: "desc" },
    include: { images: { take: 2, orderBy: { position: "asc" } }, variants: { select: { id: true }, take: 1 } },
  });
  const reviews = p.ratingCount > 0
    ? await db.review.findMany({ where: { productId: p.id, status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, name: true, rating: true, body: true, reply: true, createdAt: true } })
    : [];
  const pay = publicPaymentInfo(store);
  const trust: TrustInfo = {
    payments: [pay.upi && "UPI", pay.razorpay && "cards and netbanking", pay.cod && "cash on delivery"].filter(Boolean).join(", ") || "Secure checkout",
    delivery: store.freeShippingAbove ? `Free delivery above ${formatINR(store.freeShippingAbove)}` : store.shippingMode === "FREE" ? "Free delivery across India" : null,
    hasReturns: Boolean(store.returnPolicy),
  };
  const product: ProductDetailData = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    trackStock: p.trackStock,
    images: p.images.map((i) => i.url),
    optionName: p.optionName,
    variants: p.variants.map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock })),
    category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
    rating: p.ratingCount > 0 ? { avg: p.ratingAvg, count: p.ratingCount } : null,
    reviews: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  };
  return { p: product, related: related.map(toCard), trust };
}
