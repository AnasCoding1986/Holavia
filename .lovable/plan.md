# Verification report: picture-delete fix (read-only, nothing changed)

No files or data were changed. The repair SQL was NOT run.

## 1. Root cause — PASS (one caveat)
- **#3, divergent stored copies (confirmed in data):** the article "Awake at 3 a.m." (id e80ef5d7…) holds the same picture twice in `body_json` and once in `body_html`. The editor loads `body_json`, the public page shows `body_html`.
- **How the old code let them diverge:** before the fix, saves sent the React state copy of the body (`stateRef.current.body`). That copy can be older than what the editor shows (first load, or a restored copy). The server rebuilt the HTML but stored that JSON unchanged.
  - Fix, client: `src/routes/dashboard/articles.$id.tsx` lines 164–171 (`liveBody()` reads the live editor), used at line 175 (`currentCopy`) and line 192 (`saveDraft`).
  - Fix, server: `src/lib/articles.functions.ts` line 150 (`pruneFigures`) and line 169 (`body_json: cleanJson`).
- **#2, contributing cause:** the restore dialog used to compare editor HTML with server HTML. These never match, because the server strips `data-*` attributes. It now compares JSON: `articles.$id.tsx` lines 253–262 (`jsonDeepEqual`).
- **Caveat:** the bad data is confirmed, and the stale save path explains it. I can't prove which past action created this particular duplicate.

## 2. Files and lines changed — PASS
These are all the files in commit 588be61. No unrelated files changed.
| File | Change |
|---|---|
| src/components/dashboard/article-editor.tsx | line 18 import; line 45 `export snapshotOf`; lines 316, 320–321 `editorRef` prop; lines 353–356 ref assignment |
| src/routes/dashboard/articles.$id.tsx | imports (6, 10, 49); `editorRef` (99); `liveBody` (164–172); `currentCopy`/`saveDraft`/update use `liveBody` (175, 181–185, 192, 202–203, 229); restore comparison (253–262); 371, 382–383 dependencies; 716 passes `editorRef` |
| src/lib/article-figures.ts | lines 64–85 new `pruneFigures` |
| src/lib/articles.functions.ts | line 6 import; lines 148–150 prune; line 169 store `cleanJson` |
| src/lib/json-equal.ts | new, 25 lines |
| src/test/article-figures.test.ts, editor-figure-save.test.tsx, figure-delete.test.tsx | new tests |
| roadmap.md | +9 lines task note |

## 3. pruneFigures safety — PASS
- A figure is removed **only** when its `imageId` is not in the map of picture rows the database returned (`article-figures.ts` line 76: `typeof id === "string" && images.has(id) ? node : null`).
- **If the lookup returns an error:** `articles.functions.ts` line 144 `if (error) throw new Error("Could not load the article's pictures.")`. The save stops before `pruneFigures` (line 150) runs, nothing is written, and the stored figures stay as they are. The owner sees a save error.
- **If the lookup times out:** there is no separate timeout. A network failure or abort throws, and the save stops the same way. A request that hangs never reaches line 150. Either way, nothing is pruned.
- **Note:** a figure is also removed when its `imageId` is not a valid UUID (lines 135–137 filter those out of the lookup). Such a figure could never display anyway. This is the only removal not caused by an empty database result.

## 4. Picture used twice on purpose — PASS
`pruneFigures` checks each figure node on its own against `images.has(id)`. It has no duplicate check. If the same picture appears twice, both figures stay. `rebuildFigures` (lines 90–102) also renders both. The duplicate in "Awake at 3 a.m." is a data inconsistency (2 in JSON, 1 in HTML). The prune does not remove it, and only you deleting it in the editor will.

## 5. VERIFY items
| Item | Result | Note |
|---|---|---|
| Deleting a picture updates the editor state and marks it unsaved | PASS | figure-delete.test.tsx |
| Autosave sends the body without the deleted figure | PASS | editor-figure-save.test.tsx |
| Prune and deep-equal rules | PASS | article-figures.test.ts |
| Picture stays deleted after refresh (draft) | NOT TESTED | signed-in browser test not possible with the external Supabase |
| Picture stays deleted after "Update article" (published) | NOT TESTED | same reason |
| Restore dialog no longer appears when nothing changed | NOT TESTED in browser | logic covered by the deep-equal tests only |
| Public page matches the editor after save | NOT TESTED | needs a signed-in save |

## 6. Library and Storage are untouched — PASS
Storage `.remove()` appears only in `deleteImageFn` (`src/lib/images.functions.ts` lines 139–151). The only place that calls it is the Pictures page (`src/routes/dashboard/pictures.tsx` line 144). Removing a figure in the editor only changes the article body.

## 7. No migration, schema, package or Cloud change — PASS
The commit doesn't touch package.json, bun.lock or supabase/. No database change was made. Lovable Cloud is not enabled.

## 8. Fresh checks — PASS
- Typecheck: exit 0, 0 errors.
- Tests: 23 files, **142 passed, 0 failed**.
