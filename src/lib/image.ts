import "server-only";
import sharp from "sharp";
import { ALLOWED_PHOTO_TYPES } from "@/lib/validation";

export class ImageValidationError extends Error {}

/**
 * Validates an uploaded image by decoding it (not trusting the declared MIME type),
 * applies EXIF orientation, then re-encodes it. Re-encoding drops ALL metadata
 * (EXIF incl. GPS, XMP, IPTC) because sharp only keeps metadata when
 * `.withMetadata()` is called.
 */
export async function sanitizeImage(input: Buffer, maxDimension = 2400) {
  let meta: sharp.Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
  } catch {
    throw new ImageValidationError("Het bestand is geen geldige afbeelding.");
  }
  const formatToMime: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
  const mime = meta.format ? formatToMime[meta.format] : undefined;
  if (!mime || !(ALLOWED_PHOTO_TYPES as readonly string[]).includes(mime)) {
    throw new ImageValidationError("Alleen JPG, PNG of WEBP is toegestaan.");
  }
  const output = await sharp(input, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize({ width: maxDimension, height: maxDimension, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
  return { buffer: output, contentType: "image/jpeg", extension: "jpg" };
}
