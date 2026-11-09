<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Rules

- Every dashboard server function uses `requireOwner` (src/lib/require-owner.ts): it validates the bearer session and has_role owner server-side, so UI checks are never the only gate.
- `/dashboard` is a client-only (`ssr: false`) layout whose beforeLoad checks session + owner role; the session lives in browser storage, which SSR cannot read.
- Never import `client.server` (enforced by ESLint): the app must not use the service-role key.
- Public leaf loaders prime TanStack Query through anonymous public server functions; the root wraps only reader paths in the reader shell, keeping dashboard presentation unchanged.
- Public data helpers live in public-data.server.ts and are dynamically imported inside RPC handlers so the anonymous client and sanitizer stay server-only.
- Public SEO is assembled in public-seo.ts from server-returned request/runtime and anonymous share-image data; leaf routes own canonical and image tags, and request middleware enforces the indexing header.
- Cache only allowlisted successful public HTML without Set-Cookie; never cache authentication, dashboard, RPC or error responses.
- Search uses the existing English websearch index for matching and application title/excerpt relevance before pagination because no ranking RPC exists and schema changes are forbidden.
- Public discovery reads reuse the published-only card projection with a three-row limit; title highlighting renders plain-text React segments and cover identities derive from slugs to keep SSR deterministic.
- Public RSS uses paginated anonymous published-only reads; its XML serializer stays separate from database access so feed privacy and escaping are directly testable.
- Share-image byte checks run only on the server against the configured storage origin and are cached per versioned image; unverified or oversized variants use the local default instead of claiming a size guarantee.
- Brand images are imported from repository-owned binary files; this keeps the logo and favicon independent of Lovable asset hosting.
- `/admin` resolves access only on the client; public dashboard navigation checks the existing owner RPC after hydration in an uncached query and reserves space, keeping anonymous SSR cacheable and stable.

## Design system (Step 4)

- All visual values come from tokens in src/styles.css (oklch colors, spacing 4–96px scale, radius sm/md/lg/pill, one --shadow-soft). No one-off colors, sizes or spacing in components.
- Light theme only. Fonts: Fraunces Variable (headings, 500–600) and Source Sans 3 Variable (body 18px/1.65), self-hosted Latin files defined in src/styles.css; both are preloaded on reader paths with matched local fallbacks.
- sage is for backgrounds/chips/dividers only (never text on cream); terracotta text/links use terracotta-text (#96492E); small text never below 14px (text-sm).
- Lucide icons use one stroke width (1.75) enforced by a .lucide rule in styles.css.
- Rendered article HTML uses the .prose-article class in styles.css (reading width 65ch); reused by the public article page and editor preview.
- Pictures are stored and referenced only as `/media/<yyyy>/<uuid>/<width>.webp` (src/lib/media.ts resolves them at render; `/media/$` redirects); never store a storage URL, so storage can move without rewriting content.
- Article figure HTML is rebuilt on the server from the images table (src/lib/article-figures.ts) before sanitizing; browser img markup is never trusted.
- Dashboard leaf routes use dashboardHead for unique private-page metadata, and editor transitions share ArticleEditorSkeleton so creating and loading never look stalled.
- Draft save completion may clear dirty state only when its captured edit revision still matches, so edits made during a request cannot be marked saved.
- Restore is merge-only (src/lib/restore.ts): upsert by id in topics→images→articles→pages→settings order, never delete rows absent from the file, and undo its own writes on failure, because PostgREST has no transactions and schema changes are forbidden.
- Topic, page and settings server functions live in site.functions.ts; backup/restore in backup.functions.ts; pure rules (settings-schema, backup-schema, topic-ops) are separate modules so tests exercise them directly.
- Vercel cache headers live in vercel.json (public/_headers is ignored by Vercel); hashed /assets are immutable, HTML stays short-cached by app middleware.
