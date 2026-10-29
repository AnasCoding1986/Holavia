import { Skeleton } from "@/components/ui/skeleton";

export function ArticleEditorSkeleton() {
  return (
    <div className="max-w-5xl space-y-8" aria-label="Loading article editor" role="status">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-12 w-full" />
      <div className="grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
