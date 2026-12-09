import "server-only";
import { cache } from "react";
import { db } from "./db";
import { ApiError } from "./api";
import { env } from "./env";

export const getStoreBySlug = cache(async (slug: string) => {
  return db.store.findUnique({ where: { slug: slug.toLowerCase() } });
});

export async function apiPublicStore(slug: string) {
  const store = await getStoreBySlug(slug);
  if (!store || store.status !== "ACTIVE") throw new ApiError(404, "Store not found.");
  return store;
}

/** Public URL of a store (subdomain when ROOT_DOMAIN is a real domain, path otherwise). */
export function storeUrl(slug: string) {
  const root = env.rootDomain;
  if (root.startsWith("localhost")) return `${env.appUrl}/s/${slug}`;
  const proto = env.appUrl.startsWith("https") ? "https" : "http";
  return `${proto}://${slug}.${root}`;
}

export function publicPaymentInfo(store: {
  upiEnabled: boolean;
  upiId: string | null;
  codEnabled: boolean;
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  razorpayKeySecretEnc: string | null;
}) {
  return {
    upi: Boolean(store.upiEnabled && store.upiId),
    cod: store.codEnabled,
    razorpay: Boolean(store.razorpayEnabled && store.razorpayKeyId && store.razorpayKeySecretEnc),
  };
}
