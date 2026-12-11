"use client";

/**
 * Shrinks a photo in the browser before upload. Phone photos are often 3-4 MB and
 * 4000px wide; storefronts never show them wider than ~1600px, so sending them as-is
 * makes every product page slow on mobile data. The server still checks the bytes.
 */
const MAX_EDGE = 1600;
const QUALITY = 0.82;
/** Already small enough: leave it alone rather than re-compress. */
const SKIP_UNDER_BYTES = 300 * 1024;

export async function prepImage(file: File): Promise<File> {
  // GIFs may be animated and SVGs aren't accepted; only re-encode still photos.
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || typeof createImageBitmap !== "function") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // the browser can't decode it; let the server decide
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= SKIP_UNDER_BYTES) {
    bitmap.close();
    return file;
  }
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", QUALITY));
  // Some browsers fall back to PNG for unsupported types; keep whichever is smaller.
  if (!blob || blob.size >= file.size) return file;
  const name = file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/webp" ? ".webp" : ".png");
  return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
}
