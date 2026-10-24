import { cn } from "@/lib/utils";

/**
 * Selectable topic chip. Render one with label "All" for the unfiltered state.
 */
export function TopicChip({
  label,
  selected = false,
  onSelect,
  className,
}: {
  label: string;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-secondary text-secondary-foreground hover:border-input",
        className,
      )}
    >
      {label}
    </button>
  );
}
