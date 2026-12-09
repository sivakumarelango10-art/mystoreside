import "server-only";
import type { Store } from "@prisma/client";
import { db } from "./db";
import { env } from "./env";
import { hmacHex, safeEqual } from "./crypto";
import { matchesAudience, type Audience } from "./segments";
import { PLANS, startOfMonth } from "./plans";
import { storeUrl } from "./storefront";

/** Unsubscribe links carry an HMAC of the subscriber id, so they can't be guessed or forged. */
export function unsubToken(subscriberId: string) {
  return hmacHex(env.appSecret, `unsub:${subscriberId}`).slice(0, 32);
}
export function checkUnsubToken(subscriberId: string, token: string) {
  return token.length === 32 && safeEqual(unsubToken(subscriberId), token);
}
export function unsubUrl(store: Pick<Store, "slug">, subscriberId: string) {
  return `${env.appUrl}/s/${store.slug}/unsubscribe?s=${encodeURIComponent(subscriberId)}&t=${unsubToken(subscriberId)}`;
}

/** Subscribed (never unsubscribed) people matching the audience, with their buying history attached. */
export async function resolveRecipients(storeId: string, audience: Audience) {
  const [subs, customers] = await Promise.all([
    db.subscriber.findMany({ where: { storeId, unsubscribedAt: null }, select: { id: true, email: true } }),
    db.customer.findMany({ where: { storeId, email: { not: null } }, select: { email: true, orderCount: true, totalSpent: true, lastOrderAt: true, city: true } }),
  ]);
  // One person can have ordered under several phone numbers; combine their history by email.
  const byEmail = new Map<string, { orderCount: number; totalSpent: number; lastOrderAt: Date | null; city: string | null }>();
  for (const c of customers) {
    const k = c.email!.trim().toLowerCase();
    const prev = byEmail.get(k);
    byEmail.set(k, prev
      ? { orderCount: prev.orderCount + c.orderCount, totalSpent: prev.totalSpent + c.totalSpent, lastOrderAt: [prev.lastOrderAt, c.lastOrderAt].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0] ?? null, city: prev.city ?? c.city }
      : { orderCount: c.orderCount, totalSpent: c.totalSpent, lastOrderAt: c.lastOrderAt, city: c.city });
  }
  const now = new Date();
  return subs.filter((s) => matchesAudience(byEmail.get(s.email.toLowerCase()) ?? null, audience, now));
}

export async function emailsLeftThisMonth(store: Pick<Store, "id" | "plan">) {
  const used = await db.campaignSend.count({ where: { campaign: { storeId: store.id }, status: { in: ["sent", "queued"] }, OR: [{ sentAt: { gte: startOfMonth() } }, { sentAt: null }] } });
  return Math.max(0, PLANS[store.plan].emailsPerMonth - used);
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * The merchant writes plain text (blank lines between paragraphs, links pasted as-is). We send it as
 * text plus a simple, escaped HTML version, with the store's name, a shop link and an unsubscribe link.
 */
export function renderCampaign(store: Pick<Store, "name" | "slug">, subject: string, body: string, unsubscribe: string) {
  const shop = storeUrl(store.slug);
  const named = store.name.endsWith(".") ? store.name : `${store.name}.`;
  const text = `${body.trim()}\n\nShop: ${shop}\n\n—\nYou're getting this because you subscribed to ${store.name}.\nUnsubscribe: ${unsubscribe}\n`;
  const paras = body.trim().split(/\n{2,}/).map((p) =>
    `<p style="margin:0 0 16px;line-height:1.6">${escapeHtml(p).replace(/\n/g, "<br>").replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#4338ca">$1</a>')}</p>`,
  ).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f8f8fb;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#12142b">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<div style="font-size:20px;font-weight:700;margin-bottom:24px">${escapeHtml(store.name)}</div>
<div style="background:#fff;border:1px solid #e2e4ee;border-radius:16px;padding:28px">${paras}
<a href="${shop}" style="display:inline-block;margin-top:8px;background:#12142b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">Visit the shop</a></div>
<p style="font-size:12px;color:#6b6f86;margin-top:20px;line-height:1.5">You're getting this because you subscribed to ${escapeHtml(named)} <a href="${unsubscribe}" style="color:#6b6f86">Unsubscribe</a></p>
</div></body></html>`;
  return { subject, text, html };
}
