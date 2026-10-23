import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/")({
  component: Overview,
});

const PANELS = [
  { to: "/dashboard/articles", title: "Articles", line: "Write, edit and publish posts." },
  {
    to: "/dashboard/pictures",
    title: "Pictures",
    line: "Upload images with alt text and captions.",
  },
  { to: "/dashboard/topics", title: "Topics", line: "Food, Sleep, Mind and Movement." },
  { to: "/dashboard/pages", title: "Pages", line: "About, Contact, Health note and Privacy." },
] as const;

function Overview() {
  const { ownerEmail } = Route.useRouteContext();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">Overview</h1>
      <p className="mb-8 text-muted-foreground">
        Welcome back{ownerEmail ? `, ${ownerEmail}` : ""}. Pick a section to get started.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {PANELS.map((p) => (
          <li key={p.to}>
            <Link
              to={p.to}
              className="block rounded-lg border border-border p-4 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <h2 className="font-medium text-foreground">{p.title}</h2>
              <p className="text-sm text-muted-foreground">{p.line}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
