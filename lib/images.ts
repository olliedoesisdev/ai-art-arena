import sharp from "sharp";

/*
 * Every uploaded image is decoded and re-encoded on the server before it is
 * stored. That does three jobs:
 *   1. Strips EXIF/XMP/ICC metadata (GPS location, camera serials). sharp only
 *      keeps metadata when asked with withMetadata(), which we never call.
 *   2. Checks the real format from the file's bytes instead of trusting the
 *      browser-supplied MIME type or extension.
 *   3. Caps dimensions so stored files stay small and predictable.
 */

import { MAX_UPLOAD_BYTES } from "./image-limits";

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
// Refuse decompression bombs: 40 MP is well above any real photo upload.
const MAX_INPUT_PIXELS = 40_000_000;

export type ImageError = "MISSING" | "TOO_LARGE" | "UNSUPPORTED" | "UNREADABLE";

export const IMAGE_ERROR_MESSAGE: Record<ImageError, string> = {
  MISSING: "Choose an image to upload.",
  TOO_LARGE: "Images must be 4 MB or smaller.",
  UNSUPPORTED: "Upload a JPEG, PNG or WebP image.",
  UNREADABLE: "That file could not be read as an image.",
};

export type ProcessedImage =
  | { ok: true; data: Buffer; contentType: "image/webp"; width: number; height: number }
  | { ok: false; error: ImageError };

async function readUpload(file: FormDataEntryValue | null): Promise<{ ok: true; buffer: Buffer } | { ok: false; error: ImageError }> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "MISSING" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "TOO_LARGE" };
  return { ok: true, buffer: Buffer.from(await file.arrayBuffer()) };
}

async function transcode(
  file: FormDataEntryValue | null,
  transform: (image: sharp.Sharp) => sharp.Sharp,
): Promise<ProcessedImage> {
  const upload = await readUpload(file);
  if (!upload.ok) return upload;

  try {
    const image = sharp(upload.buffer, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
    const meta = await image.metadata();
    if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) return { ok: false, error: "UNSUPPORTED" };

    // rotate() with no argument applies the EXIF orientation before it is dropped.
    const { data, info } = await transform(image.rotate()).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });
    return { ok: true, data, contentType: "image/webp", width: info.width, height: info.height };
  } catch {
    return { ok: false, error: "UNREADABLE" };
  }
}

/** Contest entries: longest edge at most 2048 px, aspect ratio kept. */
export function processEntryImage(file: FormDataEntryValue | null): Promise<ProcessedImage> {
  return transcode(file, (image) =>
    image.resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true }),
  );
}

/** Avatars: 512 px square, centre-cropped. */
export function processAvatarImage(file: FormDataEntryValue | null): Promise<ProcessedImage> {
  return transcode(file, (image) => image.resize({ width: 512, height: 512, fit: "cover" }));
}
