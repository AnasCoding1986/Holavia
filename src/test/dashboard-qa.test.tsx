import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixtures = vi.hoisted(() => ({
  article: {
    id: "11111111-1111-4111-8111-111111111111", title: "Sleep notes", slug: "sleep-notes",
    topic_id: "22222222-2222-4222-8222-222222222222", excerpt: "Rest gently.",
    status: "published", featured: false, published_at: "2026-10-01T00:00:00Z",
    updated_at: "2026-10-01T00:00:00Z", body_html: "<p>Original</p>",
    body_json: { type: "doc", content: [] }, body_text: "Original", reading_time_minutes: 1,
  },
  blocker: { status: "idle", reset: vi.fn(), proceed: vi.fn() },
  navigate: vi.fn(), feature: vi.fn(), status: vi.fn(), save: vi.fn(), create: vi.fn(),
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
  getArticleFn: vi.fn(), listTopicsFn: async () => [], deleteArticleFn: vi.fn(),
  setArticleFeaturedFn: fixtures.feature, setArticleStatusFn: fixtures.status,
  saveDraftFn: fixtures.save, updatePublishedFn: vi.fn(), createDraftFn: fixtures.create,
  listArticlesFn: async () => ({ rows: [fixtures.article], total: 1, pageSize: 20 }),
}));
vi.mock("@/lib/images.functions", () => ({ getImageFn: vi.fn() }));
vi.mock("@/components/dashboard/picture-picker", () => ({ PicturePicker: () => null }));
vi.mock("@/components/dashboard/article-editor", () => ({ ArticleEditor: () => null }));

import { Route as editorRoute } from "@/routes/dashboard/articles.$id";
import { Route as listRoute } from "@/routes/dashboard/articles.index";

function showEditor() {
  const Component = editorRoute.options.component;
  if (typeof Component !== "function") throw new Error("Editor component missing");
  return render(<Component />);
}
function showList() {
  const Component = listRoute.options.component;
  if (typeof Component !== "function") throw new Error("List component missing");
  return render(<QueryClientProvider client={new QueryClient()}><Component /></QueryClientProvider>);
}

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  fixtures.article.status = "published";
  fixtures.article.featured = false;
  fixtures.blocker.status = "idle";
  fixtures.feature.mockResolvedValue({ ok: true });
  fixtures.status.mockResolvedValue({ status: "draft" });
});

describe("dashboard QA interactions", () => {
  it("editor Feature and Unfeature use the same action with opposite values", async () => {
    showEditor();
    fireEvent.click(screen.getByRole("button", { name: "Feature", exact: true }));
    await waitFor(() => expect(fixtures.feature).toHaveBeenCalledWith({ data: { id: fixtures.article.id, featured: true } }));
    fireEvent.click(await screen.findByRole("button", { name: "Unfeature" }));
    await waitFor(() => expect(fixtures.feature).toHaveBeenLastCalledWith({ data: { id: fixtures.article.id, featured: false } }));
  });

  it("cancelling a leave warning preserves unpublished edits", () => {
    const view = showEditor();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Edited title" } });
    fixtures.blocker.status = "blocked";
    view.rerender(<editorRoute.options.component />);
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(fixtures.blocker.reset).toHaveBeenCalled();
    fixtures.blocker.status = "idle";
    view.rerender(<editorRoute.options.component />);
    expect(screen.getByLabelText("Title")).toHaveValue("Edited title");
    expect(screen.getByRole("status")).toHaveTextContent("Unpublished changes");
  });

  it("Escape closes the editor preview and returns focus", () => {
    showEditor();
    const previewButton = screen.getByRole("button", { name: "Preview", exact: true });
    fireEvent.click(previewButton);
    expect(screen.getByRole("dialog", { name: "Article preview" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Article preview" })).not.toBeInTheDocument();
    expect(previewButton).toHaveFocus();
  });

  it("an older draft save cannot mark newer edits saved", async () => {
    fixtures.article.status = "draft";
    let complete: ((row: { slug: string; updated_at: string }) => void) | undefined;
    fixtures.save.mockImplementation(() => new Promise((resolve) => { complete = resolve; }));
    showEditor();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "First edit" } });
    await waitFor(() => expect(fixtures.save).toHaveBeenCalled(), { timeout: 2500 });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Newer edit" } });
    complete?.({ slug: "first-edit", updated_at: "2026-10-29T00:00:00Z" });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Unpublished changes"));
    expect(screen.getByLabelText("Title")).toHaveValue("Newer edit");
  });

  it("new article immediately replaces the list with loading state", async () => {
    fixtures.create.mockImplementation(() => new Promise(() => {}));
    showList();
    fireEvent.click(screen.getByRole("button", { name: "New article" }));
    expect(screen.getByRole("status", { name: "Loading article editor" })).toBeInTheDocument();
    expect(fixtures.create).toHaveBeenCalledTimes(1);
  });
});