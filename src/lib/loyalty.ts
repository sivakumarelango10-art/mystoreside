import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { log } from "./log";
import { pointsFor, pointsValue } from "./loyalty-rules";

/** Adds a ledger entry and moves the balance, once. A repeat (same customer, order and reason) is a no-op. */
async function entry(storeId: string, customerId: string, orderId: string | null, delta: number, reason: string, note?: string) {
  if (!delta) return false;
  try {
    await db.$transaction([
      db.loyaltyEntry.create({ data: { storeId, customerId, orderId, delta, reason, note } }),
      db.customer.update({ where: { id: customerId }, data: { points: { increment: delta } } }),
    ]);
    return true;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return false;
    throw e;
  }
}

/**
 * Runs when an order is delivered: the buyer earns points on the goods (after discounts), and if they
 * used someone's referral code, that person earns the referral reward.
 */
export async function onOrderDelivered(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { store: true } });
  if (!order?.customerId) return;
  const s = order.store;
  if (s.loyaltyEnabled) {
    const pts = pointsFor(order.subtotal - order.discount, s.loyaltyEarnPer100);
    await entry(s.id, order.customerId, order.id, pts, "earn", `Order #${order.number}`);
  }
  if (s.referralEnabled && order.couponCode) {
    const coupon = await db.coupon.findUnique({ where: { storeId_code: { storeId: s.id, code: order.couponCode } } });
    if (coupon?.referrerId && coupon.referrerId !== order.customerId) {
      const referrer = await db.customer.findFirst({ where: { id: coupon.referrerId, storeId: s.id } });
      if (referrer) await entry(s.id, referrer.id, order.id, s.referralReward, "referral", `${order.customerName} ordered with your code`);
    }
  }
}

/** Runs when an order is cancelled or refunded: takes back whatever that order earned. */
export async function onOrderReversed(orderId: string) {
  const earned = await db.loyaltyEntry.findMany({ where: { orderId, reason: { in: ["earn", "referral"] } } });
  for (const e of earned) {
    // If some were already spent, take back only what's left; a balance never goes below zero.
    const c = await db.customer.findUnique({ where: { id: e.customerId }, select: { points: true } });
    const back = Math.min(e.delta, Math.max(0, c?.points ?? 0));
    const note = back < e.delta ? `Order cancelled or refunded (${e.delta - back} already spent)` : "Order cancelled or refunded";
    await entry(e.storeId, e.customerId, orderId, -back, `${e.reason}_revoke`, note).catch((err) => log("error", "loyalty revoke failed", { orderId, err }));
  }
}

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function codeSuffix(n = 5) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

/** Turns points into a one-time ₹ coupon that only this customer can use. Balance can't go negative. */
export async function redeemPoints(store: { id: string; loyaltyPointValue: number }, customerId: string, points: number) {
  const value = pointsValue(points, store.loyaltyPointValue);
  const code = `PTS-${codeSuffix(6)}`;
  return db.$transaction(async (tx) => {
    const took = await tx.customer.updateMany({ where: { id: customerId, storeId: store.id, points: { gte: points } }, data: { points: { decrement: points } } });
    if (!took.count) return null;
    await tx.loyaltyEntry.create({ data: { storeId: store.id, customerId, delta: -points, reason: "redeem", note: `Coupon ${code}` } });
    return tx.coupon.create({
      data: { storeId: store.id, code, type: "FLAT", value, usageLimit: 1, customerId, expiresAt: new Date(Date.now() + 180 * 86_400_000) },
    });
  });
}

/** The customer's own referral code: friends get a percent off a first order. Made once, then reused. */
export async function referralCodeFor(store: { id: string; referralPercent: number }, customer: { id: string; name: string }) {
  const existing = await db.coupon.findFirst({ where: { storeId: store.id, referrerId: customer.id } });
  if (existing) {
    if (existing.value !== store.referralPercent) return db.coupon.update({ where: { id: existing.id }, data: { value: store.referralPercent } });
    return existing;
  }
  const first = customer.name.split(/\s+/)[0]!.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8) || "FRIEND";
  for (let i = 0; i < 5; i++) {
    try {
      return await db.coupon.create({
        data: { storeId: store.id, code: `${first}-${codeSuffix(4)}`, type: "PERCENT", value: store.referralPercent, firstOrderOnly: true, referrerId: customer.id },
      });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new Error("Couldn't make a referral code");
}
