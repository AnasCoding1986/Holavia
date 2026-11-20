# Step 4 — Holavia design system

- [x] Trim logo, upload as CDN asset, create favicon
- [x] Install @fontsource-variable/fraunces + source-sans-3
- [x] Rewrite src/styles.css (tokens, fonts, type scale, prose, motion)
- [x] New components: Logo, TopicChip, StatusChip, ArticleCard, EmptyState, ConfirmDialog
- [x] Restyle shadcn: button, input, textarea, label, select, dialog, skeleton, sonner
- [x] /dashboard/style-guide page + sidebar link
- [x] Apply to /login, /reset-password, dashboard shell, __root head + favicon
- [x] Verify: contrast table, typecheck, lint, Playwright, no migration

Done. Style guide page verified by typecheck/build only (owner login required; no session available in sandbox).

# Preview recovery and local brand assets

- [x] Diagnose loading with logs and browser evidence; report the exact cause
- [x] Apply the smallest preview fix without redesign, auth, or database changes
- [x] Store logo and favicon locally; remove the logo asset pointer
- [x] Verify /, /login, and signed-out /dashboard; run relevant tests and inspect build results

# Step 5 — Dashboard article tools

- [x] Style guide fixes: real swatch colors (inline styles), Fraunces specimens, 44px chips
- [x] Shared libs: slug, reading time, sanitize-article, paste-normalize
- [x] Server functions (requireOwner): list/get/create/save/update/status/feature/delete/overview
- [x] Articles list: search, status + topic filters, pagination, row actions, phone cards
- [x] Editor: TipTap toolbar, auto-slug, excerpt counter + suggestion, autosave drafts,
      local-only published edits, localStorage safety copy, leave warnings, preview panel
- [x] Overview: real draft/published counts + 5 recently edited
- [x] Tests: slug, reading time, sanitizer, Google Docs paste (24 passing)
- [x] Verify: typecheck 0, lint 0 on changed files, build OK, signed-out redirects

Editor flows verified by typecheck/build/tests only — no owner session available in the
sandbox, so publish/autosave/restore were not exercised end to end.

Next: Step 6 — pictures (uploads, alt text, cover images).

# Step 6 — Pictures

- [x] Migration: images.widths/bytes + owner-only storage rules (bucket made in Supabase dashboard)
- [x] Browser processing (EXIF fix, metadata stripped, WebP 480/960/1600, no upscale), upload with retry
- [x] /media/ resolver, /media/$ redirect, Picture component
- [x] Pictures library: upload/drag-drop, grid, edit, usage-checked delete
- [x] Editor: cover picker, inline figure node, server-built figure HTML, sanitizer allowlist
- [x] Tests (49 passing)

Not exercised end to end: real uploads need the owner signed in.

# Dashboard QA fixes

- [x] Apply approved content-only article timestamp SQL
- [x] Remove standalone pasted breaks and add regression test
- [x] Fix editor feature action, dirty-state preservation, and preview focus/Escape
- [x] Confirm list unpublish and show immediate new-article skeleton
- [x] Add individual dashboard titles and mobile drawer logo
- [x] Run regression tests and inspect preview/build signals (56 tests passed; build OK)

Authenticated end-to-end verification remains unavailable for the external Supabase project;
interaction regressions use mocked owner article data, not a real owner session.

# Public reader site

- [x] Anonymous published-only data readers and public response caching
- [x] Shared reader header/footer and public pages, articles, topics and search
- [x] Draft privacy, fallback, date and pagination tests (67 tests passed)
- [x] Verify real public reading flows, mobile layout, cache and editor-engine isolation

Verified real published reading, body SSR, copy link/toast, search and phone menu; 360/578/1280px have no sideways scroll. Public requests load no TipTap or article-editor implementation. TanStack still loads dashboard route metadata/loader stubs; removing those would require changing the dashboard architecture. Search matches with English websearch and ranks title/excerpt relevance in application code, not PostgreSQL ts_rank (no ranking RPC and no migrations allowed).

# Step 8 — Remaining dashboard screens

- [x] Topics: add/rename/reorder/delete with article counts and delete block
- [x] Pages list + editor (save live, local copy, preview, leave warning)
- [x] Settings form with server validation, pictures, WhatsApp digits
- [x] Backup JSON + pictures ZIP (fflate), last backup date, overview reminder
- [x] Merge-only restore with summary + RESTORE confirm; docs/RESTORE.md
- [x] Account: sign out of all devices
- [x] Tests (79 passing)

Not exercised end to end: owner sign-in is unavailable in the sandbox (external Supabase).

# Public SEO and share cards

- [x] Add server-origin indexing gate, public metadata and absolute share cards
- [x] Test indexing, canonical, description, picture and article date rules (96 tests pass)
- [x] Verify real home/article heads and all tests; report full head output

SITE_URL remains unset for production setup on Vercel. Real public SSR and home→article→home metadata verified. Out-of-range /articles?page=2 currently returns the pre-existing Supabase PGRST103 error with only one published article; left unchanged because pagination is outside this task.

# Owner dashboard shortcut

- [x] Add blank, noindex /admin redirect and robots exclusion
- [x] Add client-only owner Dashboard link to desktop header and mobile drawer
- [x] Run owner-navigation tests, all tests, and verify signed-out public flow (118 pass; build OK). Real owner session unavailable for external Supabase; owner behavior covered by tests.

# Polish Step 1: Reading experience

- [x] B1–B6, D2, E1 (reduced), G2 on the public article page; LCP/CLS measured before and after at 360px slow network

# Polish Step 2: Home and discovery

- [x] Editorial featured story, home rhythm, varied leaf covers and accessible card feedback
- [x] Search discovery, safe title highlighting, topic counts and 404 recent notes
- [x] Faceless footer with How we write
- [x] Measure 360px slow-network home LCP/CLS before and after; verify all tests and preview

# Polish Step 3: Speed, accessibility and sharing

- [x] Fix public focus, empty Keep reading, and prefix search highlighting
- [x] Optimize Latin fonts and cover priority; inspect public code isolation and add hashed-asset cache rules
- [x] Verify keyboard paths and contrast; replace generic skeletons with route-shaped placeholders
- [x] Add published-only RSS, richer structured data, icons and bounded share images
- [x] Add article print styles; measure home/article LCP, CLS and development JS before/after; run tests
- [ ] Production public JS size and font/hashed-asset cache verification: waits for a deployed production build; dev route metadata still includes dashboard stubs, which cannot be removed within the no-dashboard-change boundary
- [ ] Immutable direct Supabase image response headers: waits for storage/CDN configuration; app media redirects already have one-year immutable headers

# Polish Step 4: Owner comfort, microcopy, entrance, headers

- [x] I1 pre-publish checklist, I2 View on site + share preview, I4 help text
- [x] J1 one date format in dashboard; J2 audit (no changes needed); E3 contact two columns
- [x] /admin, owner header link (existing), login/reset-password noindex header, vercel.json cache rules
- [ ] Dashboard route stubs on reader pages: kept; TanStack's generated route tree needs every route's small loader stub to route correctly
- [ ] Owner-signed-in check of /admin and Dashboard link: needs a real owner session (external Supabase)

# Footer

- [x] Remove visible RSS link from footer (feed stays at /rss.xml and in head)

# Privacy page

- [x] Fill Privacy page text (one row in pages)

# Remove public owner navigation

- [x] Remove Dashboard from desktop and mobile public navigation for every session
- [x] Verify navigation regression tests (135 tests pass); owner/session guards unchanged and source-reviewed
- [ ] Live signed-out redirect verification: sandbox React refresh preamble error prevents hydration; no dashboard content was exposed

# Editor: deleted picture comes back

- [x] Diagnose: body_json and body_html diverged (editor loads JSON, public page shows HTML); saves could persist a stale body
- [x] Saves (draft autosave, published update, local safety copy) now read the live editor document
- [x] Server prunes figures from body_json that cannot render, so JSON and HTML stay consistent
- [x] Restore dialog compares body JSON (deep equal) instead of incompatible HTML strings
- [x] Regression tests: figure deletion fires a snapshot without the figure; full page autosaves without it (142 tests pass)
- [ ] Repair the one divergent article's body_json (SQL proposed, waiting for approval)

- [ ] Re-publish updates published_at (trigger migration, awaiting SQL approval)
- [ ] Portfolio case study (plan pending approval)
