import { dashboardHead } from "@/lib/dashboard-head";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";

import { StatusChip } from "@/components/status-chip";
import { Skeleton } from "@/components/ui/skeleton";
import { overviewStatsFn } from "@/lib/articles.functions";
import { backupStatusFn } from "@/lib/backup.functions";
import { backupIsDue } from "@/lib/backup-schema";
import { listTopicsWithCountsFn } from "@/lib/site.functions";

export const Route = createFileRoute("/dashboard/")({
  head: () => dashboardHead("Overview"),
  component: Overview,
});

const PANELS = [
  { to: "/dashboard/articles", title: "Articles", line: "Write, edit and publish posts." },
  {
    to: "/dashboard/pictures",
    title: "Pictures",
    line: "Upload images with alt text and captions.",
  },
  { to: "/dashboard/topics", title: "Topics", line: "Organise your blog topics." },
  { to: "/dashboard/pages", title: "Pages", line: "About, Contact, Health note and Privacy." },
  {
    to: "/dashboard/settings",
    title: "Settings",
    line: "Blog name, slogan, footer and contact details.",
  },
  { to: "/dashboard/backup", title: "Backup", line: "Download or restore a copy of your blog." },
] as const;

const TOPICS_KEY = ["dashboard", "topics"] as const;

function joinNames(names: string[]): string {
  if (names.length === 1) return `${names[0]}.`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}.`;
}

function Overview() {
  const { ownerEmail } = Route.useRouteContext();
  const stats = useQuery({ queryKey: ["overview-stats"], queryFn: () => overviewStatsFn() });
  const backup = useQuery({
    queryKey: ["dashboard", "backup-status"],
    queryFn: () => backupStatusFn(),
  });

  const topics = useQuery({
    queryKey: TOPICS_KEY,
    queryFn: () => listTopicsWithCountsFn(),
  });
  const topicLine = topics.data?.length ? joinNames(topics.data.map((t) => t.name)) : null;

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">Overview</h1>
      <p className="mb-8 text-muted-foreground">
        Welcome back{ownerEmail ? `, ${ownerEmail}` : ""}. Pick a section to get started.
      </p>

      {backup.data && backupIsDue(backup.data.lastBackupAt, new Date()) ? (
        <div className="mb-8 rounded-lg bg-secondary p-4 text-secondary-foreground" role="note">
          <p>
            {backup.data.lastBackupAt
              ? "Your last backup is more than 30 days old."
              : "You haven't made a backup yet."}{" "}
            <Link
              to="/dashboard/backup"
              className="inline-flex min-h-11 items-center font-medium text-terracotta-text underline underline-offset-2"
            >
              Make a backup
            </Link>
          </p>
        </div>
      ) : null}

      {stats.isPending ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-2" aria-label="Loading counts">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : stats.isError ? (
        <p className="mb-8 text-sm text-muted-foreground">
          The counts could not be loaded right now.
        </p>
      ) : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-h2 text-foreground">{stats.data.drafts}</p>
            <p className="text-sm text-muted-foreground">
              {stats.data.drafts === 1 ? "draft" : "drafts"} in progress
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-h2 text-foreground">{stats.data.published}</p>
            <p className="text-sm text-muted-foreground">
              published {stats.data.published === 1 ? "article" : "articles"}
            </p>
          </div>
        </div>
      )}

      {stats.data && stats.data.recent.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-4 text-h4 text-foreground">Recently edited</h2>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {stats.data.recent.map((a) => (
              <li key={a.id}>
                <Link
                  to="/dashboard/articles/$id"
                  params={{ id: a.id }}
                  className="flex min-h-11 items-center justify-between gap-4 px-4 py-3 hover:bg-accent"
                >
                  <span className="min-w-0 truncate font-medium text-foreground">{a.title}</span>
                  <span className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">
                    <StatusChip status={a.status === "published" ? "published" : "draft"} />
                    {formatDistanceToNow(new Date(a.updated_at), { addSuffix: true })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {PANELS.map((p) => (
          <li key={p.to}>
            <Link
              to={p.to}
              className="block min-h-11 rounded-lg border border-border p-4 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <h2 className="font-medium text-foreground">{p.title}</h2>
              <p className="text-sm text-muted-foreground">
                {p.to === "/dashboard/topics" && topicLine ? topicLine : p.line}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
