import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { closeHistory } from "@tiptap/pm/history";
import {
  Bold,
  Eraser,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Figure } from "@/components/dashboard/figure-node";
import { PicturePicker } from "@/components/dashboard/picture-picker";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Json } from "@/integrations/supabase/types";
import { normalizePastedHtml } from "@/lib/paste-normalize";
import { cn } from "@/lib/utils";

export type EditorSnapshot = {
  html: string;
  json: Record<string, unknown>;
  text: string;
};

export function snapshotOf(editor: Editor): EditorSnapshot {
  return {
    html: editor.getHTML(),
    json: editor.getJSON() as Record<string, unknown>,
    text: editor.getText(),
  };
}

function ToolbarButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors",
        "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-40",
        pressed && "bg-accent text-primary",
      )}
    >
      {children}
    </button>
  );
}

function LinkDialog({
  editor,
  open,
  onOpenChange,
}: {
  editor: Editor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [url, setUrl] = useState("");

  function save() {
    const href = url.trim();
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      onOpenChange(false);
      return;
    }
    if (!/^(https?:\/\/|mailto:)/i.test(href)) {
      toast.error("Links must start with http://, https:// or mailto:.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setUrl((editor.getAttributes("link")["href"] as string) ?? "");
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Link</DialogTitle>
          <DialogDescription>
            Add or edit a link for the selected text. Leave the address empty to remove the link.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="link-url">Address</Label>
          <Input
            id="link-url"
            type="url"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                save();
              }
            }}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Save link</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditorToolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex items-center gap-1 overflow-x-auto rounded-t-lg border-b border-border bg-surface px-2"
    >
      <ToolbarButton
        label="Bold (Ctrl+B)"
        pressed={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic (Ctrl+I)"
        pressed={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 2"
        pressed={state.h2}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <span className="font-serif text-sm font-semibold">H2</span>
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        pressed={state.h3}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <span className="font-serif text-sm font-semibold">H3</span>
      </ToolbarButton>
      <ToolbarButton
        label="Bullet list"
        pressed={state.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        pressed={state.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Quote"
        pressed={state.quote}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Add or edit link"
        pressed={state.link}
        onClick={() => setLinkOpen(true)}
      >
        <Link2 className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Remove link"
        disabled={!state.link}
        onClick={() => editor.chain().focus().unsetLink().run()}
      >
        <Link2Off className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton label="Insert picture" onClick={() => setPickerOpen(true)}>
        <ImagePlus className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <PicturePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Insert a picture"
        onSelect={(image) => {
          editor
            .chain()
            .focus()
            .insertContent({
              type: "figure",
              attrs: {
                imageId: image.id,
                storagePath: image.storage_path,
                widths: image.widths,
                width: image.width,
                height: image.height,
                alt: image.alt_text,
                caption: image.caption ?? "",
              },
            })
            .run();
        }}
      />
      <ToolbarButton
        label="Undo (Ctrl+Z)"
        disabled={!state.canUndo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Redo (Ctrl+Shift+Z)"
        disabled={!state.canRedo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 className="h-5 w-5" aria-hidden="true" />
      </ToolbarButton>
      <LinkDialog editor={editor} open={linkOpen} onOpenChange={setLinkOpen} />
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Clean up formatting"
              onClick={() => {
                const html = normalizePastedHtml(editor.getHTML());
                editor.view.dispatch(closeHistory(editor.state.tr));
                editor.chain().focus().setContent(html).run();
                editor.view.dispatch(closeHistory(editor.state.tr));
              }}
            >
              <Eraser className="h-5 w-5" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="text-sm">Clean up formatting</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

/**
 * The article body editor. StarterKit is limited to headings 2–3; code,
 * code blocks, strike, underline and horizontal rules are off. Links use
 * StarterKit's built-in Link (never registered twice). Pasted HTML is
 * normalized first so Google Docs and Word paste cleanly.
 */
export function ArticleEditor({
  content,
  onSnapshot,
  editorRef,
}: {
  content: Json;
  onSnapshot: (snapshot: EditorSnapshot) => void;
  /** Lets the parent read the live document at save time. */
  editorRef?: React.RefObject<Editor | null>;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        strike: false,
        underline: false,
        horizontalRule: false,
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ["http", "https", "mailto"],
          HTMLAttributes: { rel: "noopener noreferrer" },
        },
      }),
      Figure,
      Placeholder.configure({ placeholder: "Start writing, or paste from Google Docs…" }),
    ],
    content: content as Record<string, unknown>,
    editorProps: {
      attributes: {
        class: "prose-article min-h-72 px-4 py-4 focus:outline-none",
        "aria-label": "Article body",
      },
      transformPastedHTML: (html) => normalizePastedHtml(html),
    },
    onUpdate: ({ editor: e }) => onSnapshot(snapshotOf(e)),
  });

  useEffect(() => {
    if (editorRef) editorRef.current = editor;
  }, [editor, editorRef]);

  return (
    <div className="rounded-lg border border-input bg-surface">
      {editor ? <EditorToolbar editor={editor} /> : null}
      <EditorContent editor={editor} />
    </div>
  );
}
