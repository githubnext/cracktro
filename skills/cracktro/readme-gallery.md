---
keywords: README gallery, PR screenshots, captures, snap slides, thumbnails
---

# PR screenshots and optional README slide gallery

## Prerequisites

- `.github/cracktro.md` and built deck at `serve`/`page`.
- Existing `playwright`, `@playwright/test` or `playwright-core` (project, skill or
  global npm, including `@playwright/cli`). Browser missing? Set `CHROME_PATH` to
  installed Chrome/Chromium. No installs.
- Uploads: `gh`, push access, OAuth or personal access token. No App tokens.
  No attachment endpoint on GitHub Enterprise Server.

## PR screenshots

1. **Check uploads** for the target repo and current credentials. If unavailable,
   skip screenshots. Proceed with the PR. No placeholders or local paths.
2. **Capture** each changed slide's settled 16:9 `.stage` at its message step.
   Before = PR base. After = PR head. Match ID, step, viewport and theme.
   Check readability and privacy. Never commit PNGs.
3. **Embed** in the **PR description**, not a comment. Add alt text.
   New: after only. Removed: before only. Updated: `Slide | Before | After | Reason`.
   On refresh, replace only the screenshot section.
4. **Upload** via `github-pr-media` when available. With `gh`, match each
   Markdown image path to one `--attach` flag.
5. **Verify** the saved body: each image uses a `user-attachments/assets/` URL.
   Partial upload: keep complete pairs, drop broken references. Fix the same PR.

## Refresh the README gallery

Only on request, run `verify/gallery.mjs`. It uploads five settled 1920×1080 `.stage`
PNGs (reduced motion, no chrome) as GitHub attachments and replaces the marked
README section. Link each slide to `<url>#<id>`; show the first full width, then two per row.

1. Add the markers once where the gallery belongs, usually after the intro:

   ```markdown
   <!-- cracktro-gallery:start -->
   <!-- cracktro-gallery:end -->
   ```

2. Pick 5 stable ids (title or strongest visual first) that read without
   narration; skip band headers and slides whose final build hides content.
   No ids = first 5 non-header slides.

3. Dry-run (captures only):

   ```sh
   node <skill-dir>/verify/gallery.mjs <id1>,<id2>,<id3>,<id4>,<id5> --dry-run
   ```

4. Inspect every PNG. Replace clipped, overlapping, empty, mid-transition,
   placeholder or private slides.
5. Drop `--dry-run`. `--link <url>` overrides layout `url`; absent both, no links.
   `--readme` selects README; `--out` selects PNG directory (default `screenshots/gallery`).
6. Verify README diff: marked block only, 5 `https://github.com/user-attachments/assets/`
   URLs, no local paths. Delete or ignore PNGs; never commit.
7. Paste block into README PR description or comment. Until referenced, others get 404.
   Check each URL without authentication:
   `curl -sL -o /dev/null -w '%{http_code} %{content_type}\n' <url>` prints
   `200 image/png`.

Never hand-edit the generated block; rerun the command.

## Snap slides

- Every step of chosen slides, for reviewing builds:
  `node <skill-dir>/verify/shoot.mjs "<preview-url>" <id1>,<id2> --out <dir>`
  (see [mechanics-automation.md](mechanics-automation.md#settled-state-and-screenshot-automation);
  these are viewport PNGs, including chrome).
- Final, chrome-free frames of any 5 slides: `gallery.mjs ... --dry-run --out <dir>`.
- For pull requests, follow [PR screenshots](#pr-screenshots).
