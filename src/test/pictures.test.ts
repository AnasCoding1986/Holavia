import { describe, expect, it } from "vitest";

import { figureHtml, rebuildFigures } from "@/lib/article-figures";
import { findImageUsage } from "@/lib/image-usage";
import { resolveMediaHtml, resolveMediaUrl, variantWidths } from "@/lib/media";
import { sanitizeArticleHtml } from "@/lib/sanitize-article";

const ID = "3f2b8c1e-9a4d-4e2f-8b1a-2c3d4e5f6a7b";
const PATH = `2026/${ID}`;
const BASE = "https://abc.supabase.co";

describe("variantWidths", () => {
  it("keeps 480, 960 and 1600 for a large original", () => {
    expect(variantWidths(4032)).toEqual([480, 960, 1600]);
  });
  it("never upscales", () => {
    expect(variantWidths(1200)).toEqual([480, 960]);
    expect(variantWidths(960)).toEqual([480, 960]);
  });
  it("uses the original width when smaller than 480", () => {
    expect(variantWidths(300)).toEqual([300]);
  });
});

describe("/media/ resolver", () => {
  it("maps a /media/ path to the public storage URL", () => {
    expect(resolveMediaUrl(`/media/${PATH}/960.webp`, BASE)).toBe(
      `${BASE}/storage/v1/object/public/images/${PATH}/960.webp`,
    );
  });
  it("leaves other URLs alone", () => {
    expect(resolveMediaUrl("https://x.com/a.jpg", BASE)).toBe("https://x.com/a.jpg");
  });
  it("rewrites src and srcset inside HTML", () => {
    const out = resolveMediaHtml(
      `<img src="/media/${PATH}/960.webp" srcset="/media/${PATH}/480.webp 480w, /media/${PATH}/960.webp 960w">`,
      BASE,
    );
    expect(out).not.toContain('"/media/');
    expect(out).toContain(`${BASE}/storage/v1/object/public/images/${PATH}/480.webp 480w`);
  });
});

describe("sanitizer and pictures", () => {
  it("rejects an external img src", () => {
    expect(sanitizeArticleHtml('<p>a</p><img src="https://evil.com/x.webp" alt="x" />')).toBe(
      "<p>a</p>",
    );
    expect(sanitizeArticleHtml('<img src="//evil.com/x.webp" alt="x" />')).toBe("");
  });
  it("rejects a srcset with an external entry", () => {
    const html = `<img src="/media/${PATH}/480.webp" srcset="https://evil.com/a.webp 480w" alt="x" />`;
    const out = sanitizeArticleHtml(html);
    expect(out).not.toContain("evil.com");
    expect(out).not.toContain("srcset");
  });
  it("accepts a /media/ figure with srcset", () => {
    const html = figureHtml(
      { id: ID, storage_path: PATH, widths: [480, 960], width: 960, height: 640, alt_text: "Oats" },
      "",
      "Breakfast",
    );
    const out = sanitizeArticleHtml(html);
    expect(out).toContain(`srcset="/media/${PATH}/480.webp 480w, /media/${PATH}/960.webp 960w"`);
    expect(out).toContain('alt="Oats"');
    expect(out).toContain("<figcaption>Breakfast</figcaption>");
  });
  it("rebuilds figures from the database, ignoring browser markup", () => {
    const json = {
      type: "doc",
      content: [{ type: "figure", attrs: { imageId: ID, alt: "A", caption: "" } }],
    };
    const images = new Map([
      [ID, { id: ID, storage_path: PATH, widths: [480], width: 480, height: 320, alt_text: "" }],
    ]);
    const out = rebuildFigures('<figure><img src="https://evil.com/x.png"></figure>', json, images);
    expect(out).toContain(`/media/${PATH}/480.webp`);
    expect(out).not.toContain("evil.com");
  });
});

describe("findImageUsage", () => {
  const image = { id: ID, storage_path: PATH };
  it("blocks deletion of a cover picture", () => {
    const uses = findImageUsage(
      image,
      [{ id: "a1", title: "Sleep", cover_image_id: ID, body_html: "" }],
      null,
    );
    expect(uses).toHaveLength(1);
    expect(uses[0]!.href).toBe("/dashboard/articles/a1");
  });
  it("finds inline pictures and settings use", () => {
    const uses = findImageUsage(
      image,
      [
        {
          id: "a2",
          title: "Food",
          cover_image_id: null,
          body_html: `<img src="/media/${PATH}/480.webp">`,
        },
      ],
      { profile_image_id: ID, default_share_image_id: null },
    );
    expect(uses.map((u) => u.href)).toEqual(["/dashboard/articles/a2", "/dashboard/settings"]);
  });
  it("allows deletion of an unused picture", () => {
    expect(
      findImageUsage(
        image,
        [{ id: "a3", title: "Mind", cover_image_id: null, body_html: "<p>x</p>" }],
        {
          profile_image_id: null,
          default_share_image_id: null,
        },
      ),
    ).toEqual([]);
  });
});
