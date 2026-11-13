# Holavia — Project Content Brief

Copy the block below in one click.

```markdown
# Holavia — Project Content Brief

## 1. Summary
**One line:** Holavia is a calm, phone-first health blog with a private dashboard that lets one owner write and publish without a developer.

**Elevator pitch:** Holavia is a quiet place to read about body, mind and soul. Readers get clean, easy-to-read articles that work well on a phone. The owner gets a simple private dashboard to write, add pictures, publish and manage the whole site alone.

## 2. Problem and solution (before → after)
- Before: publishing needed technical help. → After: the owner writes, adds pictures and publishes from one dashboard.
- Before: text pasted from Google Docs arrived messy. → After: pasted text is cleaned automatically, with a "Clean up formatting" button.
- Before: large photos slow pages down. → After: pictures are converted to small WebP files in three sizes before upload.
- Before: unfinished drafts could leak. → After: the database itself only shows published articles to the public.
- Before: shared links looked plain. → After: every page has its own title, description and share card.
- Before: losing work was a risk. → After: drafts autosave, and the whole site can be backed up to a file and restored.
- Before: readers saw admin links. → After: the public site shows no login or dashboard links at all.

## 3. Reader features
- **Home (/):** a short slogan from settings, a "Start reading" button, the featured article, and recent articles.
- **Blog (/articles):** all published articles, page by page. The menu calls it "Blog" with a sub-menu of topics.
- **Article page:** easy reading width, "In this note" table of contents, reading progress bar, reading time, picture captions, sources section, breadcrumbs, "Last updated" date, share links, and one large "Keep reading" card.
- **Topics (/topics, /topics/name):** each topic with its article count and its own article list.
- **Search (/search):** finds articles by words, highlights matches in titles, friendly empty state.
- **About, Contact, How we write (health note), Privacy:** text pages the owner edits. Contact has a form with validation, a spam trap and clear sending/success/error states.
- **RSS feed (/rss.xml):** for feed readers; found automatically, not shown as a footer link.
- **Friendly 404 and error pages,** skeleton loading shapes, and print-friendly article styles.

## 4. Owner features (no developer needed)
- **Overview:** counts and quick links to every tool.
- **Articles:** list, create, edit, publish, unpublish (with confirmation), feature one article, delete.
- **Editor:** rich text, pictures, live preview, autosave, pre-publish checklist, "View on site" link and share-card preview.
- **Pictures:** upload, alt text, captions, and a library to reuse pictures.
- **Topics:** add, rename, reorder and remove topics (must move articles first).
- **Pages:** edit About, Contact, How we write and Privacy.
- **Settings:** site name, slogan, welcome text, contact email and more.
- **Backup:** download the whole site as one file; restore it later.
- **Account:** change password; sign out on every device.
- **/admin:** a private address that sends the owner to the dashboard or the login page.

## 5. Hidden smart details
- **Paste cleaning:** removes empty spacer lines and turns leftover markdown symbols into real headings and lists. Why: pasted writing looks right without manual fixing.
- **Safe autosave:** a save only marks the draft "saved" if nothing changed while it was saving. Why: no typing is ever silently lost.
- **Published articles don't autosave:** edits to live articles stay local until saved. Why: half-finished edits never go public by accident.
- **Picture compression:** pictures become WebP at 480, 960 and 1600 px wide, with photo location data removed. Why: fast pages and better privacy.
- **Picture addresses that can move:** content stores a short /media/... path, not a storage link. Why: storage can change without rewriting articles.
- **Pictures rebuilt on the server:** picture markup is rebuilt from the picture library before saving. Why: nothing unsafe can sneak in through picture code.
- **Pre-publish checklist:** warns about missing title, summary, topic, cover or alt text, but never blocks. Why: helpful reminder, not a gate.
- **Only one featured article:** the database allows just one. Why: the home page never shows conflicting highlights.
- **Published date never changes:** set once on first publish. Why: honest dates for readers and search engines.
- **"Last updated" only on real edits:** featuring or unpublishing doesn't change it. Why: the date means the words changed.
- **Reading time:** worked out at about 200 words per minute. Why: readers know what to expect.
- **Clean slugs:** web addresses made from titles and kept unique. Why: readable, shareable links.
- **Safe restore:** restore only adds or updates, never deletes, and undoes its own changes if it fails. Why: a bad file can't wipe the site.
- **Share-image size check:** too-large share images fall back to a default. Why: link previews keep working on social apps.
- **Deleting a picture from an article keeps it in the library.** Why: nothing is lost by mistake.

## 6. Security and trust
- **Drafts stay private:** database rules (RLS) only let the public read published articles.
- **Owner-only access:** every dashboard action checks on the server that the user is signed in and has the owner role.
- **Row Level Security (RLS):** turned on for every table, so rules hold even if someone skips the website.
- **HTML sanitizing:** saved content is cleaned with a strict list of allowed tags (p, h2, h3, strong, em, ul, ol, li, a, blockquote, figure, img, figcaption, br).
- **No public sign-up:** there is exactly one owner account and no way to create others from the site.
- **No admin links in public:** readers never see a login or dashboard link.
- **No master database key used:** the app uses only the public browser key plus the owner's session.
- **Private pages hidden from search:** dashboard, login and admin pages are marked noindex and blocked in robots.txt.

## 7. Performance, SEO, sharing, accessibility
- **Performance:** pages render on the server; fonts are self-hosted and preloaded; logo and pictures are small WebP files; cover images load early; editor code never loads on public pages; public pages and files are cached.
- **SEO:** unique title and description per page, canonical links, sitemap, robots.txt, structured data (website, organization, blog post, breadcrumbs), branded 404 page, indexing only on the real live address.
- **Sharing:** Open Graph and Twitter cards with the article cover or a default image.
- **Accessibility:** one main heading per page, alt text on pictures, labelled fields, keyboard navigation, clear two-tone focus ring, tap targets at least 44 px, no sideways scroll from 360 px, respects reduced-motion settings, colours chosen for readable contrast.

## 8. Tech stack
- **TanStack Start + React 19:** full-stack framework with server rendering for fast, crawlable pages.
- **Tailwind CSS 4:** design tokens in one place for consistent styling.
- **Supabase (Postgres + Auth):** database, login and row-level security in one service.
- **TipTap v3:** reliable rich-text editor without markdown.
- **sanitize-html:** strict cleaning of saved HTML.
- **Zod:** checks every input on the server.
- **TanStack Query:** data loading and caching in the browser.
- **Lucide icons:** one consistent line-icon set.
- **Fraunces + Source Sans 3:** warm serif headings and readable body text, self-hosted.
- **Web3Forms:** contact form delivery without a mail server.
- **Vitest + Playwright:** automated tests and browser checks.
- **Vercel (hosting target):** cache rules defined in vercel.json.

## 9. Extras beyond the original brief
RSS feed; /admin shortcut; pre-publish checklist; share-card preview; "View on site" link; reading progress bar; table of contents; "Clean up formatting" button; search highlighting; print styles; backup and restore; sign out everywhere; contact form; style guide page for the dashboard; app icons and web manifest; Vercel cache rules; route-shaped skeleton loading.

## 10. Hard problems solved
- Editor did not open after "New article" because a page layout was missing a slot for child pages; fixed by splitting the list into its own page.
- Google Docs pastes arrive as HTML, so markdown symbols were not converted; conversion now runs after HTML cleanup.
- A button component crashed when combined with a loading spinner; fixed.
- Restore's "undo on failure" broke on a calculated database column; fixed by excluding it.
- Backup and restore moved into the browser to avoid hosting upload limits.
- Deeper pagination pages returned server errors; they now return a proper 404.
- Deleting a picture in the editor did not always stick after saving; fixed in the save and change-tracking logic.
- "Last updated" changed when featuring or unpublishing; fixed with a database trigger that ignores those changes.
- Readers could see a dashboard link when the owner was signed in on the same browser; removed completely.
- Backup is merge-only because the database API has no multi-step transactions.

## 11. Honest status
**Complete:** public site, dashboard, editor, pictures, topics, pages, settings, backup/restore, login/password reset/change password, SEO, sharing, accessibility work. Last test run: 135 automated tests passed; typecheck and build passed.

**Pending before launch:**
- PENDING: set the live site address on the host so indexing and share links use it.
- PENDING: keep-alive for the free database plan, which can pause when idle (not built).
- PENDING: transfer hosting, database and code accounts to the client.
- PENDING: final text for About and How we write pages (not verified).
- PENDING: send one real contact-form test message (not verified).
- PENDING: test the password-reset email end to end (not verified).
- PENDING: add the site to Google Search Console and submit the sitemap.
- PENDING: decide whether to remove a leftover headers file that Vercel ignores.
- Known limits: the picture storage bucket is public, so a draft's picture is reachable if someone knows its exact address; backups include text and picture records but not the picture files themselves.

## 12. Fifteen content angles
1. "One owner, zero developers, a full blog." — small business owners — owner dashboard covers every task.
2. "Why your drafts should be private at the database, not the button." — developers — RLS on every table.
3. "Pasting from Google Docs shouldn't break your website." — clients — automatic paste cleaning.
4. "Autosave that never lies about 'Saved'." — developers — save marked done only if no edits happened meanwhile.
5. "Your photos are heavier than your words." — small business owners — WebP in three sizes, location data removed.
6. "A checklist that warns but never blocks." — clients — pre-publish checklist.
7. "Why the published date should never change." — developers — date set once on first publish.
8. "A calm website is a design decision." — clients — tokens, warm serif, generous space, motion only for feedback.
9. "No login link on the public site. On purpose." — small business owners — hidden admin, /admin shortcut.
10. "A restore button that can't delete your site." — developers — merge-only restore with undo.
11. "SEO is a set of small habits, not a plugin." — clients — titles, sitemap, structured data, share cards.
12. "Built for a 360-pixel phone first." — clients — no sideways scroll, 44 px tap targets.
13. "Only one featured article, enforced by the database." — developers — unique featured rule.
14. "Bugs I fixed this month and what they taught me." — developers — section 10.
15. "What 'finished' really means before launch." — small business owners — honest pending list.

## 13. Glossary
- **Server rendering:** the page is built before it reaches you, so it loads fast and search engines can read it.
- **Dashboard:** the private area where the owner manages the site.
- **Draft / published:** a draft is private; published is public.
- **RLS (Row Level Security):** database rules deciding who can see each row.
- **Sanitizing:** removing unsafe code from text before saving.
- **Slug:** the readable part of a web address, like /articles/better-sleep.
- **WebP:** a modern picture format that is smaller than JPEG.
- **Alt text:** a short description of a picture for screen readers.
- **Open Graph / share card:** the preview shown when a link is shared.
- **Sitemap:** a list of pages for search engines.
- **robots.txt:** tells search engines which pages to skip.
- **Structured data (JSON-LD):** hidden labels that help search engines understand a page.
- **noindex:** asks search engines not to list a page.
- **RSS:** a feed apps use to follow new posts.
- **Keep-alive:** a small regular request that stops a free database from pausing.
- **Cache:** a saved copy that makes repeat visits faster.

## Checklist
- [x] All 13 sections are present
- [x] No secrets, IDs or personal client details are included
- [x] No invented metrics
- [x] Pending items are clearly marked as pending
```
