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

- [ ] Diagnose loading with logs and browser evidence; report the exact cause
- [ ] Apply the smallest preview fix without redesign, auth, or database changes
- [ ] Store logo and favicon locally; remove the logo asset pointer
- [ ] Verify /, /login, and signed-out /dashboard; run relevant tests and inspect build results
