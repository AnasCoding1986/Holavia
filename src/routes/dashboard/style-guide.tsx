import { createFileRoute } from "@tanstack/react-router";
import { MoonStar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ArticleCard } from "@/components/article-card";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Logo } from "@/components/logo";
import { StatusChip } from "@/components/status-chip";
import { TopicChip } from "@/components/topic-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/dashboard/style-guide")({
  head: () => ({
    meta: [{ title: "Style guide — Holavia" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: StyleGuide,
});

const SWATCHES = [
  { name: "Cream (background)", hex: "#F6F2E6", token: "bg-background", note: "Page background" },
  { name: "Surface", hex: "#FCFAF3", token: "bg-surface", note: "Cards, inputs, dialogs" },
  { name: "Text", hex: "#2A2E22", token: "text-foreground", note: "12.4:1 on cream" },
  { name: "Muted text", hex: "#565B48", token: "text-muted-foreground", note: "6.3:1 on cream" },
  { name: "Olive (primary)", hex: "#566338", token: "bg-primary", note: "5.8:1 with cream text" },
  { name: "Olive dark (hover)", hex: "#424E2A", token: "bg-primary-hover", note: "8.0:1 on cream" },
  {
    name: "Sage",
    hex: "#85976A",
    token: "bg-sage",
    note: "Backgrounds and chips only, never text",
  },
  {
    name: "Sage tint",
    hex: "#E7EAD9",
    token: "bg-secondary",
    note: "Soft fills, 11.4:1 with text",
  },
  {
    name: "Terracotta",
    hex: "#B8664A",
    token: "text-terracotta",
    note: "Icons and large accents only",
  },
  {
    name: "Terracotta text",
    hex: "#96492E",
    token: "text-terracotta-text",
    note: "5.7:1 on cream, safe for links",
  },
  {
    name: "Soft terracotta",
    hex: "#D9957A",
    token: "bg-terracotta-soft",
    note: "Rare decorative use",
  },
  { name: "Danger", hex: "#A63A28", token: "bg-destructive", note: "5.8:1 with cream text" },
  { name: "Success", hex: "#3E6B2F", token: "text-success", note: "5.6:1 on cream" },
  { name: "Warning", hex: "#8A5A12", token: "text-warning", note: "5.3:1 on cream" },
  { name: "Info", hex: "#2F6670", token: "text-info", note: "5.8:1 on cream" },
  { name: "Input border", hex: "#8F8568", token: "border-input", note: "3.3:1 on cream" },
  {
    name: "Divider border",
    hex: "#D8D2BC",
    token: "border-border",
    note: "Decorative dividers only",
  },
] as const;

const SPACING = [4, 8, 16, 24, 32, 48, 64, 96] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border pt-8">
      <h2 className="mb-6 text-h3 text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function StyleGuide() {
  const [topic, setTopic] = useState("All");

  return (
    <div className="max-w-3xl space-y-16 pb-16">
      <div>
        <h1 className="mb-2 text-h2 text-foreground">Style guide</h1>
        <p className="text-muted-foreground">
          The Holavia design system: colors, type, spacing and every component, in one place.
        </p>
      </div>

      <Section title="Logo">
        <div className="flex flex-wrap items-end gap-8 rounded-lg bg-background">
          <Logo size="sm" />
          <Logo size="md" />
          <Logo size="lg" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          The wordmark sits on the page cream — place it only on cream surfaces.
        </p>
      </Section>

      <Section title="Colors">
        <ul className="grid gap-4 sm:grid-cols-2">
          {SWATCHES.map((s) => (
            <li key={s.hex} className="flex items-center gap-4">
              <span
                className="h-12 w-12 shrink-0 rounded-md border border-border"
                style={{ backgroundColor: s.hex }}
                aria-hidden="true"
              />
              <span>
                <span className="block text-sm font-medium text-foreground">
                  {s.name} · {s.hex}
                </span>
                <span className="block text-sm text-muted-foreground">{s.note}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <div className="space-y-6">
          <p className="font-serif text-h1 text-foreground">Sleep is the quiet repair crew</p>
          <p className="font-serif text-h2 text-foreground">Eating well without the rules</p>
          <p className="font-serif text-h3 text-foreground">A slower mind, one breath at a time</p>
          <p className="font-serif text-h4 text-foreground">Movement that fits into a day</p>
          <p className="max-w-prose">
            Body text is Source Sans 3 at 18px with a line height of 1.65, set to a reading width of
            about 65 characters. Headings are Fraunces, a soft warm serif, at weights 500–600. Small
            text never drops below 14px.
          </p>
          <p className="text-sm text-muted-foreground">
            Small muted text, 14px — used for captions and helper lines.
          </p>
        </div>
      </Section>

      <Section title="Spacing">
        <ul className="flex flex-wrap items-end gap-4">
          {SPACING.map((px) => (
            <li key={px} className="flex flex-col items-center gap-2">
              <span
                className="rounded-sm bg-sage/50"
                style={{ width: px, height: px }}
                aria-hidden="true"
              />
              <span className="text-sm text-muted-foreground">{px}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Radius and shadow">
        <div className="flex flex-wrap gap-8">
          <div className="flex h-24 w-24 items-center justify-center rounded-sm border border-border bg-surface text-sm text-muted-foreground">
            sm 6
          </div>
          <div className="flex h-24 w-24 items-center justify-center rounded-md border border-border bg-surface text-sm text-muted-foreground">
            md 10
          </div>
          <div className="flex h-24 w-24 items-center justify-center rounded-lg border border-border bg-surface text-sm text-muted-foreground">
            lg 16
          </div>
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-border bg-surface text-sm text-muted-foreground">
            pill
          </div>
          <div className="flex h-24 w-40 items-center justify-center rounded-lg bg-surface text-sm text-muted-foreground shadow-soft">
            soft shadow
          </div>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Delete</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="link">Text link</Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Every size keeps a minimum 44px tap target.
        </p>
      </Section>

      <Section title="Form fields">
        <div className="max-w-md space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sg-title">Article title</Label>
            <Input id="sg-title" placeholder="Why your brain loves a bedtime" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sg-excerpt">Excerpt</Label>
            <Textarea
              id="sg-excerpt"
              placeholder="One or two calm sentences that invite the reader in."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sg-topic">Topic</Label>
            <Select>
              <SelectTrigger id="sg-topic">
                <SelectValue placeholder="Pick a topic" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="food">Food</SelectItem>
                <SelectItem value="sleep">Sleep</SelectItem>
                <SelectItem value="mind">Mind</SelectItem>
                <SelectItem value="movement">Movement</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-destructive">Please give the article a title before saving.</p>
        </div>
      </Section>

      <Section title="Chips">
        <div className="flex flex-wrap gap-2">
          {["All", "Food", "Sleep", "Mind", "Movement"].map((t) => (
            <TopicChip key={t} label={t} selected={topic === t} onSelect={() => setTopic(t)} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <StatusChip status="draft" />
          <StatusChip status="published" />
        </div>
      </Section>

      <Section title="Article card">
        <div className="max-w-sm">
          <ArticleCard
            title="What a walk after dinner actually does"
            excerpt="Ten unhurried minutes after eating can steady blood sugar, ease digestion and mark a clear end to the day. Here is what the research says, without the hype."
            topic="Movement"
            readingTime={4}
          />
        </div>
      </Section>

      <Section title="Dialog and toast">
        <div className="flex flex-wrap gap-4">
          <ConfirmDialog
            trigger={<Button variant="outline">Publish article</Button>}
            title="Publish this article?"
            description="It will be visible to every reader on the public site. You can unpublish it later."
            confirmLabel="Publish"
            onConfirm={() =>
              toast.success("Article published.", { description: "It is now live on the site." })
            }
          />
          <ConfirmDialog
            trigger={<Button variant="destructive">Delete article</Button>}
            title="Delete this article?"
            description="This cannot be undone. The article and its search entry will be removed."
            confirmLabel="Delete"
            variant="delete"
            onConfirm={() => toast.success("Article deleted.")}
          />
          <Button
            variant="secondary"
            onClick={() => toast("Draft saved.", { description: "Your changes are safe." })}
          >
            Show toast
          </Button>
        </div>
      </Section>

      <Section title="Skeleton and empty state">
        <div className="max-w-sm space-y-2">
          <Skeleton className="aspect-[16/9] w-full" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-full" />
        </div>
        <EmptyState
          className="mt-8 max-w-md"
          icon={MoonStar}
          line="No articles about sleep yet. When you write one, it will appear here."
          action={<Button size="sm">Write the first article</Button>}
        />
      </Section>

      <Section title="Article prose">
        <div className="prose-article">
          <h2>The evening wind-down</h2>
          <p>
            Most of us treat sleep like a switch: work, scroll, lights out. But the brain settles
            better with a runway. An hour of dimmer light, a warm shower and a few pages of a paper
            book can do more than any supplement. If you want the details,{" "}
            <a href="/dashboard/style-guide">our sleep notes</a> collect the studies worth reading.
          </p>
          <h3>What helps, gently</h3>
          <ul>
            <li>Keep the bedroom a few degrees cooler than the rest of the home.</li>
            <li>Eat dinner two to three hours before bed when you can.</li>
            <li>Write tomorrow's top task on paper so it stops circling in your head.</li>
          </ul>
          <blockquote>
            Rest is not a reward for finishing everything. It is part of how anything gets finished
            at all.
          </blockquote>
          <h3>A note on food</h3>
          <p>
            <strong>Regular, unhurried meals</strong> beat perfect ones. A plate with something
            green, something with protein and something you genuinely enjoy is enough for most days
            — <em>no tracking app required</em>.
          </p>
          <ol>
            <li>Start with water before coffee in the morning.</li>
            <li>Add one extra vegetable to a meal you already like.</li>
            <li>Sit down to eat, even for ten minutes.</li>
          </ol>
        </div>
      </Section>
    </div>
  );
}
