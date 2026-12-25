---
keywords: browser verification, Playwright, Chromium, mobile landscape, screenshots, refinement mosaic, CHROME_PATH, npm ci, offline playback, HTTP smoke
---

# Setup: host browser verification

## Choose the launch mode

- **HTTP preview:** from the consumer root, keep `node <skill-dir>/serve.mjs --port 0`
  running in a separate terminal or attached session. Wait for the printed deck
  URL, then run `node <skill-dir>/verify/smoke.mjs "$DECK_URL"` with that exact
  URL. Don't guess a port. If startup fails, inspect server output before retrying.
- **Local file:** run `node <skill-dir>/verify/walk.mjs file:///absolute/path/to/index.html`
  with spaces percent-encoded. `smoke.mjs` accepts HTTP(S) only. To verify
  offline capability, also check playback with the network disabled.
- **ZIP:** [extract and check the delivered archive](verify/smoke.md#standalone-archive-handoff)
  in the recipient's launch mode. A source preview cannot verify the archive.

## Host browser smoke test

Playwright: use host `baseURL`, preview command, deck path. Record spec in layout `tests`.
TypeScript: include `runtime.d.ts`.

```ts
import { expect, test } from "@playwright/test";

test("Cracktro renders its slide inventory", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/project/cracktro/"); // actual base + deck path
  await page.waitForFunction(() => !!window.CracktroDeck?.deck());
  const state = await page.evaluate(() =>
    window.CracktroDeck.deck().whenSettled({ timeout: 10000 })
  );
  const slides = await page.evaluate(() => window.CracktroDeck.deck().list());
  expect(state.settled).toBe(true);
  expect(slides.length).toBeGreaterThan(0);
  expect(slides.every(slide => !!slide.id)).toBe(true);
  expect(errors).toEqual([]);
});
```

- Vitest `test.exclude`: keep `configDefaults.exclude` from `vitest/config`.
  Append deck directory and browser specs (`**/*.spec.ts` only if all browser tests).
- Host linters, formatters, type checks, tests: exclude `<deck>/**`, `.agents/**`,
  `.github/skills/**` (ESLint global ignores). Git ignores insufficient. Keep skill tests enabled.

### Required impacted-slide mosaic

Initial overview and final handoff: one image, all impacted authored slides.
`--mosaic` automatically omits the built-in Bibliography and Ontology (concept
map) slides, even when selected explicitly. Keep authored indexes, titles and
band headers. Don't filter by slide name or ID. This exclusion applies only to
mosaic tiles, not per-step screenshots or verification. For built-in-only
changes, skip the mosaic and capture screenshots without `--mosaic`.

```bash
node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960
```

- Stable ids, comma-separated, deck order. Include shared CSS/helper/runtime effects,
  reordered headers and neighbours. New deck or global change: omit ids (include title and headers).
- Inspect settled `.stage` frames: pace, variety, density, missing/blank content.
  Tiles: number, id, final step; up to four 480x270 columns. Unreadable? Split by band.
  Empty decks or height over 32000px fail.
- `--image-width` downsamples per-step PNGs in `--out` after 1280x720 rendering, with or
  without a mosaic. `--mosaic-width` requires `--mosaic`. Recapture flagged slides without
  `--image-width` for text, citations, detail and interaction checks.
- Hand off the final local path; never commit captures.
  Missing prerequisites below block this gate.

**Improvement rounds:** regenerate only the slides assigned work in this round,
even for a new deck. Resolve the accepted Rank `started` attempts to stable IDs
before edits; for visual fixes use the open defect IDs. Pass them in deck order,
not all changed files, prior misses, neighbours or the whole band. No work → skip.

```bash
node <skill-dir>/verify/shoot.mjs "$URL" "$REPAIR_IDS" --refine --out "$ROUND_DIR" --image-width 640 --mosaic "$ROUND_DIR/repairs.png" --mosaic-width 960
```

Keep the baseline separate. `--refine` rejects a missing selection. This limits
only the improvement mosaic, not full-deck extraction, current-SHA review or CI.
Generate the final overview once after the last edit, not after each attempt.

`verify/ci.mjs --serve` or `--url` also checks the settled stage at each slide's
entry on an 844×390 touch viewport, even with `--no-overflow`. Check the shell
before production. Refresh the runtime rather than adding slide-local sizing CSS.

### Optional screenshot verification

`node <skill-dir>/verify/shoot.mjs <deck-url> <slide-ids> --out screenshots` captures initial and
consumed-step frames ([settled state](mechanics-automation.md#settled-state-and-screenshot-automation)).

- Before isolated slide/verifier children: preflight once on the host. Same resolver, real browser launch:

  ```bash
  node <skill-dir>/verify/preflight.mjs --json
  ```

  It never installs packages. Reuse `{"status":"browser-ready",...}` only on same host.
  Each child reruns the preflight once. Failure: report one browser-prerequisite
  blocker; skip deck commands. For authorized package access, use the canonical
  setup below, never a sibling worktree's `node_modules`, browser profile or server.

  JSON: module/version and executable. A cold child with authorized package
  access may use the locked skill-only setup below.

  Then verify the actual launch again. Do not install arbitrary packages or run setup after a successful
  preflight. If the host denies package access or browser download, preserve the exact blocker and use
  static/source checks only; report Playwright-dependent captures and browser checks as blocked.

- `--theme light|dark`: set before navigation. Theme-dependent slides: capture both.
- Require Chromium and existing `playwright`, `@playwright/test` or `playwright-core`
  (project, skill or global, including `@playwright/cli`). `CHROME_PATH` selects an existing
  executable; it does not supply the module. With `playwright-core` and no Playwright-managed
  browser, provide `CHROME_PATH` or have Google Chrome available for the channel fallback.
- The verifier and preflight never install packages or download browsers. `--help`
  works without prerequisites. If prerequisites are missing, report screenshots
  not run. Do not add browser dependencies to the consuming project just for screenshots.

### Registry blocked or no local install

Use reviewed `node_modules` outside the deck repository:

```bash
export CRACKTRO_NODE_MODULES=/absolute/path/to/node_modules
node <skill-dir>/verify/shoot.mjs <deck-url> --out screenshots
```

Or, when package access is authorized, install only the locked skill dependencies and Chromium:

```bash
npm ci --prefix "$SKILL_DIR" --ignore-scripts --no-audit --no-fund
"$SKILL_DIR/node_modules/.bin/playwright" install chromium
node <skill-dir>/verify/preflight.mjs --json
```

- `scaffold --validate-sources`, build lint and slides metadata checks need neither. Browser smoke, overflow,
  screenshot and axe checks skip or fail closed without them.
- Verification launches via Playwright `chromium.launch()`: a fresh temporary profile per launch, removed on
  close or failure, also with `CHROME_PATH` Chrome or Edge. Use the full executable path, e.g. PowerShell:

  ```powershell
  $env:CHROME_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
  ```

- Never add `--user-data-dir` to `CRACKTRO_SHOOT_CHROME_ARGS` (whitespace-separated, not shell-quoted) or use a
  persistent personal profile. When launching a browser directly instead, pass a unique temporary
  `--user-data-dir` and remove it after exit, including on failure.
- Profile isolation was verified with Chrome and Edge on macOS; Windows launches are untested.

### Optional overflow verification

`node <skill-dir>/verify/overflow.mjs <deck-url> [ids] [--json <file>] [--tolerance <stage-px>]` checks the
initial frame and every consumed step for:

- text/geometry outside the scaled stage (tolerance default 1 unscaled stage pixel);
- in-stage text collisions, including text covered by a higher-painted background box;
- text crossed by a graphic (`kind: "graphic"`): a visible SVG mark, image, canvas, tinted box or frame
  border painted through a text line. The checker also samples thin horizontal borders directly
  to catch footer dividers crossing the upper part of an SVG label without flagging underlines.
  A label sitting wholly on its bar or plate,
  marks with under 1.5:1 contrast against their backdrop, and marks hidden by the text's own opaque
  panel are not reported;
- text bleeding out of the card, pill or panel framing it.

Omit comma-separated stable `ids` to check all slides. Prerequisites as for
[screenshots](#optional-screenshot-verification).

- Exit codes: **0** fits, **1** overflow, text overlap or text bleed, **2** tool/browser/runtime failure.
- Overlap reports name both elements and the build step; JSON lists `overlaps` separately from overflow `findings`.
- Uses text rectangles, sampled SVG fill/stroke geometry and hit tests (can miss `pointer-events: none`
  covers); ignores small intersections, canvas transparency and marks inside the same SVG as the text;
  not pixel-based.
- `data-cracktro-overlap="ignore"` on an element or group allows intentional layering; it does not suppress
  stage overflow.

On settle timeout, note the phase (entry, step or finish) and rerun the named slide:

```bash
node <skill-dir>/verify/overflow.mjs <deck-url> problem-slide
```

Report subset results separately. Keep the full run marked failed or incomplete.
