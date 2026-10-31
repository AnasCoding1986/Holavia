# Restoring Holavia from a backup

A full backup has two parts. You download both from **Dashboard → Backup**:

1. `holavia-backup-YYYY-MM-DD.json`: settings, topics, pages, picture details and every
   article (drafts included).
2. `holavia-pictures-YYYY-MM-DD.zip`: the picture files, in folders `<yyyy>/<uuid>/<width>.webp`.

## 1. Restore the writing (JSON)

1. Sign in as the owner and open **Dashboard → Backup**.
2. Choose **Choose backup file** and pick the JSON file (20 MB at most).
3. The file is checked completely. If anything is wrong, nothing changes and you see why.
4. A summary shows how many topics, pictures, articles and pages will be added or updated.
5. Type `RESTORE` and press **Restore**.

How it behaves:

- **Merge only.** Items are matched by id (pages by their fixed name). Matching items are replaced
  by the version in the file. Items on the site that are not in the file are never removed.
- Order: topics → pictures → articles → pages → settings. If the file has a featured article,
  the current featured article is cleared first (only one can be featured).
- Dates come from the file. Two database rules still apply: an article that is already published
  on the site keeps its original publish date, and an item whose content changes gets a new
  "last updated" time.
- If a step fails, the restore undoes what it wrote and tells you. If even the undo fails, it
  says so; run the same restore again to finish it.

## 2. Restore the picture files (ZIP)

Picture details come back with the JSON, but the files live in Supabase Storage:

1. Unzip the pictures ZIP on your computer. You get year folders such as `2026/`.
2. In the Supabase dashboard open **Storage → images**.
3. Upload each year folder into the root of the `images` bucket, keeping the same folder names, so
   a file ends up at `images/2026/<uuid>/960.webp`.
4. Files that already exist can be skipped.

## On a brand-new Supabase project

1. Apply the project's database migrations (`supabase/migrations`) to the new project. This
   creates the tables, rules, topics and the four pages.
2. Create the owner account in **Authentication → Users**, then add its owner role row in
   `user_roles` (as in the first migration).
3. Create the **images** bucket: public, 3 MB file limit, allowed type `image/webp`.
4. Point the app at the new project (Supabase URL and publishable key).
5. Sign in, restore the JSON as above, then upload the picture folders as above.
