import { product } from "@/config/product";

const MAX_EDGE = 1600;
const QUALITIES = [0.82, 0.72, 0.6, 0.5];

export type CompressError = "wrong_type" | "too_big" | "decode_failed";

/**
 * Resizes a photo to at most 1600px on its long edge and re-encodes it as WebP
 * in the browser, stepping quality down until it fits under the 4 MB limit.
 * EXIF orientation is applied and all other metadata (including GPS) is dropped.
 */
export async function compressPhoto(file: File): Promise<{ ok: true; blob: Blob } | { ok: false; error: CompressError }> {
  if (!(product.profile.photos.mimeTypes as readonly string[]).includes(file.type)) {
    return { ok: false, error: "wrong_type" };
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { ok: false, error: "decode_failed" };
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { ok: false, error: "decode_failed" };
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  for (const quality of QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    // Browsers that can't encode WebP fall back to PNG; the bucket only accepts WebP.
    if (!blob || blob.type !== "image/webp") return { ok: false, error: "decode_failed" };
    if (blob.size <= product.profile.photos.maxBytes) return { ok: true, blob };
  }
  return { ok: false, error: "too_big" };
}
