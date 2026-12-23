# Setup: host browser verification

## Host browser smoke test

If the host already uses Playwright, adapt this to its `baseURL`, integrated preview command and deck path.
Record the file in optional layout `tests`; there is no universal spec location. For TypeScript checks,
include the shipped `runtime.d.ts`.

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

- Exclude browser specs from Vitest unit discovery (e.g. `**/*.spec.ts` only if all are browser tests).
  When extending `test.exclude`, keep `configDefaults.exclude` from `vitest/config` and append the pattern
  and the deck directory.
- Add `<deck>/**`, `.agents/**` and `.github/skills/**` to every host linter, formatter, type checker and test
  runner exclusion (ESLint global ignores). They hold standalone browser code and skill Node tests; Git ignores
  do not stop working-tree scans. Never apply app-only rules to them or disable the skill's own tests.

### Required impacted-slide mosaic

Before handing off deck creation or edits, render all impacted slides into one image:

```bash
node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960
```

Pass every impacted stable slide id as a comma-separated list in deck order. Cover direct edits and
indirect effects: shared styling, helpers or runtime changes can affect other slides, and reordering
can affect generated headers and neighbouring slides. Omit ids when the whole deck is impacted;
for a newly created deck, this includes every slide, including title and band headers.
The script walks every consumed step and combines each slide's final settled `.stage` frame into a
labeled PNG in selection order, up to four columns of 480x270 thumbnails. Labels show slide number, stable
id and final step. Per-step PNGs remain in `--out` at the requested `--image-width`. It rejects empty decks
and images taller than 32000px rather than silently dropping slides.

`--image-width` downsamples each captured step after the normal 1280x720 render; it works alone
when individual low-resolution frames are more useful than a mosaic. `--mosaic-width` bounds the
combined image and requires `--mosaic`. Use these for the first visual pass: open one mosaic for
the whole deck or one per band, rather than opening every slide separately or shrinking a long deck
until its tiles are unreadable. Review pacing, variety, density and missing or blank content, then
fix and regenerate after the final edit. For text, citations, fine detail or flagged slides, recapture
the relevant ids without `--image-width` (and, if needed, make a full-size mosaic per band); reduced
images are not evidence for detailed legibility or interaction checks. Keep the local image path in
the handoff, never commit captures. Prerequisites are the same as below; if unavailable, report this
gate as blocked, not passed.

### Optional screenshot verification

`node <skill-dir>/verify/shoot.mjs <deck-url> <slide-ids> --out screenshots` captures initial and
consumed-step frames ([settled state](mechanics-automation.md#settled-state-and-screenshot-automation)).

- Before starting isolated slide or verifier children, run once on the host with the same resolver and a real browser launch:

  ```bash
  node <skill-dir>/verify/preflight.mjs --json
  ```

  It never installs packages. Reuse the `{"status":"browser-ready",...}` record only for children on that
  host. Before expensive work, each isolated child should run the same preflight once and, if it fails,
  report one browser-prerequisite blocker instead of starting deck commands. Children may use a separate
  approved setup, but never a sibling worktree's `node_modules`, browser profile or running server.

  The JSON names the resolved module/version and executable. For a cold child with an available locked
  manifest, include this portable recipe in its brief only if package access is authorized:

  ```bash
  npm ci --prefix "$SKILL_DIR" --ignore-scripts --no-audit --no-fund
  "$SKILL_DIR/node_modules/.bin/playwright" install chromium
  node <skill-dir>/verify/preflight.mjs --json
  ```

  Then verify the actual launch again. Do not install arbitrary packages or run setup after a successful
  preflight. If the host denies package access or browser download, preserve the exact blocker and use
  static/source checks only; report Playwright-dependent captures and browser checks as blocked.

- `--theme light|dark` sets the browser colour scheme before navigation; capture both for theme-dependent slides.
- Needs an existing `playwright`, `@playwright/test` or `playwright-core` (project, skill or global, including
  `@playwright/cli`) plus Chromium. `CHROME_PATH` names an existing executable (required by `playwright-core`)
  but does not provide the module.
- Installs nothing; `--help` needs no prerequisites. If unavailable, report screenshots as not run; never add
  dependencies just for this check.

### Registry blocked or no local install

Verification never requires installing packages into the deck repository. Point at an existing reviewed
install's `node_modules`:

```bash
export CRACKTRO_NODE_MODULES=/absolute/path/to/node_modules
node <skill-dir>/verify/shoot.mjs <deck-url> --out screenshots
```

Or install from the skill's locked dependency manifest without changing the
consuming project's dependencies:

```bash
npm ci --prefix "$SKILL_DIR" --ignore-scripts --no-audit --no-fund
"$SKILL_DIR/node_modules/.bin/playwright" install chromium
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
  border painted through the middle band of a text line. A label sitting wholly on its bar or plate,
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

If a full-deck run stops on a settle timeout, the error names the slide and whether
it failed on entry, after a step, or while finishing. Rerun that slide by its
stable ID to narrow diagnosis:

```bash
node <skill-dir>/verify/overflow.mjs <deck-url> problem-slide
```

A targeted pass covers only the requested IDs; report it as a subset pass, not
as a successful full-deck overflow check. Keep the original full run reported
as failed or incomplete.
