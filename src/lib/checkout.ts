import "server-only";
import type { Prisma, Store } from "@prisma/client";
import { db } from "./db";
import { ApiError } from "./api";
import { bestSale, computeTax, couponDiscount, couponProblem, saleLive, shippingFee } from "./pricing";
import { PLANS, startOfMonth } from "./plans";
import { randomToken } from "./crypto";
import { notifyMerchant } from "./notify";
import { formatINR } from "./money";

export type CartLine = { productId: string; variantId?: string | null; quantity: number };

export type QuoteLine = {
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  slug: string;
  imageUrl: string | null;
  price: number;
  quantity: number;
  available: number | null; // null = not tracked
  lineTotal: number;
  weightGrams: number;
  /** Price before a flash sale, when one applied. */
  listPrice: number | null;
  saleName: string | null;
  taxRate: number;
  hsnCode: string | null;
  tax: number;
};

export type Quote = {
  lines: QuoteLine[];
  issues: string[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  weightGrams: number;
  couponCode: string | null;
  couponError: string | null;
  /** GST on the goods. Included in the prices when taxInclusive, otherwise part of total. */
  tax: number;
  taxInclusive: boolean;
  /** How much the buyer saved through flash sales. */
  saleSavings: number;
  saleNames: string[];
};

type Tx = Prisma.TransactionClient | typeof db;

export async function quoteCart(
  store: Pick<Store, "id" | "shippingMode" | "flatShippingFee" | "freeShippingAbove" | "gstEnabled" | "pricesIncludeTax" | "defaultTaxRate">,
  items: CartLine[],
  couponCode?: string | null,
  tx: Tx = db,
): Promise<Quote> {
  const now = new Date();
  // Read inside the same transaction as the order, so the price charged is the price the sale gave.
  const sales = (await tx.sale.findMany({ where: { storeId: store.id, active: true, startsAt: { lte: now }, endsAt: { gt: now } } })).filter((s) => saleLive(s, now));
  const merged = new Map<string, CartLine>();
  for (const it of items) {
    const key = `${it.productId}:${it.variantId ?? ""}`;
    const prev = merged.get(key);
    merged.set(key, { ...it, quantity: Math.min(99, (prev?.quantity ?? 0) + it.quantity) });
  }
  const productIds = [...new Set([...merged.values()].map((i) => i.productId))];
  const products = await tx.product.findMany({
    where: { id: { in: productIds }, storeId: store.id, status: "ACTIVE" },
    include: { variants: true, images: { orderBy: { position: "asc" }, take: 1 } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: QuoteLine[] = [];
  const issues: string[] = [];
  for (const it of merged.values()) {
    const p = byId.get(it.productId);
    if (!p) {
      issues.push("An item in your cart is no longer available and was removed.");
      continue;
    }
    let variant = null;
    if (p.variants.length > 0) {
      variant = p.variants.find((v) => v.id === it.variantId) ?? null;
      if (!variant) {
        issues.push(`Please choose a ${p.optionName ?? "option"} for ${p.name}.`);
        continue;
      }
    }
    const available = p.trackStock ? (variant ? variant.stock : p.stock) : null;
    let quantity = it.quantity;
    if (available !== null && available < quantity) {
      if (available <= 0) {
        issues.push(`${p.name}${variant ? ` (${variant.name})` : ""} is sold out.`);
        continue;
      }
      issues.push(`Only ${available} left of ${p.name}${variant ? ` (${variant.name})` : ""}. Quantity updated.`);
      quantity = available;
    }
    const base = variant?.price ?? p.price;
    const sale = bestSale(base, p, sales, now);
    const price = sale?.price ?? base;
    lines.push({
      productId: p.id,
      variantId: variant?.id ?? null,
      name: p.name,
      variantName: variant?.name ?? null,
      slug: p.slug,
      imageUrl: p.images[0]?.url ?? null,
      price,
      quantity,
      available,
      lineTotal: price * quantity,
      weightGrams: p.weightGrams * quantity,
      listPrice: sale ? base : null,
      saleName: sale?.sale.name ?? null,
      taxRate: store.gstEnabled ? (p.taxRate ?? store.defaultTaxRate) : 0,
      hsnCode: p.hsnCode,
      tax: 0,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const weightGrams = lines.reduce((s, l) => s + l.weightGrams, 0);

  let discount = 0;
  let appliedCode: string | null = null;
  let couponError: string | null = null;
  const code = couponCode?.trim().toUpperCase();
  if (code) {
    const coupon = await tx.coupon.findUnique({ where: { storeId_code: { storeId: store.id, code } } });
    if (!coupon) couponError = "That coupon code is not valid.";
    else {
      couponError = couponProblem(coupon, subtotal);
      if (!couponError) {
        discount = couponDiscount(coupon, subtotal);
        appliedCode = coupon.code;
      }
    }
  }

  const slabs = store.shippingMode === "WEIGHT" ? await tx.weightSlab.findMany({ where: { storeId: store.id } }) : [];
  const shipping = shippingFee(store, subtotal - discount, weightGrams, slabs);
  // The split between CGST/SGST and IGST needs the address, so placeOrder works it out; the amount doesn't.
  const taxInclusive = store.pricesIncludeTax;
  const t = store.gstEnabled ? computeTax(lines.map((l) => ({ lineTotal: l.lineTotal, rate: l.taxRate })), discount, { inclusive: taxInclusive, sellerState: null, buyerState: null }) : null;
  if (t) lines.forEach((l, i) => (l.tax = t.perLine[i]));
  const tax = t?.total ?? 0;
  return {
    lines,
    issues,
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping + (taxInclusive ? 0 : tax),
    weightGrams,
    couponCode: appliedCode,
    couponError,
    tax,
    taxInclusive,
    saleSavings: lines.reduce((s, l) => s + (l.listPrice ? (l.listPrice - l.price) * l.quantity : 0), 0),
    saleNames: [...new Set(lines.map((l) => l.saleName).filter((n): n is string => Boolean(n)))],
  };
}

export type PlaceOrderInput = {
  items: CartLine[];
  customerName: string;
  phone: string;
  email: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pincode: string;
  note: string | null;
  couponCode?: string | null;
  paymentMethod: "UPI" | "RAZORPAY" | "COD";
  cartToken?: string;
  source?: string;
};

/** CGST + SGST when the buyer is in the seller's state, IGST otherwise. */
function splitTax(q: Quote, sellerState: string | null, buyerState: string) {
  const t = computeTax(q.lines.map((l) => ({ lineTotal: l.lineTotal, rate: l.taxRate })), q.discount, { inclusive: q.taxInclusive, sellerState, buyerState });
  return { cgst: t.cgst, sgst: t.sgst, igst: t.igst };
}

export async function placeOrder(store: Store, input: PlaceOrderInput) {
  if (store.status !== "ACTIVE") throw new ApiError(403, "This store is not accepting orders right now.");
  const methodOn =
    (input.paymentMethod === "UPI" && store.upiEnabled && store.upiId) ||
    (input.paymentMethod === "COD" && store.codEnabled) ||
    (input.paymentMethod === "RAZORPAY" && store.razorpayEnabled && store.razorpayKeyId && store.razorpayKeySecretEnc);
  if (!methodOn) throw new ApiError(400, "That payment method is not available for this store.");

  const limit = PLANS[store.plan].ordersPerMonth;
  if (limit !== Infinity) {
    const count = await db.order.count({ where: { storeId: store.id, createdAt: { gte: startOfMonth() } } });
    if (count >= limit) {
      await notifyMerchant(store, {
        kind: "system",
        title: "Monthly order limit reached",
        body: `A buyer could not check out because your ${PLANS[store.plan].name} plan allows ${limit} orders a month. Upgrade to keep receiving orders.`,
        link: "/dashboard/settings/billing",
        dedupeMinutes: 360,
      });
      throw new ApiError(403, "This store can't take more orders this month. Please message the seller directly.");
    }
  }

  const order = await retrySerializable(() => db.$transaction(
    async (tx) => {
      const quote = await quoteCart(store, input.items, input.couponCode, tx);
      if (quote.lines.length === 0) throw new ApiError(400, quote.issues[0] ?? "Your cart is empty.");
      const shortfall = quote.lines.find((l) => {
        const asked = input.items
          .filter((i) => i.productId === l.productId && (i.variantId ?? null) === l.variantId)
          .reduce((s, i) => s + i.quantity, 0);
        return asked > l.quantity;
      });
      if (shortfall || quote.issues.length) {
        throw new ApiError(409, quote.issues[0] ?? "Some items changed. Please review your cart.", { quote });
      }
      if (input.couponCode && quote.couponError) throw new ApiError(400, quote.couponError);
      if (quote.couponCode) {
        // Referral and points coupons carry rules that need the buyer's phone, which only checkout has.
        const c = await tx.coupon.findUnique({ where: { storeId_code: { storeId: store.id, code: quote.couponCode } } });
        const buyer = await tx.customer.findUnique({ where: { storeId_phone: { storeId: store.id, phone: input.phone } }, select: { id: true, orderCount: true } });
        if (c?.firstOrderOnly && (buyer?.orderCount ?? 0) > 0) throw new ApiError(400, "This code is for first orders only.");
        if (c?.referrerId && buyer?.id === c.referrerId) throw new ApiError(400, "You can't use your own referral code. Share it with a friend!");
        if (c?.customerId && buyer?.id !== c.customerId) throw new ApiError(400, "This reward code belongs to another customer.");
      }

      // Reserve stock with conditional decrements — safe under concurrent checkouts.
      for (const l of quote.lines) {
        if (l.available === null) continue;
        const res = l.variantId
          ? await tx.variant.updateMany({ where: { id: l.variantId, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } })
          : await tx.product.updateMany({ where: { id: l.productId, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } });
        if (res.count !== 1) throw new ApiError(409, `${l.name} just sold out. Please update your cart.`);
        if (l.variantId) {
          // keep the product-level stock as the sum of its variants
          const agg = await tx.variant.aggregate({ where: { productId: l.productId }, _sum: { stock: true } });
          await tx.product.update({ where: { id: l.productId }, data: { stock: agg._sum.stock ?? 0 } });
        }
      }

      if (quote.couponCode) {
        // increment, then verify the cap inside the same serializable transaction
        const c = await tx.coupon.update({
          where: { storeId_code: { storeId: store.id, code: quote.couponCode } },
          data: { usedCount: { increment: 1 } },
        });
        if (c.usageLimit != null && c.usedCount > c.usageLimit) {
          throw new ApiError(409, "This coupon has just been fully used.");
        }
      }

      const seq = await tx.store.update({ where: { id: store.id }, data: { orderSeq: { increment: 1 } }, select: { orderSeq: true } });

      const customer = await tx.customer.upsert({
        where: { storeId_phone: { storeId: store.id, phone: input.phone } },
        create: {
          storeId: store.id,
          name: input.customerName,
          phone: input.phone,
          email: input.email,
          city: input.city,
          orderCount: 1,
          totalSpent: quote.total,
          lastOrderAt: new Date(),
        },
        update: {
          name: input.customerName,
          email: input.email ?? undefined,
          city: input.city,
          orderCount: { increment: 1 },
          totalSpent: { increment: quote.total },
          lastOrderAt: new Date(),
        },
      });

      const created = await tx.order.create({
        data: {
          storeId: store.id,
          number: seq.orderSeq,
          publicToken: randomToken(18),
          customerId: customer.id,
          customerName: input.customerName,
          phone: input.phone,
          email: input.email,
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          note: input.note,
          subtotal: quote.subtotal,
          discount: quote.discount,
          shipping: quote.shipping,
          total: quote.total,
          couponCode: quote.couponCode,
          weightGrams: quote.weightGrams,
          taxTotal: quote.tax,
          taxInclusive: quote.taxInclusive,
          ...(quote.tax > 0 ? splitTax(quote, store.shipFromState, input.state) : {}),
          saleNames: quote.saleNames,
          paymentMethod: input.paymentMethod,
          source: input.source ?? "direct",
          items: {
            create: quote.lines.map((l) => ({
              productId: l.productId,
              variantId: l.variantId,
              name: l.name,
              variantName: l.variantName,
              imageUrl: l.imageUrl,
              price: l.price,
              quantity: l.quantity,
              listPrice: l.listPrice,
              taxRate: l.taxRate,
              taxAmount: l.tax,
              hsnCode: l.hsnCode,
            })),
          },
          events: { create: { message: `Order placed · ${input.paymentMethod === "COD" ? "Cash on delivery" : input.paymentMethod === "UPI" ? "UPI" : "Online payment"}` } },
        },
        include: { items: true },
      });

      if (input.cartToken) {
        await tx.cart.updateMany({ where: { token: input.cartToken, storeId: store.id }, data: { recoveredOrderId: created.id } });
      }
      return created;
    },
    { isolationLevel: "Serializable", timeout: 15_000 },
  ));

  await afterOrderPlaced(store, order.id);
  return order;
}

async function afterOrderPlaced(store: Store, orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  await notifyMerchant(store, {
    kind: "order",
    title: `New order #${order.number} · ${formatINR(order.total)}`,
    body: `${order.customerName} ordered ${order.items.reduce((s, i) => s + i.quantity, 0)} item(s) · ${order.paymentMethod}`,
    link: `/dashboard/orders/${order.id}`,
    whatsapp: true,
  });
  // low-stock alerts for anything that crossed its threshold
  const ids = order.items.map((i) => i.productId).filter(Boolean) as string[];
  const low = await db.product.findMany({ where: { id: { in: ids }, trackStock: true } });
  for (const p of low) {
    if (p.stock <= p.lowStockThreshold) {
      await notifyMerchant(store, {
        kind: "low_stock",
        title: p.stock === 0 ? `${p.name} is sold out` : `Only ${p.stock} left of ${p.name}`,
        body: "Restock soon so buyers don't miss out.",
        link: `/dashboard/products/${p.id}`,
        whatsapp: true,
        dedupeMinutes: 720,
      });
    }
  }
}

/** Put stock back and reverse customer totals when an order is cancelled. */
export async function restockOrder(orderId: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    for (const it of order.items) {
      if (it.variantId) {
        const v = await tx.variant.updateMany({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } });
        if (v.count && it.productId) {
          const agg = await tx.variant.aggregate({ where: { productId: it.productId }, _sum: { stock: true } });
          await tx.product.update({ where: { id: it.productId }, data: { stock: agg._sum.stock ?? 0 } });
        }
      } else if (it.productId) {
        await tx.product.updateMany({ where: { id: it.productId, trackStock: true }, data: { stock: { increment: it.quantity } } });
      }
    }
    if (order.customerId) {
      await tx.customer.update({
        where: { id: order.customerId },
        data: { orderCount: { decrement: 1 }, totalSpent: { decrement: order.total } },
      });
    }
    if (order.couponCode) {
      await tx.coupon.updateMany({
        where: { storeId: order.storeId, code: order.couponCode, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }
  });
}

/**
 * Serializable transactions abort with P2034 when two buyers race for the same stock or coupon.
 * Re-running is the documented fix: the retry sees the winner's write and fails cleanly (e.g. "sold out").
 */
async function retrySerializable<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== "P2034" || i >= attempts) throw e;
      await new Promise((r) => setTimeout(r, 20 * i + Math.random() * 40));
    }
  }
}
