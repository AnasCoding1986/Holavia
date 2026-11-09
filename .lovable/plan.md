# Polish Step 4 — verification results (no files changed)

## 1. Item status
| Item | Status | What the user sees |
|---|---|---|
| I1 Pre-publish checklist | Done | Editor shows warnings for missing title, excerpt, topic, cover, cover alt, body picture alt. Never blocks publishing. |
| I2 After publish | Done | "View on site" link plus a share-card preview (cover or default image, title, excerpt, site name). |
| I4 Help text | Done | Short notes on Settings (shows within about 5 min), Backup (about once a month; restore never deletes), Topics (move articles before deleting). |
| J1 Dates | Done | One date style everywhere in the dashboard (e.g. "9 November 2026"). |
| J2 Icons/spacing | Done (no changes needed) | Audit found nothing off-system. |
| E3 Contact layout | Partly | Two-column on desktop is built, but only appears once a real Web3Forms key is set. With the placeholder key the form stays hidden. |
| /admin | Done | Visitor goes to the sign-in page; owner goes to the dashboard. Not indexed, blocked in robots. |
| Owner header link | Done (visitor side checked) | Visitors see no Dashboard or Login link. Owner sees "Dashboard" after the page loads (not checked live, see 5). |
| Dashboard stubs | Partly, by design | Small route stubs still ship on public pages because the router needs them; no editor or sanitizer code is in them. |
| Vercel cache headers | Done | vercel.json added. public/_headers still exists (Vercel ignores it). |

## 2. /admin
- Visitor at 360px and 1440px: /admin -> /login. Checked.
- Owner: /admin -> /dashboard according to the code. Not checked live: the database is an external Supabase project, so I cannot sign the test browser in as the owner.
- Visitor HTML from the server for "/": no "Dashboard" text and no /dashboard link. After the page loads, 0 Dashboard/Login links on /, /articles, /contact, /about, /search, at both widths.

## 3. Exact vercel.json
```text
{
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(icon-32|icon-192|icon-512|og-default)\\.png",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=604800" }]
    },
    {
      "source": "/site.webmanifest",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }]
    }
  ]
}
```

## 4. Fresh checks (run just now)
- Typecheck: exit 0, 0 errors.
- Build: exit 0 (three bundles built in 2.20s, 1.12s and 0.60s). Output went to a temporary folder so nothing in the project changed.
- Tests: 20 files, 135 of 135 passed.

## 5. Console and sideways scroll
- 360px and 1440px on /, /articles, /contact, /about, /search?q=sleep, /admin: 0 console errors; page width matches the screen width (no sideways scroll).
- Not checked, and why:
  - Owner signed-in view (Dashboard link, /admin to dashboard, checklist and share preview in the live editor): no owner session can be made in the test browser for an external Supabase project. Covered by unit tests only.
  - Real Vercel headers: the site isn't on Vercel yet; I only checked the config file.
  - Contact two-column layout: needs a real Web3Forms key.

## Open question
- Delete public/_headers, since vercel.json now does its job?
