import { cn } from "@/lib/utils";

const STYLES = {
  draft: "border-border bg-muted text-muted-foreground",
  published: "border-success/30 bg-success/10 text-success",
} as const;

const LABELS = {
  draft: "Draft",
  published: "Published",
} as const;

export function StatusChip({
  status,
  className,
}: {
  status: keyof typeof STYLES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-0.5 text-sm font-medium",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  );
}
