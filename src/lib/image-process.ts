import { variantWidths } from "@/lib/media";

/**
 * Browser-only picture processing. createImageBitmap applies EXIF rotation;
 * re-encoding through a canvas drops every piece of metadata (GPS included).
 */

export const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const ACCEPT_ATTR = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
const WEBP_QUALITY = 0.8;

export class ImageProcessError extends Error {}

export type ProcessedImage = {
  width: number;
  height: number;
  widths: number[];
  bytes: number;
  variants: { width: number; height: number; blob: Blob }[];
};

export async function processImage(file: File): Promise<ProcessedImage> {
  if (file.size > MAX_INPUT_BYTES) {
    throw new ImageProcessError("This picture is larger than 25 MB. Please choose a smaller one.");
  }
  const name = file.name.toLowerCase();
  const isHeic = /heic|heif/.test(file.type) || /\.(heic|heif)$/.test(name);
  const known =
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    isHeic ||
    /\.(jpe?g|png|webp)$/.test(name);
  if (!known) {
    throw new ImageProcessError("Please choose a JPG, PNG, WebP or HEIC picture.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageProcessError(
      isHeic
        ? "This browser can't open HEIC pictures. Save it as JPG first, or try Safari."
        : "This picture couldn't be opened. Please try another file.",
    );
  }

  try {
    const variants: ProcessedImage["variants"] = [];
    for (const width of variantWidths(bitmap.width)) {
      const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new ImageProcessError("This browser couldn't prepare the picture.");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", WEBP_QUALITY),
      );
      if (!blob || blob.type !== "image/webp") {
        throw new ImageProcessError(
          "This browser can't save WebP pictures. Please try a recent Chrome, Firefox, Edge or Safari.",
        );
      }
      variants.push({ width, height, blob });
    }
    const largest = variants[variants.length - 1]!;
    return {
      width: largest.width,
      height: largest.height,
      widths: variants.map((v) => v.width),
      bytes: variants.reduce((sum, v) => sum + v.blob.size, 0),
      variants,
    };
  } finally {
    bitmap.close();
  }
}
