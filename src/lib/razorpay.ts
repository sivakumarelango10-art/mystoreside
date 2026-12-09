import "server-only";
import type { Store } from "@prisma/client";
import { decrypt, hmacHex, safeEqual } from "./crypto";
import { ApiError } from "./api";

function creds(store: Store) {
  const secret = decrypt(store.razorpayKeySecretEnc);
  if (!store.razorpayKeyId || !secret) throw new ApiError(400, "Online payments are not set up for this store.");
  return { keyId: store.razorpayKeyId, secret };
}

/** Creates a Razorpay order for an existing StoreHub order. Amount is in paise. */
export async function createRazorpayOrder(store: Store, amount: number, receipt: string) {
  const { keyId, secret } = creds(store);
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount, currency: "INR", receipt: receipt.slice(0, 40), payment_capture: 1 }),
  });
  if (!res.ok) {
    console.error("[razorpay] order create failed", res.status, await res.text().catch(() => ""));
    throw new ApiError(502, "Could not start the online payment. Try UPI or COD instead.");
  }
  const data = (await res.json()) as { id: string };
  return { razorpayOrderId: data.id, keyId };
}

export function verifyCheckoutSignature(store: Store, razorpayOrderId: string, paymentId: string, signature: string) {
  const { secret } = creds(store);
  return safeEqual(hmacHex(secret, `${razorpayOrderId}|${paymentId}`), signature);
}

export function verifyWebhookSignature(store: Store, rawBody: string, signature: string) {
  const secret = decrypt(store.razorpayWebhookSecEnc);
  if (!secret) return false;
  return safeEqual(hmacHex(secret, rawBody), signature);
}
