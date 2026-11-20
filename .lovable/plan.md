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
