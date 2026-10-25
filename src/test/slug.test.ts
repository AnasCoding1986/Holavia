import { describe, expect, it } from "vitest";

import { slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it("folds accents", () => {
    expect(slugify("Café déjà vu — année")).toBe("cafe-deja-vu-annee");
  });

  it("drops emoji and symbols", () => {
    expect(slugify("Sleep 😴 better! 100%")).toBe("sleep-better-100");
  });

  it("falls back to article when nothing usable remains", () => {
    expect(slugify("")).toBe("article");
    expect(slugify("😴✨***")).toBe("article");
  });

  it("collapses repeats and trims dashes", () => {
    expect(slugify("  A  Slow -- Morning  ")).toBe("a-slow-morning");
  });
});

describe("uniqueSlug", () => {
  it("keeps a free base slug", () => {
    expect(uniqueSlug("rest", ["other"])).toBe("rest");
  });

  it("adds -2, then -3 on conflict", () => {
    expect(uniqueSlug("rest", ["rest"])).toBe("rest-2");
    expect(uniqueSlug("rest", ["rest", "rest-2"])).toBe("rest-3");
  });
});
