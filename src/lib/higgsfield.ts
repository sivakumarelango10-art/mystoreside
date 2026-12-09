import "server-only";
import type { Store } from "@prisma/client";
import { decrypt } from "./crypto";
import { ApiError } from "./api";
import { withBreaker } from "./breaker";

/**
 * Higgsfield (https://api.higgsfield.ai) for AI Studio. Server-only: credentials never reach the browser.
 * Jobs are queued: submit returns a request id, then we poll its status until it finishes.
 */

const BASE = "https://api.higgsfield.ai";

export const STUDIO_MODELS = {
  image: { path: "higgsfield-ai/soul/v2/standard", kind: "IMAGE", label: "Image (Soul)" },
  video: { path: "wan/v2.6/text-to-video", kind: "VIDEO", label: "Video from text (Wan 2.6)" },
  animate: { path: "wan/v2.6/image-to-video", kind: "VIDEO", label: "Animate an image (Wan 2.6)" },
} as const;
export type StudioModel = keyof typeof STUDIO_MODELS;

export type HfCreds = { keyId: string; secret: string; source: "store" | "platform" };

/** The store's own keys win; platform keys (env) are a fallback for paid plans only. */
export function studioCreds(store: Pick<Store, "plan" | "higgsfieldKeyId" | "higgsfieldSecretEnc">): HfCreds | null {
  const secret = decrypt(store.higgsfieldSecretEnc);
  if (store.higgsfieldKeyId && secret) return { keyId: store.higgsfieldKeyId, secret, source: "store" };
  const id = process.env.HIGGSFIELD_KEY_ID;
  const sec = process.env.HIGGSFIELD_KEY_SECRET;
  if (id && sec && store.plan !== "FREE") return { keyId: id, secret: sec, source: "platform" };
  return null;
}

/** Spending cap per store per calendar month when the platform's keys are used, in US dollars. */
export function platformMonthlyCapUsd() {
  const n = Number(process.env.HIGGSFIELD_MONTHLY_USD_PER_STORE ?? 5);
  return Number.isFinite(n) && n >= 0 ? n : 5;
}

export class HiggsfieldError extends ApiError {}

function call<T>(creds: Pick<HfCreds, "keyId" | "secret">, method: "GET" | "POST", path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  // Only provider outages (5xx, timeouts) trip the breaker; bad keys or prompts don't.
  return withBreaker("higgsfield", "Higgsfield", () => rawCall<T>(creds, method, path, body, idempotencyKey), { isFailure: (e) => !(e instanceof ApiError) || e.status >= 502 });
}

async function rawCall<T>(creds: Pick<HfCreds, "keyId" | "secret">, method: "GET" | "POST", path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/${path}`, {
      method,
      headers: {
        Authorization: `Key ${creds.keyId}:${creds.secret}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch {
    throw new HiggsfieldError(502, "Couldn't reach Higgsfield. Try again in a moment.");
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (res.ok) return data as T;
  // Never echo the provider's raw error back: it can include request details.
  if (res.status === 401 || res.status === 403) throw new HiggsfieldError(401, "Higgsfield rejected these API keys. Check the key ID and secret.");
  if (res.status === 402) throw new HiggsfieldError(402, "Your Higgsfield account is out of credits. Top up at higgsfield.ai, then try again.");
  if (res.status === 429) {
    const wait = Number(res.headers.get("retry-after"));
    throw new HiggsfieldError(429, `Higgsfield is busy with your other jobs. Try again${wait ? ` in ${Math.ceil(wait)} seconds` : " shortly"}.`);
  }
  if (res.status === 422 || res.status === 400) throw new HiggsfieldError(422, "Higgsfield couldn't use those settings. Try a different prompt or size.");
  throw new HiggsfieldError(502, "Higgsfield had a problem. Try again in a moment.");
}

export type HfStatus = "queued" | "in_progress" | "completed" | "failed" | "nsfw" | "canceled";
export const TERMINAL: HfStatus[] = ["completed", "failed", "nsfw", "canceled"];

type StatusBody = { status?: string; request_id?: string; images?: { url?: string }[]; video?: { url?: string }; error?: unknown };

/** Estimated price for a job, in millionths of a dollar. Null if Higgsfield gives no estimate. */
export async function estimate(creds: HfCreds, model: StudioModel, input: Record<string, unknown>): Promise<number | null> {
  const r = await call<{ usd?: string | number }>(creds, "POST", `estimate/${STUDIO_MODELS[model].path}`, input);
  const usd = Number(r.usd);
  return Number.isFinite(usd) && usd >= 0 ? Math.round(usd * 1_000_000) : null;
}

export async function submit(creds: HfCreds, model: StudioModel, input: Record<string, unknown>, idempotencyKey: string) {
  const r = await call<{ request_id?: string; status?: string }>(creds, "POST", STUDIO_MODELS[model].path, input, idempotencyKey);
  if (!r.request_id) throw new HiggsfieldError(502, "Higgsfield didn't accept the job. Try again.");
  return { requestId: r.request_id, status: (r.status as HfStatus) ?? "queued" };
}

export async function status(creds: HfCreds, requestId: string) {
  if (!/^[\w-]{6,80}$/.test(requestId)) throw new HiggsfieldError(400, "Bad request id");
  const r = await call<StatusBody>(creds, "GET", `requests/${requestId}/status`);
  const s = (r.status ?? "queued") as HfStatus;
  const urls = [r.video?.url, ...(r.images ?? []).map((i) => i.url)].filter((u): u is string => typeof u === "string" && u.startsWith("https://"));
  return { status: s, urls };
}

export async function cancel(creds: HfCreds, requestId: string) {
  if (!/^[\w-]{6,80}$/.test(requestId)) throw new HiggsfieldError(400, "Bad request id");
  await call(creds, "POST", `requests/${requestId}/cancel`);
}

/** Validates keys without spending anything: an estimate is free. */
export async function verifyKeys(keyId: string, secret: string) {
  await estimate({ keyId, secret, source: "store" }, "image", { prompt: "test", aspect_ratio: "1:1", resolution: "720p" });
}
