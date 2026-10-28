import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { Trash2 } from "lucide-react";

import { Picture } from "@/components/picture";
import { Input } from "@/components/ui/input";
import { ARTICLE_IMAGE_SIZES } from "@/lib/article-figures";
import { defaultWidth, mediaPath, mediaSrcset } from "@/lib/media";
import { cn } from "@/lib/utils";

export type FigureAttrs = {
  imageId: string;
  storagePath: string;
  widths: number[];
  width: number | null;
  height: number | null;
  alt: string;
  caption: string;
};

function FigureView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const a = node.attrs as FigureAttrs;
  return (
    <NodeViewWrapper
      as="figure"
      className={cn("rounded-lg", selected && "ring-2 ring-ring ring-offset-4")}
    >
      <Picture
        storagePath={a.storagePath}
        widths={a.widths}
        width={a.width}
        height={a.height}
        alt={a.alt}
        sizes={ARTICLE_IMAGE_SIZES}
      />
      <div contentEditable={false} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input
          aria-label="Alt text (required)"
          placeholder="Alt text (required)"
          value={a.alt}
          maxLength={300}
          aria-invalid={!a.alt.trim()}
          onChange={(e) => updateAttributes({ alt: e.target.value })}
        />
        <Input
          aria-label="Caption"
          placeholder="Caption (optional)"
          value={a.caption}
          maxLength={300}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
        />
        <button
          type="button"
          aria-label="Remove picture"
          onClick={() => deleteNode()}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-destructive hover:bg-accent"
        >
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </NodeViewWrapper>
  );
}

/**
 * Article picture: <figure><img><figcaption></figure>. The node stores the
 * image id, alt and caption; the server rebuilds the final HTML from the
 * images table on save.
 */
export const Figure = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      imageId: { default: "" },
      storagePath: { default: "" },
      widths: { default: [] },
      width: { default: null },
      height: { default: null },
      alt: { default: "" },
      caption: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure[data-image-id]",
        getAttrs: (el) => {
          const img = el.querySelector("img");
          return {
            imageId: el.getAttribute("data-image-id") ?? "",
            storagePath: el.getAttribute("data-storage-path") ?? "",
            widths: (el.getAttribute("data-widths") ?? "")
              .split(",")
              .map(Number)
              .filter((n) => n > 0),
            width: Number(img?.getAttribute("width")) || null,
            height: Number(img?.getAttribute("height")) || null,
            alt: img?.getAttribute("alt") ?? "",
            caption: el.querySelector("figcaption")?.textContent ?? "",
          };
        },
      },
    ];
  },

  renderHTML({ node }) {
    const a = node.attrs as FigureAttrs;
    const img = [
      "img",
      {
        src: mediaPath(a.storagePath, defaultWidth(a.widths)),
        srcset: mediaSrcset(a.storagePath, a.widths),
        sizes: ARTICLE_IMAGE_SIZES,
        alt: a.alt,
        ...(a.width ? { width: a.width } : {}),
        ...(a.height ? { height: a.height } : {}),
        loading: "lazy",
        decoding: "async",
      },
    ] as const;
    const attrs = mergeAttributes({
      "data-image-id": a.imageId,
      "data-storage-path": a.storagePath,
      "data-widths": a.widths.join(","),
    });
    return a.caption.trim()
      ? ["figure", attrs, img, ["figcaption", {}, a.caption]]
      : ["figure", attrs, img];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FigureView);
  },
});
