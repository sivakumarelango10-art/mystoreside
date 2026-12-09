import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { platformMonthlyCapUsd, studioCreds, verifyKeys } from "@/lib/higgsfield";

/** Whether AI Studio is ready, and with whose keys. The secret itself is never returned. */
export const GET = route(async () => {
  const { store } = await apiStore();
  const creds = studioCreds(store);
  return ok({
    configured: Boolean(creds),
    source: creds?.source ?? null,
    keyIdHint: store.higgsfieldKeyId ? `${store.higgsfieldKeyId.slice(0, 4)}…${store.higgsfieldKeyId.slice(-4)}` : null,
    platformCapUsd: creds?.source === "platform" ? platformMonthlyCapUsd() : null,
  });
});

const schema = z.object({
  keyId: z.string().trim().min(8, "Paste the full key ID").max(200),
  secret: z.string().trim().min(8, "Paste the full key secret").max(400),
});

/** Saves the merchant's own Higgsfield keys after checking them (a free estimate call). */
export const PUT = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`hf-keys:${store.id}`, 10, 60 * 60_000);
  const { keyId, secret } = await parseBody(req, schema);
  await verifyKeys(keyId, secret);
  await db.store.update({ where: { id: store.id }, data: { higgsfieldKeyId: keyId, higgsfieldSecretEnc: encrypt(secret) } });
  return ok({ configured: true, source: "store" });
});

export const DELETE = route(async () => {
  const { store } = await apiStore();
  await db.store.update({ where: { id: store.id }, data: { higgsfieldKeyId: null, higgsfieldSecretEnc: null } });
  return ok({ removed: true });
});
