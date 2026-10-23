# Holavia — Verification report and Step 1 plan

## Findings (read-only, nothing changed)

1. **Stack**: TanStack Start 1.168.60 (SSR), TanStack Router 1.170.41, React 19.2.8, Tailwind CSS 4.3.3, Vite 8.1.5, Nitro 3.0.260603-beta (dev dep), TypeScript 5.8, Vitest 4. Template: `tanstack_start_ts_current`.
2. **Backend**: `.env` (4 entries) and `supabase/config.toml` both point to ref `cwbjwabvqadewvbswxcd`. No Lovable Cloud project config was found besides this external link; Cloud status could not be read directly from a settings API, only inferred from files.
3. **Supabase files** (`src/integrations/supabase/`):
   - `client.ts` — browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; SSR fallback: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
   - `auth-middleware.ts` — server: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
   - `client.server.ts` — server-only admin client reading `SUPABASE_SERVICE_ROLE_KEY` (not set in `.env`, never `VITE_`, not imported anywhere).
   - `previewAuthStorage.ts` — preview session storage helper.
   - `types.ts` — **missing**.
   - Browser uses only URL + publishable key. One caveat: `client.server.ts` references service_role server-side.
4. **Structure**
```text
src/
  routes/ __root.tsx, index.tsx (placeholder), README.md
  integrations/supabase/ client.ts, client.server.ts, auth-middleware.ts, previewAuthStorage.ts
  components/ui/ (shadcn set)
  hooks/use-mobile.tsx
  lib/ utils.ts, error-*.ts
  router.tsx, start.ts, server.ts, routeTree.gen.ts
  test/ app-routing.test.tsx, setup.ts
supabase/config.toml
```
5. **Packages**: none of the 9 are installed.
6. **Typecheck: failing** — 6 errors: `@supabase/supabase-js` not found and `./types` not found in client.ts, client.server.ts, auth-middleware.ts.
7. **Auth / sign-up**: none. No auth pages, no signUp calls, no user creation code.

## Checklist
- Cloud disabled: yes (inferred from files; not confirmed via settings)
- External Supabase ref matches: yes
- service_role absent: no from browser/env; referenced only in unused server file `client.server.ts`
- Migrations run: none
- Build status: failing (6 type errors)
- Missing packages: @supabase/supabase-js, @tiptap/react, @tiptap/pm, @tiptap/starter-kit, @tiptap/extension-link, @tiptap/extension-image, @tiptap/extension-placeholder, sanitize-html, @types/sanitize-html

## Proposed Step 1 (not executed)
1. `bun add @supabase/supabase-js @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extension-link @tiptap/extension-image @tiptap/extension-placeholder sanitize-html` and `bun add -d @types/sanitize-html`.
2. Generate `src/integrations/supabase/types.ts` from the empty `public` schema of `cwbjwabvqadewvbswxcd` (empty Tables/Views/Functions).
3. Decide on `client.server.ts`: delete it (owner-only app needs no admin client) or keep it unused — your call.
4. Confirm green typecheck. No migration, no Cloud, no auth UI.
