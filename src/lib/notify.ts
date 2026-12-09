import "server-only";
import type { Store } from "@prisma/client";
import { db } from "./db";
import { env } from "./env";

type Note = {
  kind: "order" | "low_stock" | "payment" | "system" | "review";
  title: string;
  body?: string;
  link?: string;
  whatsapp?: boolean;
  /** skip if an identical title was created within this many minutes */
  dedupeMinutes?: number;
};

/** In-app notification + optional WhatsApp Cloud API message to the merchant. */
export async function notifyMerchant(store: Pick<Store, "id" | "whatsapp" | "name">, note: Note) {
  try {
    if (note.dedupeMinutes) {
      const recent = await db.notification.findFirst({
        where: { storeId: store.id, title: note.title, createdAt: { gte: new Date(Date.now() - note.dedupeMinutes * 60_000) } },
      });
      if (recent) return;
    }
    await db.notification.create({
      data: { storeId: store.id, kind: note.kind, title: note.title, body: note.body, link: note.link },
    });
    if (note.whatsapp && store.whatsapp) {
      await sendWhatsApp(store.whatsapp, `*${store.name}* — ${note.title}${note.body ? `\n${note.body}` : ""}${note.link ? `\n${env.appUrl}${note.link}` : ""}`);
    }
  } catch (e) {
    console.error("[notify] failed", e);
  }
}

/**
 * Sends a free-form WhatsApp message through the Cloud API when configured.
 * Free-form messages only deliver inside a 24h customer-service window; for
 * production alerts register a template and switch the payload to `type: "template"`.
 */
export async function sendWhatsApp(phone: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = phone.length === 10 ? `91${phone}` : phone;
  if (!token || !phoneId) {
    if (!env.isProd) console.info(`[whatsapp:dev] to ${to}: ${text.replace(/\n/g, " | ")}`);
    return;
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text.slice(0, 4000) } }),
  });
  if (!res.ok) console.error("[whatsapp] send failed", res.status, await res.text().catch(() => ""));
}
