import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { SaleLike } from "./pricing";

/** Sales running right now for a store, read once per request. */
export const liveSales = cache(async (storeId: string): Promise<SaleLike[]> => {
  const now = new Date();
  return db.sale.findMany({ where: { storeId, active: true, startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } });
});

/** The live sale to advertise in the storefront's countdown bar, if any. */
export async function bannerSale(storeId: string) {
  const now = new Date();
  const s = await db.sale.findFirst({ where: { storeId, active: true, showBanner: true, startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } });
  if (!s) return null;
  const off = s.type === "PERCENT" ? `${s.value}% off` : `₹${Math.floor(s.value / 100)} off`;
  return { name: s.name, label: `${off}${s.scope === "ALL" ? " everything" : " selected items"}`, endsAt: s.endsAt.toISOString() };
}
