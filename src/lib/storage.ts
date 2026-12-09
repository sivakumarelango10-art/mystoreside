import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { del, put } from "@vercel/blob";
import path from "node:path";
import { randomToken } from "./crypto";
import { env } from "./env";
import { ApiError } from "./api";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
// 4 MB keeps uploads under Vercel's 4.5 MB request-body limit for serverless functions.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(0, 3).toString() === "GIF") return "image/gif";
  if (buf.subarray(4, 12).toString().startsWith("ftypavi")) return "image/avif";
  return null;
}

/**
 * Stores an image and returns its public URL.
 * With BLOB_READ_WRITE_TOKEN set (Vercel) it goes to Vercel Blob; otherwise to UPLOAD_DIR/<storeId>/ (served at /uploads/...).
 */
export async function saveImage(storeId: string, file: File) {
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Images must be 4 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !TYPES[type]) throw new ApiError(415, "Upload a JPG, PNG, WebP, GIF or AVIF image.");
  const name = `${Date.now().toString(36)}-${randomToken(8)}.${TYPES[type]}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`stores/${storeId}/${name}`, buf, { access: "public", contentType: type, cacheControlMaxAge: 31_536_000 });
    return blob.url;
  }
  const dir = path.resolve(env.uploadDir, storeId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${storeId}/${name}`;
}

/** Deletes a stored image if it belongs to this store. Missing files are ignored. */
export async function deleteImage(storeId: string, url: string) {
  try {
    if (url.startsWith("https://") && process.env.BLOB_READ_WRITE_TOKEN && url.includes(`/stores/${storeId}/`)) await del(url);
    else if (url.startsWith(`/uploads/${storeId}/`)) {
      const full = resolveUpload(url.slice("/uploads/".length).split("/"));
      if (full) await unlink(full);
    }
  } catch {
    // already gone
  }
}

export function resolveUpload(parts: string[]) {
  const root = path.resolve(env.uploadDir);
  const full = path.resolve(root, ...parts);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

export function contentTypeFor(file: string) {
  const ext = path.extname(file).slice(1).toLowerCase();
  return (
    { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml" }[ext] ??
    "application/octet-stream"
  );
}
