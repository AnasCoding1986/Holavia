import { dashboardHead } from "@/lib/dashboard-head";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ImageIcon, Pencil, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { imagesQueryKey } from "@/components/dashboard/picture-picker";
import { PictureUploader } from "@/components/dashboard/picture-uploader";
import { EmptyState } from "@/components/empty-state";
import { Picture } from "@/components/picture";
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
import type { ImageRow } from "@/lib/dashboard-types";
import type { ImageUsage } from "@/lib/image-usage";
import { deleteImageFn, imageUsageFn, listImagesFn, updateImageFn } from "@/lib/images.functions";
import { formatBytes } from "@/lib/media";

export const Route = createFileRoute("/dashboard/pictures")({
  head: () => dashboardHead("Pictures"),
  component: PicturesPage,
});

function EditDialog({ image, onClose }: { image: ImageRow | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadedId, setLoadedId] = useState<string | null>(null);

  if (image && loadedId !== image.id) {
    setLoadedId(image.id);
    setAlt(image.alt_text);
    setCaption(image.caption ?? "");
  }

  async function save() {
    if (!image) return;
    setSaving(true);
    try {
      await updateImageFn({ data: { id: image.id, altText: alt, caption } });
      await queryClient.invalidateQueries({ queryKey: ["images"] });
      toast.success("Picture updated.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the picture.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={image !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit picture</DialogTitle>
          <DialogDescription>
            Alt text describes the picture for readers who can't see it. It's needed before the
            picture can be used.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-alt">Alt text</Label>
            <Input
              id="edit-alt"
              value={alt}
              maxLength={300}
              onChange={(e) => setAlt(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-caption">Caption (optional)</Label>
            <Input
              id="edit-caption"
              value={caption}
              maxLength={300}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void save()}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PicturesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<ImageRow | null>(null);
  const [deleting, setDeleting] = useState<ImageRow | null>(null);
  const [usage, setUsage] = useState<ImageUsage[] | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: imagesQueryKey(page),
    queryFn: () => listImagesFn({ data: { page } }),
    placeholderData: keepPreviousData,
  });

  const totalPages = query.data
    ? Math.max(1, Math.ceil(query.data.total / query.data.pageSize))
    : 1;

  async function askDelete(image: ImageRow) {
    setChecking(image.id);
    try {
      const uses = await imageUsageFn({ data: { id: image.id } });
      setUsage(uses);
      setDeleting(image);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not check where it is used.");
    } finally {
      setChecking(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const result = await deleteImageFn({ data: { id: deleting.id } });
      if (!result.ok) {
        setUsage(result.uses);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["images"] });
      toast.success("Picture deleted.");
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the picture.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="max-w-5xl"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) {
          setDroppedFile(file);
          setUploadOpen(true);
        }
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2">Pictures</h1>
        <Button
          onClick={() => {
            setDroppedFile(null);
            setUploadOpen(true);
          }}
        >
          <Upload aria-hidden="true" />
          Upload picture
        </Button>
      </header>
      <p className="mt-2 text-muted-foreground">
        Drop a picture anywhere on this page to upload it. Newest first.
      </p>

      <div className="mt-8">
        {query.isPending ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <p className="text-destructive" role="alert">
            Pictures couldn't be loaded. Please refresh the page.
          </p>
        ) : query.data.rows.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            line="No pictures yet. Upload one to use it as a cover or inside an article."
            action={
              <Button variant="outline" onClick={() => setUploadOpen(true)}>
                Upload your first picture
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {query.data.rows.map((img) => (
              <li key={img.id} className="min-w-0">
                <div className="aspect-square overflow-hidden rounded-lg bg-muted">
                  <Picture
                    storagePath={img.storage_path}
                    widths={img.widths}
                    width={img.width}
                    height={img.height}
                    alt={img.alt_text}
                    sizes="(min-width: 1024px) 240px, 50vw"
                    className="h-full w-full object-cover"
                  />
                </div>
                {img.alt_text.trim() ? (
                  <p className="mt-2 line-clamp-2 text-sm">{img.alt_text}</p>
                ) : (
                  <p className="mt-2 text-sm font-medium text-warning">Needs alt text</p>
                )}
                {img.caption ? (
                  <p className="line-clamp-1 text-sm text-muted-foreground">{img.caption}</p>
                ) : null}
                <p className="text-sm text-muted-foreground">
                  {formatBytes(img.bytes)} ·{" "}
                  {new Date(img.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                <div className="mt-1 flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit alt text and caption"
                    onClick={() => setEditing(img)}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label="Delete picture"
                    loading={checking === img.id}
                    onClick={() => void askDelete(img)}
                  >
                    {checking === img.id ? null : <Trash2 aria-hidden="true" />}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 ? (
          <nav className="mt-8 flex items-center justify-between" aria-label="Pages">
            <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </nav>
        ) : null}
      </div>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload a picture</DialogTitle>
            <DialogDescription>
              It's resized and cleaned of location data on this device before upload.
            </DialogDescription>
          </DialogHeader>
          <PictureUploader
            initialFile={droppedFile}
            onUploaded={() => {
              void queryClient.invalidateQueries({ queryKey: ["images"] });
              setPage(1);
              setUploadOpen(false);
              toast.success("Picture uploaded.");
            }}
          />
        </DialogContent>
      </Dialog>

      <EditDialog image={editing} onClose={() => setEditing(null)} />

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          {usage && usage.length > 0 ? (
            <>
              <DialogHeader>
                <DialogTitle>This picture is in use</DialogTitle>
                <DialogDescription>
                  Remove it from these places first, then delete it.
                </DialogDescription>
              </DialogHeader>
              <ul className="space-y-1">
                {usage.map((u) => (
                  <li key={u.label + u.href}>
                    <Link
                      to={u.href}
                      className="inline-flex min-h-11 items-center text-terracotta-text underline underline-offset-2"
                    >
                      {u.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <DialogFooter>
                <Button onClick={() => setDeleting(null)}>OK</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Delete this picture?</DialogTitle>
                <DialogDescription>
                  It isn't used anywhere. All its sizes will be removed. This cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDeleting(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" loading={busy} onClick={() => void confirmDelete()}>
                  Delete
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
