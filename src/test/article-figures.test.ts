import { describe, expect, it } from "vitest";

import { collectFigures, pruneFigures, type FigureImage } from "@/lib/article-figures";
import { jsonDeepEqual } from "@/lib/json-equal";

const image: FigureImage = {
  id: "11111111-1111-4111-8111-111111111111",
  storage_path: "2026/abc",
  widths: [480, 960],
  width: 1600,
  height: 900,
  alt_text: "A calm leaf",
};

function figure(imageId: string) {
  return {
    type: "figure",
    attrs: { imageId, storagePath: "2026/abc", widths: [480, 960], width: 1600, height: 900, alt: "A calm leaf", caption: "" },
  };
}

const paragraph = { type: "paragraph", content: [{ type: "text", text: "Hello." }] };

describe("pruneFigures", () => {
  it("keeps figures whose picture exists and drops missing ones", () => {
    const doc = {
      type: "doc",
      content: [paragraph, figure(image.id), figure("99999999-9999-4999-8999-999999999999"), paragraph],
    };
    const pruned = pruneFigures(doc, new Map([[image.id, image]])) as typeof doc;
    expect(collectFigures(pruned)).toHaveLength(1);
    expect(collectFigures(pruned)[0]!.imageId).toBe(image.id);
    expect(pruned.content).toHaveLength(3);
    expect(pruned.content[0]).toEqual(paragraph);
    expect(pruned.content[2]).toEqual(paragraph);
  });

  it("drops figures with an empty imageId", () => {
    const doc = { type: "doc", content: [figure("")] };
    const pruned = pruneFigures(doc, new Map([[image.id, image]])) as typeof doc;
    expect(pruned.content).toHaveLength(0);
  });

  it("leaves documents without figures untouched", () => {
    const doc = { type: "doc", content: [paragraph] };
    expect(pruneFigures(doc, new Map())).toEqual(doc);
  });
});

describe("jsonDeepEqual", () => {
  it("ignores key order (jsonb does not preserve it)", () => {
    expect(jsonDeepEqual({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toBe(true);
  });

  it("detects real differences", () => {
    expect(jsonDeepEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(jsonDeepEqual({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
    expect(jsonDeepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(jsonDeepEqual(null, {})).toBe(false);
  });
});
