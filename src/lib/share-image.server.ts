import type { PublicImage } from "@/lib/public-types";
import { publicStorageBase } from "@/lib/media";

const checked = new Map<string, { width: number | null; expires: number }>();
/** Bound share images without native image libraries or changing stored content. */
export async function boundedShareImage(
  image: PublicImage | null,
  storageOrigin: string,
): Promise<PublicImage | null> {
  if (!image) return null;
  const key = `${storageOrigin}/${image.storage_path}`;
  const cached = checked.get(key);
  if (cached && cached.expires > Date.now()) return { ...image, share_width: cached.width };
  const widths = image.widths.filter((w) => w <= 1200).sort((a, b) => b - a);
  let width: number | null = null;
  for (const candidate of widths) {
    try {
      const response = await fetch(
        `${publicStorageBase(storageOrigin)}${image.storage_path}/${candidate}.webp`,
        { method: "HEAD", signal: AbortSignal.timeout(2000) },
      );
      const bytes = Number(response.headers.get("content-length"));
      if (response.ok && bytes > 0 && bytes < 300000) {
        width = candidate;
        break;
      }
    } catch {
      /* An unavailable or unbounded picture uses the local default. */
    }
  }
  if (checked.size > 200) checked.clear();
  checked.set(key, { width, expires: Date.now() + 3600000 });
  return { ...image, share_width: width };
}
