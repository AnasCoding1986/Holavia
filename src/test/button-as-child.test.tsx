import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const topicsFixture = vi.hoisted(() => ({
  rows: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Food",
      slug: "food",
      sort_order: 0,
      article_count: 3,
      articleCount: 3,
    },
  ],
  deleteTopic: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  // The real Link takes to/search objects; a plain anchor must not receive them.
  Link: ({
    children,
    to,
    search: _search,
    ...rest
  }: {
    children: React.ReactNode;
    to?: string;
    search?: unknown;
  }) => (
    <a href={typeof to === "string" ? to : "#"} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/site.functions", () => ({
  listTopicsWithCountsFn: async () => topicsFixture.rows,
  createTopicFn: vi.fn(),
  updateTopicFn: vi.fn(),
  moveTopicFn: vi.fn(),
  deleteTopicFn: topicsFixture.deleteTopic,
}));

import { Button } from "@/components/ui/button";
import { Route as topicsRoute } from "@/routes/dashboard/topics";

function renderTopics() {
  const Component = topicsRoute.options.component;
  if (typeof Component !== "function") throw new Error("Topics component missing");
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <Component />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Button asChild", () => {
  it("renders a link child without throwing", () => {
    expect(() =>
      render(
        <Button asChild>
          <a href="#">x</a>
        </Button>,
      ),
    ).not.toThrow();

    const link = screen.getByRole("link", { name: "x" });
    expect(link).toBeInTheDocument();
    // The shared button classes land on the link itself, with no extra children.
    expect(link).toHaveClass("bg-primary");
    expect(link.children).toHaveLength(0);
  });

  it("never adds a loader node beside an asChild child", () => {
    render(
      <Button asChild loading>
        <a href="#">x</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: "x" });
    expect(link.querySelector("svg")).toBeNull();
  });

  it("keeps the loader and disabled state on normal buttons", () => {
    render(<Button loading>Save</Button>);

    const button = screen.getByRole("button", { name: /Save/ });
    expect(button).toBeDisabled();
    expect(button.querySelector("svg")).not.toBeNull();
  });
});

describe("Topic delete blocked by existing articles", () => {
  it("offers a link to the topic's articles instead of deleting", async () => {
    renderTopics();

    await waitFor(() => expect(screen.getByText("Food")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Delete Food" }));

    expect(
      await screen.findByText("“Food” still has articles", { exact: false }),
    ).toBeInTheDocument();
    const link = await screen.findByRole("link", { name: "Show its articles" });
    expect(link).toBeInTheDocument();
    expect(link).toHaveClass("bg-primary");
    expect(topicsFixture.deleteTopic).not.toHaveBeenCalled();
  });
});
