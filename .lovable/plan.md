# Holavia premium polish — audit and plan

Audit based on the current public pages, article page, styles and dashboard. Nothing below needs a new package. Only one item (A9) could need a database change, and it is optional.

Key: Priority M/S/N = Must/Should/Nice. Effort S/M/L. DB = database change.

## What is already strong
Calm palette and type, real SSR, local fonts, sized images, branded 404/error pages, reduced-motion rule, focus rings, share cards, sitemap/robots, JSON-LD, paginated lists, skeletons, merge-only backup.

## Gaps found

### 1. First impression
- A1 (M,S) The featured article is the hero's real "image". Give it a bigger editorial layout on desktop (large cover, serif title, excerpt, topic + read time), and keep it compact on phones.
- A2 (S,S) Covers that are missing: the leaf panel looks the same on every card. Vary it per article (pick from 3–4 calm variations based on the slug) so a grid with no photos still feels designed.
- A3 (S,S) Home rhythm: alternate section spacing (96/64) and add thin sage dividers with small serif section labels ("Latest", "Explore by topic") to get a magazine cadence instead of stacked blocks.

### 2. Reading experience (biggest win)
- B1 (M,S) Article typography: drop cap or larger first paragraph (lead), clearer h2 spacing, a styled blockquote used as a pull quote (larger serif, olive, no italic grey), and an ornamental divider for `<hr>`-style breaks. Only CSS, inside `.prose-article`.
- B2 (M,M) Table of contents for long posts (3+ h2s): heading ids added on the server at render, "In this note" list at the top (collapsible on phones, sticky on wide desktop). No change to stored content.
- B3 (S,S) Reading progress: a 2px olive bar at the top, scroll-driven, hidden for reduced motion. Very small script.
- B4 (M,S) Sources pattern: if an article ends with a heading named "Sources" or "References", style the list below it as a quiet numbered reference block. The owner just types a heading — no new field, no DB.
- B5 (S,S) End of article: replace the current stack (share, note, prev/next, back link) with one calm "Keep reading" block: one large next-read card + related grid; move share to a slim row. Rename "Back to articles" to "Back to blog" for consistency.
- B6 (S,S) Captions and images: figure captions in a smaller italic with sage rule; wide images may go slightly past the text column on desktop.
- B7 (N,S) Print styles: hide header/footer/share, black-on-white serif, show link URLs.

### 3. Motion and feedback
- C1 (S,S) Card hover: gentle cover zoom (1.02) and title underline; same focus look for keyboard users.
- C2 (N,S) Calm cross-fade between pages using the browser's built-in view transitions (no package), skipped for reduced motion and unsupported browsers.
- C3 (S,S) Check every public skeleton matches the final layout size (no jumps).

### 4. Navigation and discovery
- D1 (S,S) Search page: empty state with topic chips and "Recent notes"; no-results state with the query echoed, spelling hint copy and topic links; highlight matched words in titles.
- D2 (S,S) Visible breadcrumbs (Home › Topic) above article titles, matching the existing JSON-LD.
- D3 (S,S) Topic pages: short intro line from the topic description (already in the table) and article count.
- D4 (N,S) 404 page: add a search box and three latest notes.

### 5. Trust for a health site
- E1 (M,S) "Reviewed / Last updated" line made more visible next to the date, and the health note moved into a calm, consistent box near the top for long posts as well as the end.
- E2 (S,S) Footer: a short "How we write" line linking to Health note, plus About, Contact, Privacy, RSS and the year. Faceless brand kept.
- E3 (S,S) Contact page: show the form card and email in a two-column layout on desktop (form already built; still waiting on the real Web3Forms key and contact email).

### 6. Performance
- F1 (M,S) Preload only the LCP image (featured cover on home, cover on articles) with fetchpriority high; lazy-load all others.
- F2 (S,S) Fonts: subset to Latin, preload the heading font weight used above the fold, `font-display: swap` with matched fallback metrics to avoid text jump.
- F3 (S,M) Check the public JS bundle: make sure TipTap, sanitizer, dashboard and restore code never load on reader pages; lazy-load the contact form and the Blog dropdown logic if large.
- F4 (S,S) Long-lived cache headers for `/media/` images and font files.
Risk: none expected; each step is measured before and after in a 360px slow-network run.

### 7. Accessibility (WCAG 2.2 AA)
- G1 (M,S) Add a "Skip to content" link; check one `<main>` per page.
- G2 (M,S) Share buttons: "WhatsApp"/"Facebook" links should say they open in a new tab (screen-reader text); add `aria-live` for the "Link copied" message.
- G3 (S,S) Contrast pass on muted text over the sage-tinted health box; focus not hidden under the sticky header (2.2 "focus not obscured" — add scroll padding).
- G4 (S,S) Keyboard pass: Blog dropdown, mobile drawer focus trap and return, TOC links.

### 8. SEO and sharing
- H1 (M,S) RSS feed at `/rss.xml` (published only, linked in head and footer).
- H2 (S,S) Article schema: add `wordCount`, `articleSection`, `inLanguage`, image width/height; Organization logo on home.
- H3 (S,S) Favicon set: add 192px and 32px icons and a mask/monochrome icon to the manifest (generated from the existing 512 icon).
- H4 (S,S) Check WhatsApp/Facebook previews use the 1200px cover and stay under 300 KB.

### 9. Owner dashboard
- I1 (M,S) Pre-publish checklist in the editor: title, excerpt, cover with alt text, topic, every picture has alt text — warnings, not blocks.
- I2 (S,S) "View on site" link after publish, and a share-card preview (how the link looks on WhatsApp).
- I3 (S,S) Word count and live reading time in the editor footer; keyboard shortcut hints.
- I4 (S,M) Friendlier empty states and short "what this does" help text on Settings, Backup and Topics.
- A9 / I5 (N,M, DB optional) Scheduled publishing — needs a cron on Vercel and a column; recommend skipping for launch.

### 10. Premium details
- J1 (M,S) Microcopy pass: one voice ("note", "Blog"), consistent button verbs, date format everywhere.
- J2 (S,S) Icon and spacing audit against tokens; all icons 1.75 stroke.
- J3 Dark mode: recommend NOT adding for launch (brand is cream-first; doubles QA). Revisit later.
- Optional, not recommended: comments, newsletter, AI, social widgets — all add cost, accounts or tracking.

## Build steps (approve one at a time)

Step 1 — Reading experience (B1, B2, B3, B4, B5, B6, D2, E1, G2)
Touches: styles.css (.prose-article), reader-article.tsx, a new server helper for heading ids in article rendering, small TOC and progress components, articles.$slug.tsx. Flags: TOC ids must survive the sanitizer (added after sanitizing, on the server). No DB.

Step 2 — Home and discovery (A1, A2, A3, C1, D1, D3, D4, E2)
Touches: reader-home.tsx, reader-common.tsx (cards, leaf panels), reader-list.tsx, search.tsx, topics.$slug.tsx, reader-shell.tsx (footer), __root 404. No DB.

Step 3 — Speed, access and sharing (F1–F4, G1, G3, G4, H1–H4, B7, C2, C3)
Touches: __root.tsx, styles.css (print, scroll padding, fonts), public routes head(), new rss[.]xml route, public-seo.ts, site.webmanifest, new icon files, cache headers. Flags: view transitions and fonts must be measured for CLS/INP. No DB.

Step 4 — Owner comfort and consistency (I1–I4, J1, J2, E3)
Touches: dashboard editor and settings/backup/topics pages, contact page layout, microcopy across public components. No DB.

## Top 5 "wow" for least effort
1. Article typography polish with lead paragraph and pull quotes (B1).
2. Editorial featured story on the home page (A1).
3. Table of contents + reading progress bar (B2, B3).
4. Varied leaf panels so missing covers look intentional (A2).
5. Calm "Keep reading" end-of-article block (B5).

## Open decisions
- Agree to skip dark mode and scheduled publishing for launch?
- Real Web3Forms key and contact email still needed for the Contact page.
