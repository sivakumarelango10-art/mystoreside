import "server-only";
import type { EventType } from "@prisma/client";
import { db } from "./db";

export function channelFromReferrer(ref: string | null | undefined, utm?: string | null) {
  const s = `${utm ?? ""} ${ref ?? ""}`.toLowerCase();
  if (s.includes("instagram") || /\big\b/.test(s)) return "instagram";
  if (s.includes("whatsapp") || s.includes("wa.me") || /\bwa\b/.test(s)) return "whatsapp";
  if (s.includes("facebook") || /\bfb\b/.test(s)) return "facebook";
  if (s.includes("google")) return "google";
  if (!s.trim()) return "direct";
  return "other";
}

export async function recordEvent(storeId: string, type: EventType, visitorId: string, extra: { productId?: string; source?: string } = {}) {
  await db.storeEvent.create({
    data: { storeId, type, visitorId: visitorId.slice(0, 64), productId: extra.productId, source: extra.source ?? "direct" },
  });
  if (type === "PRODUCT_VIEW" && extra.productId) {
    await db.product.updateMany({ where: { id: extra.productId, storeId }, data: { views: { increment: 1 } } });
  }
}

export async function storeAnalytics(storeId: string, days: number) {
  const since = new Date(Date.now() - days * 86400_000);
  const [orders, events, topItems] = await Promise.all([
    db.order.findMany({
      where: { storeId, createdAt: { gte: since }, status: { not: "CANCELLED" } },
      select: { total: true, createdAt: true, source: true, customerName: true, phone: true },
    }),
    db.storeEvent.groupBy({
      by: ["type"],
      where: { storeId, createdAt: { gte: since } },
      _count: { _all: true },
    }),
    db.orderItem.groupBy({
      by: ["productId", "name"],
      where: { order: { storeId, createdAt: { gte: since }, status: { not: "CANCELLED" } } },
      _sum: { quantity: true, price: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);
  const visitorsRows = await db.storeEvent.findMany({
    where: { storeId, type: "VISIT", createdAt: { gte: since } },
    distinct: ["visitorId"],
    select: { visitorId: true },
  });

  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const count = (t: EventType) => events.find((e) => e.type === t)?._count._all ?? 0;
  const visitors = visitorsRows.length;

  // daily series in IST
  const series: { date: string; revenue: number; orders: number }[] = [];
  const fmt = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
  for (let i = days - 1; i >= 0; i--) {
    series.push({ date: fmt(new Date(Date.now() - i * 86400_000)), revenue: 0, orders: 0 });
  }
  const idx = new Map(series.map((s, i) => [s.date, i]));
  for (const o of orders) {
    const i = idx.get(fmt(o.createdAt));
    if (i !== undefined) {
      series[i].revenue += o.total;
      series[i].orders += 1;
    }
  }

  const channels = new Map<string, number>();
  for (const o of orders) channels.set(o.source ?? "direct", (channels.get(o.source ?? "direct") ?? 0) + o.total);

  const buyers = new Map<string, { name: string; phone: string; total: number; orders: number }>();
  for (const o of orders) {
    const b = buyers.get(o.phone) ?? { name: o.customerName, phone: o.phone, total: 0, orders: 0 };
    b.total += o.total;
    b.orders += 1;
    buyers.set(o.phone, b);
  }

  return {
    revenue,
    orders: orders.length,
    aov: orders.length ? Math.round(revenue / orders.length / 100) * 100 : 0,
    visitors,
    conversion: visitors ? (orders.length / visitors) * 100 : 0,
    funnel: [
      { label: "Store visits", value: count("VISIT") },
      { label: "Product views", value: count("PRODUCT_VIEW") },
      { label: "Added to cart", value: count("ADD_TO_CART") },
      { label: "Reached checkout", value: count("CHECKOUT_START") },
      { label: "Ordered", value: orders.length },
    ],
    series,
    channels: [...channels.entries()].map(([name, value]) => ({ name: CHANNEL_LABEL[name] ?? name.charAt(0).toUpperCase() + name.slice(1), value })).sort((a, b) => b.value - a.value),
    topProducts: topItems.map((t) => ({ productId: t.productId, name: t.name, quantity: t._sum.quantity ?? 0 })),
    topBuyers: [...buyers.values()].sort((a, b) => b.total - a.total).slice(0, 5),
  };
}

const CHANNEL_LABEL: Record<string, string> = { instagram: "Instagram", whatsapp: "WhatsApp", facebook: "Facebook", google: "Google", direct: "Direct", youtube: "YouTube" };
