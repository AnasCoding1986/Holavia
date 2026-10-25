import { describe, expect, it } from "vitest";

import { countWords, readingTimeMinutes } from "@/lib/reading-time";

const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

describe("countWords", () => {
  it("counts words across whitespace", () => {
    expect(countWords(" one  two\nthree ")).toBe(3);
    expect(countWords("")).toBe(0);
  });
});

describe("readingTimeMinutes", () => {
  it("rounds up at 200 words per minute", () => {
    expect(readingTimeMinutes(words(200))).toBe(1);
    expect(readingTimeMinutes(words(201))).toBe(2);
    expect(readingTimeMinutes(words(400))).toBe(2);
    expect(readingTimeMinutes(words(401))).toBe(3);
  });

  it("never goes below one minute", () => {
    expect(readingTimeMinutes("")).toBe(1);
    expect(readingTimeMinutes("short")).toBe(1);
  });
});
