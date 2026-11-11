# Fix the dashboard Overview

## What changes
1. **Topics box** shows the real topic names from your database (now "Body, Mind and Soul."), so it stays correct if you rename topics again. While loading it says "Organise your blog topics."
2. **Missing sections added** to the Overview boxes: Settings ("Blog name, slogan, footer and contact details.") and Backup ("Download or restore a copy of your blog."). Account stays in the sidebar only.
3. **Box spacing/tap size**: each box gets the same 44px minimum tap height as the rest of the dashboard.

## Technical details
- Only `src/routes/dashboard/index.tsx` changes; reuse existing `listTopicsWithCountsFn` via useQuery (same key as the Topics page) and join names with the existing English list style.
- Style guide sample names (Food, Sleep...) are demo text on a private page; left as is.
- No migration, no packages.
