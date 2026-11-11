import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ArticleEditor, type EditorSnapshot } from "@/components/dashboard/article-editor";

vi.mock("@/components/dashboard/picture-picker", () => ({ PicturePicker: () => null }));

const docWithFigure = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Before the picture." }] },
    {
      type: "figure",
      attrs: {
        imageId: "11111111-1111-4111-8111-111111111111",
        storagePath: "2026/abc",
        widths: [480, 960],
        width: 1600,
        height: 900,
        alt: "A calm leaf",
        caption: "Leaf caption",
      },
    },
    { type: "paragraph", content: [{ type: "text", text: "After the picture." }] },
  ],
};

function figuresIn(json: Record<string, unknown>): number {
  let count = 0;
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const n = node as { type?: string; content?: unknown };
    if (n.type === "figure") count += 1;
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(json);
  return count;
}

describe("repro: deleting an inline picture", () => {
  afterEach(() => cleanup());

  it("fires onSnapshot with the figure removed", async () => {
    const snapshots: EditorSnapshot[] = [];
    render(
      <ArticleEditor
        content={docWithFigure as never}
        onSnapshot={(s) => snapshots.push(s)}
      />,
    );

    const remove = await screen.findByRole("button", { name: "Remove picture" });
    fireEvent.click(remove);

    await waitFor(() => {
      expect(snapshots.length).toBeGreaterThan(0);
    });
    const last = snapshots[snapshots.length - 1];
    console.log("snapshots:", snapshots.length);
    console.log("figures in last json:", figuresIn(last.json));
    console.log("figure in last html:", last.html.includes("<figure"));
    expect(figuresIn(last.json)).toBe(0);
    expect(last.html).not.toContain("<figure");
  });
});
