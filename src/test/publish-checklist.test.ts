import { describe, expect, it } from "vitest";
import { picturesWithoutAlt, publishChecklist } from "@/lib/publish-checklist";

const base = {
  title: "Sleep",
  excerpt: "Calm",
  topicId: "t1",
  cover: { alt_text: "A bed" },
  bodyHtml: '<p>x</p><img src="/a.webp" alt="Tea">',
};

describe("publish checklist", () => {
  it("passes every item for a complete article", () => {
    expect(publishChecklist(base).every((i) => i.ok)).toBe(true);
  });
  it("flags a missing cover and its description", () => {
    const items = publishChecklist({ ...base, cover: null });
    expect(items.find((i) => i.id === "cover")?.ok).toBe(false);
    expect(items.find((i) => i.id === "cover-alt")?.ok).toBe(false);
  });
  it("counts body pictures with blank or missing alt", () => {
    expect(picturesWithoutAlt('<img src="a" alt=""><img src="b"><img alt="ok" src="c">')).toBe(2);
    const item = publishChecklist({ ...base, bodyHtml: '<img src="a" alt=" ">' }).find(
      (i) => i.id === "body-alt",
    );
    expect(item).toMatchObject({ ok: false, label: "1 picture needs a description" });
  });
});
