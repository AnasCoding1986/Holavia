import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Pencil, Tags, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardHead } from "@/lib/dashboard-head";
import {
  createTopicFn,
  deleteTopicFn,
  listTopicsWithCountsFn,
  moveTopicFn,
  updateTopicFn,
} from "@/lib/site.functions";
import { slugify } from "@/lib/slug";
import { TOPIC_NAME_MAX, topicCountHint, topicDeleteBlock } from "@/lib/topic-ops";

export const Route = createFileRoute("/dashboard/topics")({
  head: () => dashboardHead("Topics"),
  component: TopicsPage,
});

type Topic = Awaited<ReturnType<typeof listTopicsWithCountsFn>>[number];
const KEY = ["dashboard", "topics"] as const;
const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function TopicsPage() {
  const queryClient = useQueryClient();
  const topics = useQuery({ queryKey: KEY, queryFn: () => listTopicsWithCountsFn() });
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Topic | null>(null);
  const [deleting, setDeleting] = useState<Topic | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      await createTopicFn({ data: { name, slug } });
      setName("");
      setSlug("");
      setSlugTouched(false);
      toast.success("Topic added.");
      await refresh();
    } catch (error) {
      toast.error(message(error, "Could not add the topic."));
    } finally {
      setAdding(false);
    }
  }

  async function move(topic: Topic, direction: "up" | "down") {
    setBusyId(topic.id);
    try {
      await moveTopicFn({ data: { id: topic.id, direction } });
      await refresh();
    } catch (error) {
      toast.error(message(error, "Could not reorder topics."));
    } finally {
      setBusyId(null);
    }
  }

  const rows = topics.data ?? [];
  const hint = topics.data ? topicCountHint(rows.length) : null;

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">Topics</h1>
      <p className="mb-2 text-muted-foreground">
        Topics group your articles and appear in the site menu in this order.
      </p>
      <p className="mb-8 text-sm text-muted-foreground">
        Renaming a topic also changes its web address. A topic can only be deleted once it has no
        articles.
      </p>

      <form
        onSubmit={add}
        className="mb-8 grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div className="space-y-2">
          <Label htmlFor="topic-name">New topic name</Label>
          <Input
            id="topic-name"
            value={name}
            maxLength={TOPIC_NAME_MAX}
            required
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="Breathing"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic-slug">Link name</Label>
          <Input
            id="topic-slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
        </div>
        <Button type="submit" loading={adding} disabled={!name.trim()}>
          Add topic
        </Button>
      </form>

      {hint ? (
        <p
          className="mb-4 rounded-lg bg-secondary p-4 text-sm text-secondary-foreground"
          role="note"
        >
          {hint}
        </p>
      ) : null}

      {topics.isPending ? (
        <div className="space-y-2" aria-label="Loading topics">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : topics.isError ? (
        <p className="text-muted-foreground">The topics could not be loaded. Please refresh.</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={Tags} line="No topics yet. Add your first one above." />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {rows.map((topic, index) => (
            <li key={topic.id} className="flex flex-wrap items-center gap-2 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{topic.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  /topics/{topic.slug} · {topic.articleCount}{" "}
                  {topic.articleCount === 1 ? "article" : "articles"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label={`Move ${topic.name} up`}
                  disabled={index === 0 || busyId !== null}
                  onClick={() => void move(topic, "up")}
                >
                  <ArrowUp className="h-5 w-5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label={`Move ${topic.name} down`}
                  disabled={index === rows.length - 1 || busyId !== null}
                  onClick={() => void move(topic, "down")}
                >
                  <ArrowDown className="h-5 w-5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11"
                  aria-label={`Rename ${topic.name}`}
                  onClick={() => setEditing(topic)}
                >
                  <Pencil className="h-5 w-5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 text-destructive"
                  aria-label={`Delete ${topic.name}`}
                  onClick={() => setDeleting(topic)}
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <EditTopicDialog
          topic={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refresh();
          }}
        />
      ) : null}
      {deleting ? (
        <DeleteTopicDialog
          topic={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={async () => {
            setDeleting(null);
            await refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function EditTopicDialog({
  topic,
  onClose,
  onSaved,
}: {
  topic: Topic;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(topic.name);
  const [slug, setSlug] = useState(topic.slug);
  const [saving, setSaving] = useState(false);
  const slugChanged = slugify(slug || name) !== topic.slug;

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateTopicFn({ data: { id: topic.id, name, slug } });
      toast.success("Topic saved.");
      await onSaved();
    } catch (error) {
      toast.error(message(error, "Could not save the topic."));
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename topic</DialogTitle>
            <DialogDescription>
              The name shows in the site menu and on article cards.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="edit-topic-name">Name</Label>
            <Input
              id="edit-topic-name"
              value={name}
              maxLength={TOPIC_NAME_MAX}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-topic-slug">Link name</Label>
            <Input id="edit-topic-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
            {slugChanged ? (
              <p className="text-sm text-warning" role="alert">
                Changing the link name breaks old links to /topics/{topic.slug}.
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={!name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteTopicDialog({
  topic,
  onClose,
  onDeleted,
}: {
  topic: Topic;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const block = topicDeleteBlock(topic.articleCount);

  async function confirm() {
    setBusy(true);
    try {
      await deleteTopicFn({ data: { id: topic.id } });
      toast.success("Topic deleted.");
      await onDeleted();
    } catch (error) {
      toast.error(message(error, "Could not delete the topic."));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {block ? `“${topic.name}” still has articles` : `Delete “${topic.name}”?`}
          </DialogTitle>
          <DialogDescription>
            {block ?? "This topic has no articles. Deleting it cannot be undone."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {block ? "Close" : "Cancel"}
          </Button>
          {block ? (
            <Button asChild>
              <Link
                to="/dashboard/articles"
                search={{ q: "", status: "all", topic: topic.id, page: 1 }}
              >
                Show its articles
              </Link>
            </Button>
          ) : (
            <Button variant="destructive" loading={busy} onClick={() => void confirm()}>
              Delete
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
