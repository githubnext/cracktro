---
keywords: smoke test, static host, standalone archive, offline staging, ZIP, verify/ci.mjs, host tests, overflow, unpublished preview, verify/slide.mjs
---

# Static-host smoke check

Needs no docs framework, build, layout file or host test suite. From the
consuming repository:

```bash
node <skill-dir>/serve.mjs --port 0
# in another terminal, DECK_URL = the exact URL this server printed (or the published URL)
node <skill-dir>/verify/smoke.mjs "$DECK_URL"
node <skill-dir>/verify/smoke.mjs "$DECK_URL" title your-story   # subset; id uniqueness still deck-wide
```

Page errors include the first `deck/<id>.js` or `deck.js` location in the browser stack when available,
even if startup times out. Check that line first when a runtime helper throws.

## Standalone archive handoff

Only package a ZIP when requested. Serve the extraction over HTTP by default;
test `file://` only for an explicit direct-open requirement. A ZIP for GitHub Pages
uses normal [hosted staging](../setup-build.md#required-metadata-hooks), not `--offline`.

For an **unpublished standalone deck** with no layout URL or short link and
JSON-LD `"url": ""`, stage from the consumer root (add `--dir DIR` if no layout):

```bash
node <skill-dir>/scaffold.mjs --stage out --offline
```

Use a new path inside the repository, outside the source deck. Don't set
`--page-url`, `--site` or `--base`, or invent a localhost URL. The staged
copy keeps the blank URL and uses `#slide-id` links. It refreshes runtime
files, fonts, workers, captions and citation exports without editing the source.
It omits the source `slides.md`, every Markdown file in its split-slide source
directory (including retired, unlisted slides), configured story dossiers and
their sibling `deck.json` inventory when `stories` names a file. Other assets
in those directories are retained.

For [paper decks](../paper/SKILL.md#68-audit-playtest-improve), store and
commit Rank changes before the final clean audit. After staging, move **all
of `out/`** outside the fingerprinted `--inputs` directory before zipping or
retaining it. Keep the ZIP and audit artifacts outside that directory too.

Use the **printed staged deck directory** containing `index.html` (possibly
`out/talk/`, not `out/`) at its new location. Review it before zipping:
exclude private material, including any leftover `stories/`, research, logs
and captures. Staging copies other deck assets; it neither zips nor publishes.

Test exact ZIP. Browser-check fresh extraction in recipient launch mode. macOS/Linux:

```bash
CHECK_DIR="$(mktemp -d)"
unzip -t /path/to/deck.zip
unzip -q /path/to/deck.zip -d "$CHECK_DIR"
```

- Local: walk extracted entry page. Absolute `file:` URL, percent-encode spaces:

  ```bash
  node <skill-dir>/verify/walk.mjs file:///absolute/path/to/extracted/index.html
  ```

  Walk also rejects selected stepped slides missing any of the
  [four required hooks](../mechanics-steps.md#stepper).

- HTTP: serve extracted deck. Smoke-test exact printed URL:

  ```bash
  node <skill-dir>/serve.mjs --dir "$CHECK_DIR/<deck-root>" --port 0
  # In another terminal, set DECK_URL to the exact URL printed above.
  node <skill-dir>/verify/smoke.mjs "$DECK_URL"
  ```

Report integrity and browser results separately. Source preview doesn't verify ZIP.

Related one-launch commands:

```bash
# single slide: lint + smoke + light/dark overflow (+ diagnostics, screenshots, story signals); auto-serves without a URL
node <skill-dir>/verify/slide.mjs <slide-id> --out <dir> --sheet --diagnose --signals --brief --json report.json
# edit loop: one local slide, immediate check then brief results on save
node <skill-dir>/verify/slide.mjs --watch <slide-id>
# whole-deck CI gate from the layout root
node <skill-dir>/verify/ci.mjs --serve
# optional consumer test lint: append --tests <path> per file or directory
```

- CI: append `--tests <path>` for each applicable host spec or directory. Each must
  match files. This lints tests only; run the host suite separately. Report missing
  required tests as blocked. Never hand-roll engine unit tests in the host.
  On layout failure, read the slide, steps, selectors and stage pixels in the CI output
  before launching another browser. CI groups identical details across steps and shows
  up to five per slide per kind (first ten steps each). For every finding, save
  `verify/ci.mjs --serve --json` stdout and inspect `overflow` in that report.

For an unpublished layout with no `url`, `verify/ci.mjs` accepts the scaffold's
blank JSON-LD URL without changing source. A configured URL must still match
the source JSON-LD. This gate checks engineering health, not Story Rank or
assessment readiness; report those separately using the
[construction gates](../SKILL.md#construction-gates).

- `--watch`: one id, no URL, implies `--brief`. Persistent preview and Chromium,
  fresh page per check. Triggers: `deck/<id>.js`, `deck/<id>.css`, shared `deck.js`,
  root CSS, slide Markdown (including `slides/<id>.md`). Saves coalesce; checks serialize.
  Errors: stderr, retry next edit. Ctrl+C stops. Need exit code? Use one-shot.
- `--brief`: one line per slide and emulated browser color preference (`pref=light`
  or `pref=dark`). A fixed-light deck can pass under `pref=dark` while still rendering
  light. JSON theme keys and screenshot directories also name preferences, not
  rendered themes. Use [contrast lint](../a11y.md) for supported-theme contrast coverage.
  `overflow` includes overlaps/bleeds. `diagnose`: errors/warnings, both preferences
  regardless of `--themes`. `skip`: unchecked.
  Flags advisory. Lint/diagnose warnings fail only with `--strict`.
- `--json report.json`: full report plus text; refreshes each watched check.
  Ambiguous filename: `--json=FILE`. Bare `--json`: JSON only, incompatible with `--brief`.
- `--sheet` requires `--out`. Inspect `<dir>/<id>.sheet.png` first. Columns: steps from 0;
  rows: `--themes`. Red border and `!`: overflow, overlap, bleed or diagnose findings,
  including warnings, first through last sighting. Inspect flagged/unclear PNGs full size.
- Use the printed URL and port, never a guessed `docs/` path.
- Browser harness = `verify/shoot.mjs`: an existing `playwright`,
  `@playwright/test` or `playwright-core` (project, skill or global npm,
  including `@playwright/cli`) with its Chromium; falls back to installed
  Google Chrome (reported on stderr). `CHROME_PATH` selects a browser and is
  never replaced. Missing packages or browser = blocked check; nothing
  installs. See `--help`.

## What smoke checks

At 1280x720 with reduced motion: at least one slide; no empty/duplicate ids;
follows every runtime slide's stable hash link and awaits `whenSettled()`. On
each settled slide it rejects:

- `svg` roots created outside the SVG namespace, and unknown HTML elements
  where SVG children are expected (`foreignObject` HTML is allowed);
- stringified DOM nodes (`[object HTML...Element]`, `[object SVG...Element]`)
  in slide text;
- incomplete stepped-slide contracts (`onNext`/`onPrev` without `enter` and
  valid `[current, total]` `steps()`);
- console or uncaught page errors from load through the last slide.

Exit 0 success; 1 failed check or missing prerequisite.

It is a navigation check only — not editorial, overflow, per-step,
network-idle, audio or visual regression — and checks the runtime slide list,
not whether an omitted source slide was intended.

- Every initial frame and consumed step (console/page errors, optional
  screenshots; reduced motion, settled states, `--max-steps` bounds a
  misbehaving slide; slide ids select a subset):

  ```bash
  node <skill-dir>/verify/walk.mjs http://127.0.0.1:4329/<deck-relative-to-serve>/ [--out screenshots]
  ```

- Stage bounds: `verify/overflow.mjs`. Animation sub-steps:
  `verify/diagnose.mjs`.

## Voice remains a separate contract

- Smoke never requires, generates or repairs recordings. Unrecorded decks can
  use browser `speechSynthesis` on authored captions ([voice.md](../voice.md)).
- If the host has recorded voice, caption/slide edits need matching
  recordings in the same change; also run `node <skill-dir>/tts/voice.mjs check`.
  Passing smoke does not waive stale, missing, unverified or orphan clips.
  Report a blocked voice build; never silently substitute browser speech.
