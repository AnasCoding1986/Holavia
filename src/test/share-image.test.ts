import { afterEach, describe, expect, it, vi } from "vitest";
import { boundedShareImage } from "@/lib/share-image.server";
import { shareImage } from "@/lib/public-seo";

afterEach(() => vi.unstubAllGlobals());
describe("bounded share pictures", () => {
  it("uses a 960px variant below 300 KB rather than an oversized image", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response(null, { headers: { "content-length": "299999" } }));
    vi.stubGlobal("fetch", fetcher);
    const image = {
      storage_path: "2026/size-test",
      widths: [480, 960, 1600],
      width: 1600,
      height: 1000,
      alt_text: "Leaves",
    };
    const bounded = await boundedShareImage(image, "https://storage.example");
    expect(bounded?.share_width).toBe(960);
    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "https://storage.example/storage/v1/object/public/images/2026/size-test/960.webp",
    );
    expect(shareImage("https://holavia.example", bounded).width).toBe(960);
  });
  it("rejects a 300 KB picture and falls back when no bounded variant exists", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { headers: { "content-length": "300000" } })),
    );
    const bounded = await boundedShareImage(
      {
        storage_path: "2026/oversize-test",
        widths: [960],
        width: 960,
        height: 640,
        alt_text: "Leaves",
      },
      "https://storage.example",
    );
    expect(bounded?.share_width).toBeNull();
    expect(shareImage("https://holavia.example", bounded).url).toBe(
      "https://holavia.example/og-default.png",
    );
  });
});
