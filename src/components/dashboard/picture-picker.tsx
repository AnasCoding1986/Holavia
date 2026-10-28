import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PictureUploader } from "@/components/dashboard/picture-uploader";
import { EmptyState } from "@/components/empty-state";
import { Picture } from "@/components/picture";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ImageRow } from "@/lib/dashboard-types";
import { listImagesFn, updateImageFn } from "@/lib/images.functions";
import { cn } from "@/lib/utils";

export const imagesQueryKey = (page: number) => ["images", page] as const;

/**
 * Reusable picture chooser: pick from the library or upload a new one.
 * A picture needs alt text before it can be chosen.
 */
export function PicturePicker({
  open,
  onOpenChange,
  onSelect,
  title = "Choose a picture",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (image: ImageRow) => void;
  title?: string;
}) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ImageRow | null>(null);
  const [alt, setAlt] = useState("");
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: imagesQueryKey(page),
    queryFn: () => listImagesFn({ data: { page } }),
    enabled: open,
    placeholderData: keepPreviousData,
  });

  function choose(image: ImageRow) {
    onSelect(image);
    setSelected(null);
    onOpenChange(false);
  }

  async function confirmSelected() {
    if (!selected) return;
    if (selected.alt_text.trim()) return choose(selected);
    if (!alt.trim()) return;
    setSaving(true);
    try {
      const row = await updateImageFn({
        data: { id: selected.id, altText: alt.trim(), caption: selected.caption ?? "" },
      });
      void queryClient.invalidateQueries({ queryKey: ["images"] });
      choose(row);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the alt text.");
    } finally {
      setSaving(false);
    }
  }

  const totalPages = query.data
    ? Math.max(1, Math.ceil(query.data.total / query.data.pageSize))
    : 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Pick from your pictures, or upload a new one.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="library">
          <TabsList>
            <TabsTrigger value="library">Library</TabsTrigger>
            <TabsTrigger value="upload">Upload new</TabsTrigger>
          </TabsList>
          <TabsContent value="library" className="mt-4 space-y-4">
            {query.isPending ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square w-full" />
                ))}
              </div>
            ) : query.isError ? (
              <p className="text-destructive" role="alert">
                Pictures couldn't be loaded. Please try again.
              </p>
            ) : query.data.rows.length === 0 ? (
              <EmptyState icon={ImageIcon} line="No pictures yet. Upload your first one." />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {query.data.rows.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      aria-pressed={selected?.id === img.id}
                      aria-label={img.alt_text || "Picture without alt text"}
                      onClick={() => {
                        setSelected(img);
                        setAlt("");
                      }}
                      className={cn(
                        "aspect-square cursor-pointer overflow-hidden rounded-md bg-muted ring-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected?.id === img.id && "ring-2 ring-primary",
                      )}
                    >
                      <Picture
                        storagePath={img.storage_path}
                        widths={img.widths}
                        width={img.width}
                        height={img.height}
                        alt=""
                        sizes="160px"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                {totalPages > 1 ? (
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                ) : null}
              </>
            )}
            {selected ? (
              <div className="space-y-2 border-t border-border pt-4">
                {!selected.alt_text.trim() ? (
                  <>
                    <Label htmlFor="picker-alt">This picture needs alt text first</Label>
                    <Input
                      id="picker-alt"
                      value={alt}
                      maxLength={300}
                      onChange={(e) => setAlt(e.target.value)}
                      placeholder="Describe the picture for someone who can't see it"
                    />
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Alt text: {selected.alt_text}</p>
                )}
                <Button
                  loading={saving}
                  disabled={!selected.alt_text.trim() && !alt.trim()}
                  onClick={() => void confirmSelected()}
                >
                  Use this picture
                </Button>
              </div>
            ) : null}
          </TabsContent>
          <TabsContent value="upload" className="mt-4">
            <PictureUploader
              requireAlt
              onUploaded={(image) => {
                void queryClient.invalidateQueries({ queryKey: ["images"] });
                choose(image);
              }}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
