import { Zip, ZipPassThrough } from "fflate";

import { BACKUP_FORMAT_VERSION } from "@/lib/backup-schema";
import { mediaPath, resolveMediaUrl } from "@/lib/media";

type Exported = {
  site_settings: unknown[];
  topics: unknown[];
  pages: unknown[];
  images: { storage_path: string; widths: number[] }[];
  articles: unknown[];
};

/** Backup JSON: every row, plus each picture's public variant URLs. */
export function buildBackup(data: Exported, now = new Date()) {
  return {
    format_version: BACKUP_FORMAT_VERSION,
    exported_at: now.toISOString(),
    site_settings: data.site_settings,
    topics: data.topics,
    pages: data.pages,
    images: data.images.map((image) => ({
      ...image,
      urls: image.widths.map((w) => resolveMediaUrl(mediaPath(image.storage_path, w))),
    })),
    articles: data.articles,
  };
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Streams every picture variant into a ZIP (stored, not recompressed: WebP is
 * already compressed). Four downloads at a time; each file is pushed to the
 * zip as soon as it arrives, so the page never freezes.
 */
export async function zipPictures(
  images: { storage_path: string; widths: number[] }[],
  onProgress: (done: number, total: number) => void,
): Promise<{ blob: Blob; failed: string[] }> {
  const files = images.flatMap((image) =>
    image.widths.map((w) => ({
      path: `${image.storage_path}/${w}.webp`,
      url: resolveMediaUrl(mediaPath(image.storage_path, w)),
    })),
  );
  const parts: BlobPart[] = [];
  const failed: string[] = [];
  let zipError: Error | null = null;
  const finished = new Promise<void>((resolve, reject) => {
    const zip = new Zip((error, chunk, final) => {
      if (error) {
        zipError = error;
        reject(error);
        return;
      }
      parts.push(chunk as Uint8Array<ArrayBuffer>);
      if (final) resolve();
    });
    void (async () => {
      let done = 0;
      let next = 0;
      async function worker() {
        while (next < files.length && !zipError) {
          const file = files[next++]!;
          try {
            const response = await fetch(file.url);
            if (!response.ok) throw new Error(String(response.status));
            const bytes = new Uint8Array(await response.arrayBuffer());
            const entry = new ZipPassThrough(file.path);
            zip.add(entry);
            entry.push(bytes, true);
          } catch {
            failed.push(file.path);
          }
          done += 1;
          onProgress(done, files.length);
        }
      }
      await Promise.all([worker(), worker(), worker(), worker()]);
      zip.end();
    })();
  });
  onProgress(0, files.length);
  await finished;
  return { blob: new Blob(parts, { type: "application/zip" }), failed };
}
