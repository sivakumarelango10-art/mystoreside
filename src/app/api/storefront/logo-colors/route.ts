import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { z } from "zod";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { resolveUpload } from "@/lib/storage";
import { hexToHsl, paletteFromSwatches, rgbToHex } from "@/lib/theme/color";

/** Only this store's own uploads: local files, or its folder on Vercel Blob. Nothing else is fetched. */
async function loadOwnImage(storeId: string, url: string) {
  if (url.startsWith(`/uploads/${storeId}/`)) {
    const full = resolveUpload(url.slice("/uploads/".length).split("?")[0].split("/"));
    if (!full) throw new ApiError(400, "That image isn't in your media library.");
    return readFile(full);
  }
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new ApiError(400, "That image isn't in your media library.");
  }
  if (u.protocol !== "https:" || !u.hostname.endsWith(".public.blob.vercel-storage.com") || !u.pathname.startsWith(`/stores/${storeId}/`)) {
    throw new ApiError(400, "That image isn't in your media library.");
  }
  const res = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new ApiError(502, "Couldn't load the image. Try again.");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 8 * 1024 * 1024) throw new ApiError(413, "That image is too large to sample.");
  return buf;
}

/**
 * Samples the most common colours in the store's logo (or another of its images) and suggests a palette.
 * Transparent pixels are ignored; similar shades are grouped so one colour doesn't fill every slot.
 */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  await rateLimit(`logo-colors:${store.id}`, 30, 60 * 60_000);
  const { url } = await parseBody(req, z.object({ url: z.string().max(500).optional() }));
  const src = url || store.logoUrl;
  if (!src) throw new ApiError(400, "Add a logo in Settings first, or pick an image.");
  const input = await loadOwnImage(store.id, src);
  const { data, info } = await sharp(input, { limitInputPixels: 40_000_000 }).resize(64, 64, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < info.width * info.height * 4; i += 4) {
    if (data[i + 3] < 128) continue;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const k = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    k.n++; k.r += r; k.g += g; k.b += b;
    buckets.set(key, k);
  }
  const ranked = [...buckets.values()].map((k) => ({ hex: rgbToHex({ r: k.r / k.n, g: k.g / k.n, b: k.b / k.n }), n: k.n })).sort((a, b) => b.n - a.n);
  // Drop near-duplicates (same hue family and lightness).
  const swatches: string[] = [];
  for (const c of ranked) {
    const h = hexToHsl(c.hex);
    const dupe = swatches.some((s) => {
      const o = hexToHsl(s);
      return Math.abs(o.l - h.l) < 12 && (Math.min(Math.abs(o.h - h.h), 360 - Math.abs(o.h - h.h)) < 18 || (o.s < 12 && h.s < 12));
    });
    if (!dupe) swatches.push(c.hex);
    if (swatches.length === 6) break;
  }
  if (!swatches.length) throw new ApiError(422, "Couldn't find any colours in that image.");
  return ok({ swatches, palette: paletteFromSwatches(swatches) });
});
