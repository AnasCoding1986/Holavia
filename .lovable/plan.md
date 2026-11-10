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
