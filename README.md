# Holavia

A publishing platform for a health and wellbeing blog: a public reading site, and a private dashboard where the owner writes, edits and publishes without touching code.

**Live site:** [holavia.org](https://holavia.org)

## What it does

**For readers**
- Articles by topic, search, table of contents and reading time
- RSS feed, sitemap, structured data and share images
- Contact form, privacy and health-note pages

**For the owner**
- Rich-text editor with draft autosave, preview and a pre-publish checklist
- Clean paste from Google Docs
- Picture library with alt text, and a check before deleting a picture in use
- Topics, pages and site settings
- Backup and restore

## Engineering notes

- **Access control:** dashboard server functions check the owner role on the server (`src/lib/require-owner.ts`), and row-level security enforces the same rule in the database.
- **Safe article HTML:** bodies are sanitized on the server against an allowlist that matches the editor's features (`src/lib/sanitize-article.ts`).
- **Images:** resized, stripped of metadata and converted to WebP in the browser before upload.
- **Publish dates:** decided by a database trigger, so no screen can set them by accident.

## Stack

React 19, TypeScript, TanStack Start, Tailwind CSS, TipTap, Supabase (PostgreSQL, Auth, Storage), Vitest

## Run it locally

```sh
npm install
npm run dev
npm test
```

The app needs its own Supabase project. Apply the files in `supabase/migrations`, then set the values in `.env`. The keys in this repository are publishable browser keys, not secrets.

## Credits

Crafted by [Anchorstack](https://anchorstacklabs.com). Built with [Lovable](https://lovable.dev). Holavia's name, logo and articles belong to their owner and are not licensed for reuse.
