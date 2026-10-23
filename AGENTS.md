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
