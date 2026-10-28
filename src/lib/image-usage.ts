/**
 * Where a picture is used. A used picture can never be deleted.
 */

export type UsageArticle = {
  id: string;
  title: string;
  cover_image_id: string | null;
  body_html: string;
};

export type UsageSettings = {
  profile_image_id: string | null;
  default_share_image_id: string | null;
} | null;

export type ImageUsage = { label: string; href: string };

export function findImageUsage(
  image: { id: string; storage_path: string },
  articles: UsageArticle[],
  settings: UsageSettings,
): ImageUsage[] {
  const uses: ImageUsage[] = [];
  const inlineMarker = `/media/${image.storage_path}/`;
  for (const a of articles) {
    if (a.cover_image_id === image.id) {
      uses.push({ label: `Cover of “${a.title}”`, href: `/dashboard/articles/${a.id}` });
    }
    if (a.body_html.includes(inlineMarker)) {
      uses.push({ label: `Inside “${a.title}”`, href: `/dashboard/articles/${a.id}` });
    }
  }
  if (settings?.profile_image_id === image.id) {
    uses.push({ label: "Profile picture in Settings", href: "/dashboard/settings" });
  }
  if (settings?.default_share_image_id === image.id) {
    uses.push({ label: "Default share picture in Settings", href: "/dashboard/settings" });
  }
  return uses;
}
