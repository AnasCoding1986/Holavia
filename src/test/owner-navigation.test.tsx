import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { applyIndexingHeader } from "@/lib/public-seo";

const fixture = vi.hoisted(() => ({ hydrated: false, check: vi.fn() }));
vi.mock("@/lib/owner-client", () => ({ checkCurrentUserIsOwner: fixture.check }));
vi.mock("@tanstack/react-router", () => ({
  useHydrated: () => fixture.hydrated,
  createFileRoute: () => (options: unknown) => ({ options }),
  redirect: (options: unknown) => options,
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock("@/lib/public-query", () => ({
  settingsQuery: {
    queryKey: ["fixture-settings"],
    queryFn: async () => ({ blog_title: "Holavia", topics: [], social_links: {}, footer_text: "" }),
    initialData: { blog_title: "Holavia", topics: [], social_links: {}, footer_text: "" },
  },
}));

import { ReaderShell } from "@/components/public/reader-shell";
import { Route as adminRoute } from "@/routes/admin";

function renderShell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ReaderShell>Body</ReaderShell>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  fixture.hydrated = false;
  fixture.check.mockReset();
});
afterEach(cleanup);

describe("owner-only public navigation", () => {
  it("does not check the session or render an owner link before hydration", () => {
    renderShell();
    expect(fixture.check).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Dashboard" })).toBeNull();
    expect(screen.queryByRole("link", { name: /login|sign up/i })).toBeNull();
  });

  it.each(["signed-out", "not-owner"])("hides the shortcut for %s visitors", async (status) => {
    fixture.hydrated = true;
    fixture.check.mockResolvedValue({ status });
    renderShell();
    await waitFor(() => expect(fixture.check).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("link", { name: "Dashboard" })).toBeNull();
  });

  it("shows the dashboard shortcut only after the owner check succeeds", async () => {
    fixture.hydrated = true;
    fixture.check.mockResolvedValue({ status: "owner", email: "" });
    renderShell();
    expect(await screen.findByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });
});

describe("admin shortcut", () => {
  it.each([
    ["owner", "/dashboard"],
    ["signed-out", "/login"],
    ["not-owner", "/login"],
  ])("redirects %s to %s", async (status, to) => {
    fixture.check.mockResolvedValue({ status });
    const beforeLoad = adminRoute.options.beforeLoad;
    if (!beforeLoad) throw new Error("Missing redirect");
    await expect((beforeLoad as () => Promise<unknown>)()).rejects.toEqual({ to, replace: true });
    expect(adminRoute.options.ssr).toBe(false);
  });

  it("marks admin responses noindex even on the production host", () => {
    const response = new Response();
    applyIndexingHeader(response, { origin: "https://holavia.com", indexable: true }, "/admin");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  });
});
