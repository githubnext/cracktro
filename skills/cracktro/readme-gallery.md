# Optional: README slide gallery and slide snapshots

Do this only when the user asks to show the deck in the README, refresh that
gallery, or snap slides for a pull request. It is not part of building or
publishing a deck.

`verify/gallery.mjs` serves the layout's `serve` directory, opens its `page`,
steps 5 slides to their final build and captures each `.stage` as a
chrome-free 1920×1080 PNG (reduced motion). It then uploads each PNG as a
GitHub user attachment and rewrites the README between two markers: the first
slide full width, the other four two per row, each linking to `<url>#<id>`.

## Prerequisites

- A layout (`.github/cracktro.md`) and a built deck at its `serve`/`page`.
- An existing Playwright (`playwright`, `@playwright/test` or
  `playwright-core`, in the project, skill location or global npm root,
  including `@playwright/cli`). Set `CHROME_PATH` to an installed Chrome or
  Chromium when Playwright's own browser is missing. Nothing is installed.
- For uploads only: `gh` signed in with push access to the repository, using an
  OAuth token or personal access token. GitHub App tokens are rejected.
  GitHub Enterprise Server has no attachment upload endpoint.

## Refresh the README gallery

1. Add the markers once where the gallery belongs, usually after the intro:

   ```markdown
   <!-- cracktro-gallery:start -->
   <!-- cracktro-gallery:end -->
   ```

2. Pick 5 stable slide ids (title or strongest visual first). Prefer slides
   that read without narration; skip band headers and slides whose final
   build hides content. Omit ids to take the first 5 non-header slides.

3. Dry-run, which captures without uploading or editing:

   ```sh
   node <skill-dir>/verify/gallery.mjs <id1>,<id2>,<id3>,<id4>,<id5> --dry-run
   ```

4. View every PNG. Reject and replace slides with clipped or overlapping text,
   an empty or mid-transition stage, placeholder data or anything private.

5. Run without `--dry-run`. `--link <url>` sets the deck URL (default: the
   layout `url`; with none, images are not linked). `--readme` and `--out`
   change the README and PNG directory (default `screenshots/gallery`).

6. Verify the README diff: only the marked block changed, it holds 5
   `https://github.com/user-attachments/assets/` URLs and no local paths.
   Do not commit the PNGs; delete them or keep the output directory ignored.

7. Publish the attachments. Fresh uploads return 404 to everyone else until a
   saved issue or pull request body references them, so paste the generated
   block into the README pull request's description (or a comment on it).
   Then confirm each URL serves an image without authentication:
   `curl -sL -o /dev/null -w '%{http_code} %{content_type}\n' <url>` prints
   `200 image/png`.

The block says it is generated; rerun the command rather than editing it.

## Snap slides

- Every step of chosen slides, for reviewing builds:
  `node <skill-dir>/verify/shoot.mjs "<preview-url>" <id1>,<id2> --out <dir>`
  (see [mechanics.md](mechanics.md#settled-state-and-screenshot-automation);
  these are viewport PNGs, including chrome).
- Final, chrome-free frames of any 5 slides: `gallery.mjs ... --dry-run --out <dir>`.
- View each PNG before using it. To show captures in a pull request, attach
  them (`gh pr comment <pr> --attach <file>`) rather than committing them.
