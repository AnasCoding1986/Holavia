import { defaultWidth, mediaPath, mediaSrcset } from "@/lib/media";

/**
 * Server-side figure building. The browser only says "image X with this
 * alt and caption goes here"; paths, srcset and sizes come from the images
 * table, never from browser HTML.
 */

export type FigureRef = { imageId: string; alt: string; caption: string };

export type FigureImage = {
  id: string;
  storage_path: string;
  widths: number[];
  width: number | null;
  height: number | null;
  alt_text: string;
};

export const ARTICLE_IMAGE_SIZES = "(min-width: 768px) 65ch, 100vw";

/** Figure nodes from TipTap JSON, in document order. */
export function collectFigures(json: unknown): FigureRef[] {
  const out: FigureRef[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const n = node as { type?: unknown; attrs?: Record<string, unknown>; content?: unknown };
    if (n.type === "figure") {
      const id = n.attrs?.["imageId"];
      if (typeof id === "string" && id) {
        out.push({
          imageId: id,
          alt: typeof n.attrs?.["alt"] === "string" ? (n.attrs["alt"] as string) : "",
          caption: typeof n.attrs?.["caption"] === "string" ? (n.attrs["caption"] as string) : "",
        });
      }
    }
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(json);
  return out;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function figureHtml(image: FigureImage, alt: string, caption: string): string {
  const altText = alt.trim() || image.alt_text;
  const size =
    image.width && image.height ? ` width="${image.width}" height="${image.height}"` : "";
  const img =
    `<img src="${mediaPath(image.storage_path, defaultWidth(image.widths))}"` +
    ` srcset="${mediaSrcset(image.storage_path, image.widths)}"` +
    ` sizes="${ARTICLE_IMAGE_SIZES}"${size} alt="${esc(altText)}" loading="lazy" decoding="async" />`;
  const cap = caption.trim() ? `<figcaption>${esc(caption.trim())}</figcaption>` : "";
  return `<figure>${img}${cap}</figure>`;
}

/**
 * Removes figure nodes whose picture is missing from the images table, so the
 * stored body_json always matches the rebuilt body_html. Without this, a
 * figure could vanish from the public page but stay in the editor data and
 * reappear on the next load.
 */
export function pruneFigures(json: unknown, images: Map<string, FigureImage>): unknown {
  const walk = (node: unknown): unknown => {
    if (!node || typeof node !== "object") return node;
    const n = node as { type?: unknown; attrs?: Record<string, unknown>; content?: unknown };
    if (n.type === "figure") {
      const id = n.attrs?.["imageId"];
      return typeof id === "string" && images.has(id) ? node : null;
    }
    if (Array.isArray(n.content)) {
      return { ...n, content: n.content.map(walk).filter((child) => child !== null) };
    }
    return node;
  };
  return walk(json);
}

/**
 * Replaces each <figure> in the editor HTML, in order, with the server-built
 * figure for the matching JSON node. Unknown pictures are dropped.
 */
export function rebuildFigures(
  html: string,
  json: unknown,
  images: Map<string, FigureImage>,
): string {
  const refs = collectFigures(json);
  let i = 0;
  return html.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi, () => {
    const ref = refs[i++];
    const image = ref ? images.get(ref.imageId) : undefined;
    return ref && image ? figureHtml(image, ref.alt, ref.caption) : "";
  });
}
