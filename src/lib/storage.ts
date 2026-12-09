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
async function put_(storeId: string, buf: Buffer, type: string, ext: string) {
  const name = `${Date.now().toString(36)}-${randomToken(8)}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`stores/${storeId}/${name}`, buf, { access: "public", contentType: type, cacheControlMaxAge: 31_536_000 });
    return blob.url;
  }
  const dir = path.resolve(env.uploadDir, storeId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${storeId}/${name}`;
}

const VIDEO: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
function sniffVideo(buf: Buffer): string | null {
  if (buf.subarray(4, 8).toString() === "ftyp" && !buf.subarray(8, 12).toString().startsWith("avi")) return "video/mp4";
  if (buf.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "video/webm";
  return null;
}

/**
 * Copies a generated file (for example from AI Studio) into the store's own storage, since the
 * generator's links expire. Only https, size-capped, and the bytes must really be an image or video.
 */
export async function saveRemote(storeId: string, url: string, maxBytes = 80 * 1024 * 1024) {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new ApiError(502, "The generated file link wasn't secure.");
  const res = await fetch(u, { signal: AbortSignal.timeout(45_000), redirect: "follow" });
  if (!res.ok || !res.body) throw new ApiError(502, "Couldn't download the generated file.");
  if (Number(res.headers.get("content-length") ?? 0) > maxBytes) throw new ApiError(413, "The generated file is too large to keep.");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new ApiError(413, "The generated file is too large to keep.");
    chunks.push(Buffer.from(chunk));
  }
  const buf = Buffer.concat(chunks);
  const image = sniff(buf);
  const video = image ? null : sniffVideo(buf);
  const type = image ?? video;
  if (!type) throw new ApiError(415, "The generated file wasn't an image or video.");
  return { url: await put_(storeId, buf, type, image ? TYPES[image] : VIDEO[video!]), size, type };
}

export async function saveImage(storeId: string, file: File) {
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Images must be 4 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !TYPES[type]) throw new ApiError(415, "Upload a JPG, PNG, WebP, GIF or AVIF image.");
  return put_(storeId, buf, type, TYPES[type]);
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
    { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm" }[ext] ??
    "application/octet-stream"
  );
}
