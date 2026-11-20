# Report: Publish date ("published at") behaviour

## 1. Summary
Articles carry a publish date (`published_at`) that readers see on the article page and that decides the order of the home "Latest" list and the Blog list. The rule changed so that re-publishing an article gives it a fresh date, while edits, unpublishing and backup restores keep the existing date. Only one database function was changed; no app code changed.

## 2. Background
- Before: the date was set once, on the very first publish, and never changed again — even if the article was unpublished and published again months later.
- Client requirement: an article that is unpublished and later re-published should appear as newly published (new date, back at the top of the lists).
- Extra requirement (added during review): restoring a backup into a new, empty database before launch must keep every article's original date.

## 3. Final rule
| Situation | What happens to the publish date |
|---|---|
| New article saved as draft | Stays empty |
| New article inserted as published with a date (e.g. restore) | Original date kept |
| New article inserted as published without a date | Set to the current time |
| Draft -> published (first publish or re-publish) | Set to the current time |
| Editing a published article (title, text, cover, etc.) | Unchanged |
| Published -> draft (unpublish) | Unchanged (replaced on next publish) |
| Any edit to a draft | Unchanged |

Unchanged extras:
- A draft can never be "featured" (featured is switched off on unpublish), same as before.
- The "last updated" date logic is untouched.

## 4. Single source of truth
- Only the database decides the publish date. The app never sends it.
- Code check: searched the whole app; no screen or server action writes the publish date. The editor save code keeps its comment stating the date is set by the database only.
- Backup files include the date so restores can keep it; this is the one intended path that supplies a date, and only the owner can write data (access rules).

## 5. Process followed
1. Read the request and checked all code for anything writing the date (none found).
2. Drafted SQL v1 and showed it before running. Flagged a side effect: restored published articles would get the restore date.
3. Owner chose to keep original dates on restore (needed for the pre-launch move to a new database). SQL v2 drafted and shown.
4. Owner approved; ran exactly one migration.
5. Tested all cases with temporary test articles, then deleted them.

## 6. Testing results
Tests ran directly against the database (owner sign-in is not available in this preview), one step at a time so each step got its own time.

| Case | Step | Publish date after | Result |
|---|---|---|---|
| a | New draft -> publish | 2026-11-20 11:59:58.842098 UTC (exact publish moment) | Pass |
| b | Edit title and text while published | 11:59:58.842098 (unchanged) | Pass |
| c | Unpublish | 11:59:58.842098 (unchanged) | Pass |
| d | Publish again | 2026-11-20 12:00:59.179857 UTC (new time) | Pass |
| e | Insert published article with date 2024-03-15 09:00 (restore-like) | 2024-03-15 09:00:00 UTC (kept) | Pass |

Public site check for case d (browser):
- Article page showed "20 November 2026".
- The test article appeared first in the home "Latest" list and in the Blog list.
- Note: the first publish was the same day, so the visible date text looks the same; the exact time and the list order confirm the update.

Clean-up:
- Article count before: 6. After: 6.
- Both test articles deleted; no test rows remain.

## 7. What changed
| Item | Change |
|---|---|
| Database function `articles_before_write` | Replaced with the new rule |
| Triggers | Unchanged (already call this function) |
| Tables, columns, access rules, permissions | Unchanged |
| "Last updated" function | Unchanged |
| App files | None |
| Task list (roadmap.md) | Task ticked off |
| Migrations run | Exactly one |
| Lovable Cloud / packages / service key | Not touched |

## 8. Technical details
Migration file: `supabase/migrations/20261120115820_39200855-6790-4470-be2b-212ac113f7fd.sql`

```sql
CREATE OR REPLACE FUNCTION public.articles_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.status = 'published' then
      new.published_at = coalesce(new.published_at, now());
    end if;
  elsif new.status = 'published' and old.status is distinct from 'published' then
    new.published_at = now();
  else
    new.published_at = old.published_at;
  end if;

  if new.status = 'draft' then
    new.featured = false;
  end if;
  return new;
end;
$function$;
```

Triggers using it: `articles_before_insert_update` (BEFORE INSERT and BEFORE UPDATE on `articles`).

## 9. Known limits and notes
- Owner-signed-in editor flow was not clicked through in the browser; behaviour was proven at the database level, which every save path goes through.
- RSS and the sitemap read the same date, so they follow the new rule automatically (not separately tested).
- Two older security warnings exist that this change did not cause.

---

# Appendix: The two older security warnings

Source: Supabase database advisor (security linter), shown automatically after the migration and re-read just now. Neither was caused by the publish-date change.

## Warning 1 — Signed-In Users Can Execute SECURITY DEFINER Function

Exact text:
> WARN: Signed-In Users Can Execute SECURITY DEFINER Function
> Function `public.has_role(_user_id uuid, _role public.app_role)` can be executed by the `authenticated` role as a `SECURITY DEFINER` function via `/rest/v1/rpc/has_role`. Revoke `EXECUTE` or switch it to `SECURITY INVOKER` if that is not intentional.

Affected object: database function `public.has_role` (the "is this person the owner?" check).

What it means: any signed-in account can call this function and ask "does user X have role Y?". The function runs with elevated rights so it can read the roles list.

Real risk for this project: very low.
- No public sign-up exists; the only account is the owner.
- The answer is only yes/no — it cannot change roles or read other data.
- Calling it is intentional: the app uses it in three places to confirm the owner (`require-owner.ts` on every dashboard server action, `owner-client.ts` for dashboard entry, `restore.ts` before a restore), and all access rules depend on it.

Proposed fix: keep it as is and mark the warning as intended. Revoking access or switching it to normal rights would break the owner check and lock the owner out of the dashboard. Optional hardening (only if wanted): a new version that only answers about the caller themselves (always uses the signed-in user's id), with app calls updated to match — one migration plus three small code changes.

## Warning 2 — Leaked Password Protection Disabled

Exact text:
> WARN: Leaked Password Protection Disabled
> Supabase Auth prevents the use of compromised passwords by checking against HaveIBeenPwned.org. Enable this feature to enhance security.

Affected object: Supabase Auth setting (Authentication -> password security) for project holavia-prod. Not a table or function.

What it means: when a password is set or changed, Supabase does not check it against public lists of leaked passwords.

Real risk for this project: low-to-moderate, and the most worthwhile of the two.
- Only one account, but it is the account that controls everything; a leaked/reused password would be the easiest way in.
- Affects only new or changed passwords (owner password change and reset).

Proposed fix: turn on "Leaked password protection" in the Supabase dashboard (Authentication -> Providers/Email -> password security). It is a dashboard setting, no code or migration. Supabase offers it on the Pro plan and above, so it depends on the project's plan. Also use a long unique password for the owner account.

## Not security (for completeness)
The advisor also lists 8 performance notes (3 missing indexes on picture links, 5 "two read rules on one table"). With this blog's small size they have no noticeable effect; no action proposed.
