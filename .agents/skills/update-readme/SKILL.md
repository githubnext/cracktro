---
name: update-readme
description: Internal to githubnext/cracktro. Refresh the README slide gallery by rendering 5 demo-deck slides, uploading them as GitHub attachments and rewriting the marked README block. Use when asked to update README screenshots or snap slides.
---

# Update the README gallery (this repository)

This wraps the Cracktro skill's optional task; follow
[skills/cracktro/readme-gallery.md](../../../skills/cracktro/readme-gallery.md)
for review rules, prerequisites and snapping slides. Only the
repository-specific choices live here.

1. Regenerate the demo deck (gitignored) from the current starter:

   ```sh
   rm -rf demo && node skills/cracktro/scaffold.mjs
   ```

2. Dry-run into the gitignored `_site/gallery`, then view all 5 PNGs:

   ```sh
   node skills/cracktro/verify/gallery.mjs \
     title,feature-crew,feature-interaction,feature-data-story,design-a-theme \
     --link https://githubnext.github.io/cracktro/ --out _site/gallery --dry-run
   ```

   Swap any slide whose capture has clipped text or an unfinished build (for
   example `feature-tooltips` clips its labels at the final step).

3. Run the same command without `--dry-run`. It uploads to
   `githubnext/cracktro` and rewrites `README.md` between
   `<!-- cracktro-gallery:start -->` and `<!-- cracktro-gallery:end -->`.

4. Check `git diff README.md`: only that block changed, with 5
   `user-attachments/assets` URLs. Delete `_site/gallery` and commit only
   `README.md`.

5. Open the pull request with the generated block in its description so the
   new attachments become public, then check each URL returns `200 image/png`
   without authentication (step 7 of the guide).

If Playwright's bundled browser is missing locally, set
`CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`
(macOS) or another installed Chrome/Chromium.
