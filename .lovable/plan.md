# Verification report for Polish Step 3 (no changes)

Only checking. No project files are changed. Nothing is migrated.

## What I will check
1. **Item status**: the 3 fixes, F1–F4, G1, G3, G4, C3, H1–H4 and B7. Each gets done, partly or not done, with what a reader sees. Each status is checked against the code and the live preview.
2. **Speed**: home and one article at 360x740 on a slow network (1.6 Mbps, 150 ms latency, 4x CPU, cold cache). Three runs each, median LCP and CLS, before vs after. "Before" is taken from the numbers recorded in the last step, because the old code is no longer running, and the report will say so. I will name the LCP element and give the time Fraunces finishes loading, read from the browser's resource timing.
3. **Public JS**: compare a fresh production build's reader chunks with the previous figures. I will look at the network requests on home, article, topic and search to confirm no TipTap, sanitize-html, restore or dashboard editor code loads.
4. **Output**: paste the first 20 lines of /rss.xml, plus the icon, apple-touch-icon and manifest tags from the home page head.
5. **Checks**: a fresh typecheck (`tsgo -b --noEmit`), a production build into /tmp so the project stays untouched, and the full test suite. I will report the actual output.
6. **Visual and runtime**: home, article, topic, search (results and no results) and an unknown URL at 360px and 1440px. I will report console errors, sideways scroll, broken links or images (checked by HTTP status), and anything left out with the reason.

## Format
A short structured list in the same order as your six questions.
