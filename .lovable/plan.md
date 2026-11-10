# Holavia — what is actually built (read-only audit)

Taken from the current code: 29 route files, the server functions, the components and 20 test files. No code changed. Nothing was run against the database.

## 1. Public site

| Name | Route / file | What it does | Status |
|---|---|---|---|
| Home | `/` — reader-home.tsx | Hero with the tagline from Settings, a welcome line and a "Start reading" button. Under it: the featured article, the latest articles and topic links. The icon is hidden on phones | complete |
| Blog list | `/articles` | Published articles as cards, 12 per page, with page links. A page number past the end gives a 404 | complete |
| Article page | `/articles/$slug` | Full article with cover, breadcrumbs, published and "Last updated" dates, reading time, "In this note" contents, reading progress bar, Sources styling, share links, one "Keep reading" card and print styles | complete |
| Topics list | `/topics` | All topics with article counts | complete |
| Topic page | `/topics/$slug` | Published articles in one topic, with pages | complete |
| Search | `/search?q=` | Full-text search over published articles. Results are paginated, and matching title words (including word starts) are highlighted. Has an empty state. Not indexed by search engines | complete |
| About / Health note / Privacy | `/about`, `/health-note`, `/privacy` | Show the owner-edited page text | complete. Privacy has real text. About and Health note show whatever is saved in the database |
| Contact | `/contact` | Page text and contact email, plus a Web3Forms form: validation, a hidden spam trap, and sending/success/error states. Two columns on desktop | complete. The form key is now set in .env, but a real message has not been sent in this audit |
| Header menu | reader-shell.tsx | Logo, "Blog" dropdown listing the topics from the database (an indented list on phones), About and Contact. No login or Dashboard link | complete |
| Footer | reader-shell.tsx | About, Contact, How we write and Privacy, plus social links from Settings when present. No RSS link | complete |
| Picture links | `/media/$` | Sends `/media/yyyy/uuid/width.webp` on to the stored file | complete |
| RSS feed | `/rss.xml` | Published-only feed with absolute links, cached for 1 hour. Found through the page head | complete |
| Loading / error / 404 | reader-pending.tsx, error-page.ts, __root | Loading placeholders shaped like each page, a branded 404 and a branded error page | complete |
| Public caching | public-path.ts, vercel.json | Public pages get short cache headers. Hashed files are cached for 1 year | complete. `public/_headers` repeats this and Vercel ignores it |

## 2. Owner dashboard (`/dashboard`, owner only, not indexed)

| Name | Route | What it does | Status |
|---|---|---|---|
| Overview | `/dashboard` | Article counts, the 5 latest articles and quick links | complete |
| Articles list | `/dashboard/articles` | 20 per page. Filter by text, status and topic. Create, open and delete articles | complete |
| Article editor | `/dashboard/articles/$id` | See section 3 | complete |
| Pictures | `/dashboard/pictures` | Picture library, 24 per page: upload, edit alt text and caption, see where a picture is used, delete | complete |
| Topics | `/dashboard/topics` | Create, rename, reorder and delete topics. A topic can't be deleted while articles use it | complete |
| Pages | `/dashboard/pages`, `/dashboard/pages/$slug` | Edit the 4 fixed pages: about, contact, health-note and privacy | complete |
| Settings | `/dashboard/settings` | Site name, tagline, home welcome, contact email and social links (Facebook, Instagram, YouTube, X, LinkedIn, WhatsApp) | complete |
| Backup | `/dashboard/backup` | Download a full backup file in the browser. Restore merges by id and never deletes. Shows the last backup date | complete |
| Account | `/dashboard/account` | Change password, and sign out on every device (with a confirmation) | complete |
| Style guide | `/dashboard/style-guide` | Shows the design tokens and components | complete. This is a developer tool, not a feature for the owner |
| Log out | dashboard sidebar | Signs out on this device | complete |

## 3. Article editor

| Name | Where | What it does | Status |
|---|---|---|---|
| Toolbar | article-editor.tsx | Bold, Italic, H2, H3, bullet list, numbered list, quote, add/edit link, remove link, insert picture, undo, redo, "Clean up formatting" | complete |
| Paste handling | paste-normalize.ts | Removes empty spacer paragraphs and leftover Word/Google Docs styling. Turns markdown symbols (#, **, -, 1.) into real formatting | complete |
| Autosave | articles.$id.tsx | Saves a draft 1.5 s after typing stops. A save never marks newer edits as saved. Shows unsaved-changes state | complete |
| Published edits | updatePublishedFn | Edits to a published article stay unsaved until the owner saves them on purpose | complete |
| Preview | article-preview.tsx | Shows the article with the public styles. Escape closes it | complete |
| Slug | slug.ts | Made from the title, unique, and editable | complete |
| Reading time | reading-time.ts | About 200 words per minute | complete |
| Publish / unpublish | setArticleStatusFn | The publish date is set once and never changes. Unpublishing asks for confirmation | complete |
| Feature | setArticleFeaturedFn | Only one article can be featured | complete |
| Pre-publish checklist | publish-checklist.ts | Warns about a missing title, excerpt, topic, cover, cover alt text or picture alt text. Never blocks publishing | complete |
| After publish | publish-panel.tsx | "View on site" link and a share-card preview | complete |
| Safety | sanitize-article.ts, article-figures.ts | HTML is cleaned on the server against an allowlist. Picture markup is rebuilt from the images table | complete |

## 4. Pictures

| Name | Where | What it does | Status |
|---|---|---|---|
| Upload | picture-uploader.tsx, image-process.ts | Accepts JPEG, PNG, WebP and HEIC up to 25 MB. Converts in the browser to WebP at 480, 960 and 1600 px and removes photo metadata (EXIF) | complete |
| Alt text and caption | images table | Alt text is required. Caption is optional | complete |
| Picker | picture-picker.tsx | Choose a cover or a body picture from the library, or upload a new one | complete |
| Display | picture.tsx | Responsive sizes. The cover loads first | complete |
| Share images | share-image.server.ts | Uses the cover only when it is under 300 KB. Otherwise uses the default share image | complete |

## 5. Topics, pages, settings, backup, account
All covered in section 2. Every action checks on the server that the caller is the owner (requireOwner).

## 6. Sign-in and protection

| Name | Route | What it does | Status |
|---|---|---|---|
| Login | `/login` | Email and password. Signs out anyone who is not the owner. Not indexed | complete |
| Reset password | `/reset-password` | Sends a reset email, then sets a new password from the link | complete. The email itself depends on the Supabase email setup, which this audit did not check |
| Change password | `/dashboard/account` | Asks for the new password twice | complete |
| Route protection | dashboard/route.tsx, require-owner.ts, database rules | The browser checks the session and owner role before showing the dashboard. Every server action checks again, and database rules (RLS) enforce it | complete |
| `/admin` | admin.tsx | Sends the owner to the dashboard and everyone else to login. Blocked in robots.txt | complete |
| No public sign-up | — | There is no sign-up anywhere | complete |

## 7. SEO and sharing

| Name | Where | What it does | Status |
|---|---|---|---|
| Meta tags | public-seo.ts, each public page | Each page has its own title, description and canonical link | complete |
| Share cards | same | Open Graph and Twitter tags, using the cover or og-default.png | complete |
| Sitemap | `/sitemap.xml` | Lists the published pages | complete |
| Robots | `/robots.txt` | Allows indexing only on the live site address. Blocks /dashboard and /admin | complete |
| Structured data | public-seo.ts | WebSite, Organization, BlogPosting and BreadcrumbList | complete |
| Noindex | middleware | Applied to /search, /login, /reset-password, /dashboard, /admin, preview addresses and error pages | complete |
| Icons | public/ | Favicon (32 px), 192 px, 512 px and the web app manifest | complete |

## 8. Design system and UX

| Name | Where | What it does | Status |
|---|---|---|---|
| Design tokens | styles.css | Color tokens, a spacing scale from 4 to 96, one set of corner radii and one shadow | complete |
| Fonts | styles.css | Fraunces for headings and Source Sans 3 for body text. Served from the site, preloaded, with matching fallback fonts | complete |
| Shared pieces | src/components | Logo, TopicChip, StatusChip, ArticleCard, EmptyState, ConfirmDialog, Picture | complete |
| Accessibility | site-wide | Visible two-tone focus ring, 44 px tap targets, one h1 per page, labelled fields, screen-reader text on share links | complete |
| Motion | styles.css | Motion only as feedback, and none when the device asks for reduced motion | complete |
| Small screens | site-wide | Checked down to 360 px with no sideways scroll | complete |
| Unused UI kit | src/components/ui | About 45 standard building blocks from the starter template, most not used | not a feature |

## 9. Built beyond the original brief
RSS feed. `/admin` shortcut. Pre-publish checklist and share-card preview. Reading progress bar and "In this note" contents. "Clean up formatting" button. Search highlighting. Print styles. Backup and restore. Sign out on every device. Web3Forms contact form. Style guide page. Brand icons and web app manifest. Vercel cache settings.

## Verification summary

**Looks unfinished**
- About and Health note text was not checked in this audit. Their content is whatever is saved in the database.
- The contact form has a key, but no test message was sent.
- The reset-password email was not tested end to end.

**Exists but can't be reached from the menus**
- `/admin` must be typed in by hand. This is on purpose.
- `/rss.xml` has no visible link. This is on purpose.
- A spare "placeholder page" component exists but is not used anywhere.
- About 45 template UI building blocks are unused.

**Behaves differently from its name**
- The menu says "Blog", but the address is `/articles`.
- The "Style guide" item in the owner menu is a developer reference, not an owner tool.
- `public/_headers` does nothing on Vercel. `vercel.json` handles caching.
- Published articles don't autosave. Only drafts do.

---

# Part 2 — Backend technical inventory (read-only)

Taken from the code and from read-only queries on holavia-prod. No secret values are shown.

## 1. Database

| Table | Columns (type) | Constraints / keys | Why it matters |
|---|---|---|---|
| topics | id uuid, name text, slug text, sort_order int, created_at timestamptz | PK id; slug unique | Owner-editable Body/Mind/Soul list, with a fixed order |
| articles | id uuid, title, slug, excerpt, body_json jsonb, body_html, body_text, status text, topic_id uuid, cover_image_id uuid, featured bool, published_at, reading_time_minutes int, created_at, updated_at, search tsvector | PK; slug unique, lowercase-hyphen pattern; status is draft or published; reading time at least 1; topic FK **RESTRICT**; cover FK **SET NULL** | Main content. A topic can't be deleted while articles use it, and deleting a picture never deletes an article |
| images | id, storage_path, alt_text, caption, width, height, widths int[], bytes int, created_at | PK | Picture details. Files live in storage |
| pages | slug (PK), title, body_json, body_html, updated_at | slug only about / contact / health-note / privacy | Fixed static pages |
| site_settings | id int, blog_title, tagline, home_welcome, footer_text, social_links jsonb, contact_email, profile_image_id, default_share_image_id, last_backup_at, updated_at | id must be 1 (single row); two image FKs SET NULL | Site-wide settings |
| user_roles | id, user_id, role app_role | (user_id, role) unique; user_id → auth.users ON DELETE CASCADE | Holds the single owner role |

**Indexes:** unique slugs; GIN index on articles.search (full-text search); unique partial index `featured = true` (the database itself allows only one featured article); (status, published_at desc) for public lists; topic_id.

**Enum:** app_role = `owner` only.

**Functions and triggers**

| Name | What it does |
|---|---|
| has_role(user, role) — SECURITY DEFINER | Checks the role without RLS loops. Used by every policy |
| articles_before_write (insert/update) | Sets published_at on first publish and never changes it. Makes a draft unfeatured |
| set_updated_at (articles, pages, site_settings) | Updates the "updated" time. For articles, only real content changes count; status and featured changes don't |

## 2. Security

| Table | Public (anon) | Owner | Others signed in |
|---|---|---|---|
| articles | read only where status = published | full access | published only |
| topics, pages, site_settings, images | read all | full access | read |
| user_roles | none | read own row | read own row; insert, update and delete are denied for everyone |

- **RLS is on for all 6 tables.**
- **Drafts:** the public policy filters to `status = 'published'`. Public server reads also add a published-only filter, so drafts are blocked in both places.
- **Owner check:** `requireOwner` middleware (src/lib/require-owner.ts) checks the session, then calls has_role as that user. Otherwise it returns 403.
- **GRANTs:** my read query couldn't list the table grants, so this audit did not confirm them. Public reads and owner writes work in the app, so the grants needed for that exist.

## 3. Auth

| Item | Detail |
|---|---|
| Method | Supabase email and password only. No sign-up screen, no OAuth |
| Session | Kept in browser storage. `attachSupabaseAuth` (src/start.ts) sends the token with each dashboard request |
| Server check | `requireSupabaseAuth` checks the token with Supabase, then `requireOwner` checks the role |
| Page gate | `/dashboard` is client-only. Its beforeLoad checks the session and owner role |
| Login | Signs out any account that is not the owner |
| Reset / change password | `resetPasswordForEmail` and `updateUser`. Sign out everywhere uses `signOut({scope:"global"})` |

## 4. Server functions and routes

| Group | Functions | Who can call | Validation |
|---|---|---|---|
| articles.functions.ts | listTopics, listArticles, getArticle, createDraft, saveDraft, updatePublished, setArticleStatus, setArticleFeatured, deleteArticle, overviewStats | owner | zod input checks, slug rules, server-side cleaning of HTML, picture markup rebuilt |
| site.functions.ts | listTopicsWithCounts, create/update/move/deleteTopic, listPages, getPage, savePage, getSettings, saveSettings | owner | zod (settings-schema), fixed page slugs |
| images.functions.ts | listImages, getImage, createImage, updateImage, imageUsage, deleteImage | owner | storage path pattern, alt text required |
| backup.functions.ts | backupStatus, markBackup | owner | — |
| public.functions.ts | publicSettings, publicReader | anyone | publishable key only, published-only, page numbers checked |
| seo.functions.ts | siteRuntime | anyone | returns only the site address and the indexing decision |
| Server routes | /media/$, /rss.xml, /sitemap.xml, /robots.txt | anyone | media path pattern; published-only data |

There are no `/api/public` routes, no webhooks and no Supabase Edge Functions.

## 5. Storage

| Item | Detail |
|---|---|
| Bucket | `images`: public read, 3 MB limit, only image/webp allowed |
| Policies | Only the owner can upload, update or delete, and only .webp files |
| Processing | In the browser (image-process.ts): JPEG, PNG, WebP or HEIC up to 25 MB in, WebP out at 480, 960 and 1600 px, photo metadata removed |
| References | Content stores only `/media/yyyy/uuid/width.webp`. The /media route redirects to storage, so storage could move without changing content |

## 6. Content safety
sanitize-html allowlist: p, h2, h3, strong, em, ul, ol, li, a, blockquote, figure, img, figcaption, br. Links allow only href, rel and target, with only http, https or mailto. Pictures must point to local `/media/` addresses. Anything else is removed. Cleaning runs on the server for articles, pages and restore.

## 7. Performance and reliability

| Item | Detail |
|---|---|
| HTML cache | Short cache for allowlisted public pages. Never for logged-in pages, the dashboard, server calls or errors |
| Assets | vercel.json: hashed files cached 1 year; icons 1 week; manifest 1 day |
| RSS | cached for 1 hour |
| Share image check | file size checked once per image version |
| Pagination | public lists 12 per page, search 9, dashboard articles 20, pictures 24 |
| Keep-alive | **None.** There is no scheduled ping, so a free Supabase project can pause after a week without activity |
| Backup | in the browser: a zip download (fflate) of all tables. Picture files are not included |
| Restore | merge-only upsert in the order topics → images → articles → pages → settings. Never deletes rows. Undoes its own writes if something fails |

## 8. Environment variables (names only)

| Name | Where | Client-safe? |
|---|---|---|
| VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID | .env | yes |
| VITE_WEB3FORMS_ACCESS_KEY | .env | yes (Web3Forms keys are meant to be public) |
| SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_PROJECT_ID | .env, server | yes (not secret) |
| SITE_URL | host setting | yes. It decides indexing and canonical links. Must be set on Vercel |
| SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, LOVABLE_CRON_SECRET | Lovable integration secrets, not used by app code | **no.** Never expose them |

## 9. Main packages

| Package | Use |
|---|---|
| @tanstack/react-start, react-router, react-query | framework, routing, data cache |
| react / react-dom 19 | UI |
| @supabase/supabase-js | database and sign-in |
| @tiptap/* | article and page editor |
| sanitize-html | HTML cleaning |
| zod, react-hook-form, @hookform/resolvers | checking inputs |
| fflate | backup zip |
| tailwindcss, tw-animate-css, clsx, tailwind-merge, class-variance-authority | styling |
| @radix-ui/*, sonner, vaul, cmdk | dialogs, menus, toasts (template kit) |
| lucide-react | icons |
| @fontsource-variable/fraunces, source-sans-3 | self-hosted fonts |
| date-fns | dates |
| recharts, embla-carousel-react, react-day-picker, input-otp, react-resizable-panels | **template leftovers, not used by the app** |
| vitest, testing-library, jsdom, eslint, prettier | 20 test files, lint |

## 10. Built beyond the brief
Backup and restore with undo. Picture usage check before delete. Share image size check. RSS feed. Host-based indexing gate. Database-level single-featured index. Publish checklist. Sign out everywhere. `/admin` shortcut.

## Risks and gaps

**Tables without RLS:** none (all 6 have RLS on).

**Security risks**
1. The `SUPABASE_SERVICE_ROLE_KEY` secret is stored as a Lovable integration secret. App code never uses it (an ESLint rule blocks importing `client.server`), but it exists. Never copy it to Vercel.
2. The `images` bucket is public. Anyone with an address can open any uploaded picture, including ones only used in drafts.
3. Table grants could not be listed by my read query, so this audit has not confirmed them.
4. Supabase Auth settings (sign-ups disabled, email confirmation, password rules, redirect URLs) were not checked here. Public sign-up must be turned off in the Supabase dashboard; the app only hides it.
5. `has_role` can be called by any signed-in user. That is low risk, because it only answers yes or no.

**Not production-ready**
- No keep-alive, so a free-tier project can pause.
- Backups don't include picture files.
- Picture compression happens only in the browser. The server checks only the file type and size limit, not the pixel size.
- `SITE_URL` must be set on Vercel, or the site stays noindex.
- `public/_headers` does nothing on Vercel. Unused template packages make installs bigger.

---

# Part 3 — SEO report (separate)

| # | SEO task | Where in the code | What it does | Status |
|---|---|---|---|---|
| 1 | Page titles and descriptions | public-seo.ts, each public page file | Gives every public page its own title and description, written from the page's content | complete |
| 2 | Canonical links | public-seo.ts (leaf pages only) | Gives each page one full official address, so Google doesn't treat copies as separate pages | complete |
| 3 | Open Graph and Twitter cards | public-seo.ts | Links shared on WhatsApp, Facebook, X and LinkedIn show a title, a summary and a picture | complete |
| 4 | Share image size guard | share-image.server.ts | Uses the article's cover only when it is under 300 KB, otherwise the default share picture (og-default.png), so previews still appear | complete |
| 5 | Article dates | article page head | Adds the published and modified dates for search engines and social sites | complete |
| 6 | Structured data (JSON-LD) | public-seo.ts | Adds WebSite, Organization (with logo), BlogPosting (headline, dates, word count, section, language, image) and BreadcrumbList | complete |
| 7 | Sitemap | /sitemap.xml | Lists the home page, the blog, published articles, topics and static pages, with last-changed dates | complete |
| 8 | robots.txt | /robots.txt | Allows crawling only on the live site address. Blocks /dashboard and /admin and points to the sitemap | complete |
| 9 | Indexing gate | start.ts middleware + SITE_URL | Adds noindex on preview addresses, /search, /login, /reset-password, /dashboard, /admin and error pages | complete |
| 10 | Real 404s | __root, error-page.ts | Unknown addresses and page numbers past the end get a branded page with a true 404 status, which tells Google the page doesn't exist | complete |
| 11 | Error page | error-page.ts | Branded error page that is kept out of search results | complete |
| 12 | Content rendered on the server | public pages | The text is already in the HTML that crawlers fetch, with no waiting for scripts | complete |
| 13 | One h1 per page, real headings | reader components | A clear heading order helps search engines and screen readers | complete |
| 14 | Alt text on pictures | images table, editor | Every picture must have alt text; the publish checklist warns when it's missing | complete |
| 15 | Clean addresses | slug.ts | Short readable addresses like /articles/sleep-better-tonight | complete |
| 16 | Speed (Core Web Vitals) | fonts, logo WebP, cover preload, code-splitting | Measured in this project: LCP about 2.4 s on home and articles, CLS 0. Google uses speed in ranking | complete |
| 17 | Caching | public-path.ts, vercel.json | Fast repeat visits. Logged-in pages are never cached | complete |
| 18 | RSS feed | /rss.xml + head link | Feed readers can find new articles | complete |
| 19 | Icons and web app manifest | public/ | Shows the site icon in browser tabs, on phone home screens and in some search results | complete |

## Still needed (outside the code)
1. **Set `SITE_URL` on Vercel** to the real address. Without it, every page stays noindex, which is a safety default.
2. **Add the site to Google Search Console**, verify it and submit `/sitemap.xml`.
3. **Optional:** Bing Webmaster Tools. Test share cards with the Facebook and LinkedIn preview tools after publishing.
4. **Content:** finish the About and Health note texts and publish more articles. A site with 1 published article has little for search engines to rank.

## Not done (not in the brief)
No analytics or tracking. No multiple languages (hreflang). No author pages. No FAQ markup.
