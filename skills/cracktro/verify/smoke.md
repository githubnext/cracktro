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

A source preview checks the working deck, not the files the recipient will get.
After creating a standalone ZIP, extract that exact archive into a fresh
directory and run a browser check against the extracted copy in the launch mode
you will tell the recipient to use. Check ZIP integrity separately; a valid ZIP
can still be missing files required at runtime.

For example, on macOS or Linux:

```bash
CHECK_DIR="$(mktemp -d)"
unzip -t /path/to/deck.zip
unzip -q /path/to/deck.zip -d "$CHECK_DIR"
```

- If the recipient will open the deck locally, pass the extracted entry page's
  `file:` URL to the browser walk. Use an absolute URL and percent-encode spaces:

  ```bash
  node <skill-dir>/verify/walk.mjs file:///absolute/path/to/extracted/index.html
  ```

- If the recipient will use HTTP, serve the extracted deck directory and run the
  static-host smoke check against the exact URL printed by the server:

  ```bash
  node <skill-dir>/serve.mjs --dir "$CHECK_DIR/<deck-root>" --port 0
  # In another terminal, set DECK_URL to the exact URL printed above.
  node <skill-dir>/verify/smoke.mjs "$DECK_URL"
  ```

Report archive integrity and browser outcome separately. Do not treat a check
against the source directory as verification of the extracted handoff.

Related one-launch commands:

```bash
# single slide: lint + smoke + light/dark overflow (+ diagnostics, screenshots, story signals); auto-serves without a URL
node <skill-dir>/verify/slide.mjs <slide-id> --out <dir> --sheet --diagnose --signals --brief --json report.json
# edit loop: one local slide, immediate check then brief results on save
node <skill-dir>/verify/slide.mjs --watch <slide-id>
# whole-deck CI gate (never hand-roll engine unit tests in the host)
node <skill-dir>/verify/ci.mjs --serve --tests
```

- `--watch` takes one id and no URL. It keeps the layout's preview server and Chromium
  running, loads a fresh page per check, and implies `--brief`. Save `deck/<id>.js`,
  `deck/<id>.css`, shared `deck.js` or a deck-root CSS file, or edit that slide's
  Markdown section (including split `slides/<id>.md`). Rapid saves coalesce; checks
  never overlap. Errors go to stderr and the next edit retries. Stop with Ctrl+C.
  Use `--json report.json` rather than bare `--json` to refresh a full report on each
  completed check. Use the one-shot command for an exit code.
- `--brief` prints one line per slide and checked theme. `overflow` includes overlaps and
  bleeds; `diagnose` counts errors/warnings. `skip` means not checked. Flags are advisory;
  lint and diagnose warnings fail only with `--strict`. Diagnose scans both themes even
  if `--themes` limits screenshots and overflow.
- `--json report.json` saves the full report alongside text output. Use `--json=FILE` for
  an ambiguous filename. Bare `--json` still prints only JSON; don't combine it with `--brief`.
- `--sheet` requires `--out`. Review `<dir>/<id>.sheet.png` first: columns start at step 0,
  rows follow `--themes`, and a red border and `!` mark overflow, overlap, bleed or diagnose
  findings (including warnings and the span from first to last sighting). Inspect marked
  or unclear cells at full size in the individual PNGs.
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
