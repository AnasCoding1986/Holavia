/** Pre-publish checklist: friendly warnings that never block publishing. */
export type ChecklistInput = {
  title: string;
  excerpt: string;
  topicId: string;
  cover: { alt_text: string | null } | null;
  bodyHtml: string;
};

export type ChecklistItem = { id: string; label: string; ok: boolean };

/** Counts pictures in the body whose alt text is missing or blank. */
export function picturesWithoutAlt(html: string): number {
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  return imgs.filter((tag) => {
    const alt = /\balt\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
    return !alt || !(alt[2] ?? alt[3] ?? "").trim();
  }).length;
}

export function publishChecklist(input: ChecklistInput): ChecklistItem[] {
  const missingAlt = picturesWithoutAlt(input.bodyHtml);
  return [
    { id: "title", label: "Title", ok: input.title.trim().length > 0 },
    { id: "excerpt", label: "Excerpt", ok: input.excerpt.trim().length > 0 },
    { id: "topic", label: "Topic", ok: input.topicId.length > 0 },
    { id: "cover", label: "Cover picture", ok: input.cover !== null },
    {
      id: "cover-alt",
      label: "Cover picture has a description",
      ok: input.cover !== null && !!input.cover.alt_text?.trim(),
    },
    {
      id: "body-alt",
      label:
        missingAlt === 0
          ? "Every picture has a description"
          : `${missingAlt} ${missingAlt === 1 ? "picture needs" : "pictures need"} a description`,
      ok: missingAlt === 0,
    },
  ];
}
