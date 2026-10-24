import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Calm empty state: one icon, one line, optional action.
 */
export function EmptyState({
  icon: Icon,
  line,
  action,
  className,
}: {
  icon: LucideIcon;
  line: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 rounded-lg border border-dashed border-input bg-surface p-8",
        className,
      )}
    >
      <Icon className="h-6 w-6 text-terracotta" aria-hidden="true" />
      <p className="text-muted-foreground">{line}</p>
      {action}
    </div>
  );
}
