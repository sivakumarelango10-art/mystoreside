"use client";

import { prepImage } from "./image-prep";

export class ClientApiError extends Error {
  constructor(public status: number, message: string, public data?: unknown) {
    super(message);
  }
}

/** JSON fetch helper for client components. Throws ClientApiError with the server's message. */
export async function api<T = unknown>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ClientApiError(res.status, (data as { error?: string }).error ?? "Request failed", data);
  return data as T;
}

export async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", await prepImage(file));
  const res = await fetch("/api/uploads", { method: "POST", body: fd, credentials: "same-origin" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ClientApiError(res.status, data.error ?? "Upload failed");
  return data.url as string;
}

/** "499.50" -> 49950; "" -> null */
export function rupeesToPaise(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** The current storefront's button colour, for third-party widgets such as Razorpay Checkout. */
export function storePrimaryColor(fallback = "#1C59EE") {
  const root = document.querySelector(".sf");
  const value = root ? getComputedStyle(root).getPropertyValue("--sf-primary").trim() : "";
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}
