import { ImagePlus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import type { ImageRow } from "@/lib/dashboard-types";
import { ACCEPT_ATTR, ImageProcessError, processImage, type ProcessedImage } from "@/lib/image-process";
import { createImageFn } from "@/lib/images.functions";
import { formatBytes, IMAGES_BUCKET } from "@/lib/media";
import { cn } from "@/lib/utils";

type State =
  | { kind: "idle" }
  | { kind: "processing" }
  | { kind: "ready"; processed: ProcessedImage; previewUrl: string }
  | { kind: "uploading"; processed: ProcessedImage; previewUrl: string; progress: number }
  | { kind: "error"; message: string; processed?: ProcessedImage; previewUrl?: string };

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      last = error;
      await new Promise((r) => setTimeout(r, 800 * 2 ** i));
    }
  }
  throw last;
}

/**
 * Choose or drop a picture, add alt text and caption, then upload. The
 * picture is resized and cleaned in this browser before anything is sent.
 */
export function PictureUploader({
  initialFile,
  requireAlt = false,
  onUploaded,
}: {
  initialFile?: File | null;
  requireAlt?: boolean;
  onUploaded: (image: ImageRow) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [dragging, setDragging] = useState(false);
  const pathRef = useRef<string | null>(null);

  async function handleFile(file: File) {
    setState({ kind: "processing" });
    pathRef.current = null;
    try {
      const processed = await processImage(file);
      setState({
        kind: "ready",
        processed,
        previewUrl: URL.createObjectURL(processed.variants[0]!.blob),
      });
    } catch (error) {
      setState({
        kind: "error",
        message:
          error instanceof ImageProcessError
            ? error.message
            : "This picture couldn't be prepared. Please try another file.",
      });
    }
  }

  useEffect(() => {
    if (initialFile) void handleFile(initialFile);
    // Only for the file the dialog opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  async function upload(processed: ProcessedImage, previewUrl: string) {
    const year = new Date().getFullYear();
    const storagePath = pathRef.current ?? `${year}/${crypto.randomUUID()}`;
    pathRef.current = storagePath;
    const steps = processed.variants.length + 1;
    setState({ kind: "uploading", processed, previewUrl, progress: 5 });
    try {
      for (const [i, v] of processed.variants.entries()) {
        await withRetry(async () => {
          const { error } = await supabase.storage
            .from(IMAGES_BUCKET)
            .upload(`${storagePath}/${v.width}.webp`, v.blob, {
              contentType: "image/webp",
              cacheControl: "31536000",
              upsert: true,
            });
          if (error) throw error;
        });
        setState({ kind: "uploading", processed, previewUrl, progress: ((i + 1) / steps) * 100 });
      }
      const row = await withRetry(() =>
        createImageFn({
          data: {
            storagePath,
            width: processed.width,
            height: processed.height,
            widths: processed.widths,
            bytes: processed.bytes,
            altText: alt.trim(),
            caption: caption.trim(),
          },
        }),
      );
      URL.revokeObjectURL(previewUrl);
      setState({ kind: "idle" });
      setAlt("");
      setCaption("");
      pathRef.current = null;
      onUploaded(row);
    } catch {
      setState({
        kind: "error",
        processed,
        previewUrl,
        message: navigator.onLine
          ? "The upload didn't finish. Please try again."
          : "You seem to be offline. Reconnect, then try again.",
      });
    }
  }

  const processed = "processed" in state ? state.processed : undefined;
  const previewUrl = "previewUrl" in state ? state.previewUrl : undefined;
  const uploading = state.kind === "uploading";
  const altMissing = requireAlt && !alt.trim();

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />

      {!processed ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "flex flex-col items-start gap-4 rounded-lg border border-dashed border-input bg-surface p-6",
            dragging && "border-primary bg-accent",
          )}
        >
          <p className="text-muted-foreground">
            Drop a picture here, or choose one. JPG, PNG, WebP or HEIC, up to 25 MB.
          </p>
          <Button
            type="button"
            variant="outline"
            loading={state.kind === "processing"}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            {state.kind === "processing" ? "Preparing…" : "Choose picture"}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt=""
                width={processed.variants[0]!.width}
                height={processed.variants[0]!.height}
                className="h-24 w-32 rounded-md bg-muted object-cover"
              />
            ) : null}
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>
                {processed.width} × {processed.height} px · {formatBytes(processed.bytes)}
              </p>
              <p>Location and camera details were removed.</p>
              <button
                type="button"
                disabled={uploading}
                className="min-h-11 cursor-pointer font-medium text-terracotta-text underline underline-offset-2"
                onClick={() => inputRef.current?.click()}
              >
                Choose a different picture
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="upload-alt">Alt text{requireAlt ? "" : " (needed before use)"}</Label>
            <Input
              id="upload-alt"
              value={alt}
              maxLength={300}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Describe the picture for someone who can't see it"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="upload-caption">Caption (optional)</Label>
            <Input
              id="upload-caption"
              value={caption}
              maxLength={300}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
          {uploading ? (
            <div className="space-y-2" role="status" aria-live="polite">
              <Progress value={state.progress} aria-label="Upload progress" />
              <p className="text-sm text-muted-foreground">Uploading…</p>
            </div>
          ) : null}
        </div>
      )}

      {state.kind === "error" ? (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="text-sm text-destructive">{state.message}</p>
          {state.processed && state.previewUrl ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void upload(state.processed!, state.previewUrl!)}
            >
              <RotateCcw aria-hidden="true" />
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}

      {processed && previewUrl && state.kind !== "error" ? (
        <Button
          type="button"
          loading={uploading}
          disabled={altMissing}
          onClick={() => void upload(processed, previewUrl)}
        >
          Upload picture
        </Button>
      ) : null}
      {altMissing && processed ? (
        <p className="text-sm text-muted-foreground">Add alt text to use this picture.</p>
      ) : null}
    </div>
  );
}
