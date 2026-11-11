import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const FIGURE_ID = "11111111-1111-4111-8111-111111111111";

const fixtures = vi.hoisted(() => ({
  article: {
    id: "99999999-9999-4999-8999-999999999999",
    title: "Gentle mornings",
    slug: "gentle-mornings",
    topic_id: "22222222-2222-4222-8222-222222222222",
    excerpt: "Rest gently.",
    status: "draft",
    featured: false,
    published_at: null,
    created_at: "2026-10-01T00:00:00Z",
    updated_at: "2026-10-01T00:00:00Z",
    body_html:
      '<p>Before the picture.</p><figure><img src="/media/2026/abc/960.webp" alt="A calm leaf" loading="lazy" decoding="async" /></figure><p>After the picture.</p>',
    body_json: {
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
            caption: "",
          },
        },
        { type: "paragraph", content: [{ type: "text", text: "After the picture." }] },
      ],
    },
    body_text: "Before the picture. After the picture.",
    reading_time_minutes: 1,
    cover_image_id: null,
  },
  blocker: { status: "idle", reset: vi.fn(), proceed: vi.fn() },
  navigate: vi.fn(),
  save: vi.fn(async (_call: { data: { bodyJson: Record<string, unknown>; bodyHtml: string } }) => ({
    slug: "gentle-mornings",
    updated_at: "2026-10-01T00:01:00Z",
  })),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useLoaderData: () => ({ article: fixtures.article, topics: [], cover: null }),
    useSearch: () => ({ q: "", status: "all", topic: "", page: 1 }),
  }),
  useNavigate: () => fixtures.navigate,
  useBlocker: () => fixtures.blocker,
  Link: ({ children, ...props }: { children: React.ReactNode }) => <a {...props}>{children}</a>,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/articles.functions", () => ({
  getArticleFn: vi.fn(),
  listTopicsFn: async () => [],
  deleteArticleFn: vi.fn(),
  setArticleFeaturedFn: vi.fn(),
  setArticleStatusFn: vi.fn(),
  saveDraftFn: fixtures.save,
  updatePublishedFn: vi.fn(),
  createDraftFn: vi.fn(),
  listArticlesFn: vi.fn(),
}));
vi.mock("@/lib/images.functions", () => ({ getImageFn: vi.fn() }));
vi.mock("@/components/dashboard/picture-picker", () => ({ PicturePicker: () => null }));

import { Route as editorRoute } from "@/routes/dashboard/articles.$id";

function figuresIn(json: unknown): number {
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

describe("full editor page saves a deleted picture", () => {
  afterEach(() => {
    cleanup();
    fixtures.save.mockClear();
    window.localStorage.clear();
  });

  it("autosaves body_json without the figure after removal", async () => {
    const Component = editorRoute.options.component as React.ComponentType;
    render(<Component />);

    const remove = await screen.findByRole("button", { name: "Remove picture" });
    fireEvent.click(remove);

    await waitFor(
      () => {
        expect(fixtures.save).toHaveBeenCalled();
      },
      { timeout: 4000 },
    );

    const payload = fixtures.save.mock.calls.at(-1)?.[0] as {
      data: { bodyJson: Record<string, unknown>; bodyHtml: string };
    };
    console.log("save calls:", fixtures.save.mock.calls.length);
    console.log("figures in saved json:", figuresIn(payload.data.bodyJson));
    console.log("figure in saved html:", payload.data.bodyHtml.includes("<figure"));
    expect(figuresIn(payload.data.bodyJson)).toBe(0);
    expect(payload.data.bodyHtml).not.toContain("<figure");
  });
});
