---
keywords: diagnostics, diagnose.mjs, --serve, --brief, scan timeout, explain, animation, see-through text, SVG contrast, accessibility
---

# Structured diagnostics

Use `verify/diagnose.mjs` (`engine/diagnose.js`) for slide, step and animation
sub-step defects. Reserve screenshots for aesthetics, canvas, WebGL and raster text.
Repro fixture: `verify/fixtures/diagnose/`.

## Agent loop

1. `scan` changed slides (`--errors`: confirmed defects only).
2. `explain` or `inspect` at `firstSeen`. Fix reported `source`.
3. Repeat `scan`. Confirm via `snapshot` or `diff`.
4. Steps, text or timing changed? Run `describe`. Require text equivalents (`a11y.md`).

The CLI bounds each diagnostic call with `--timeout <ms>` (default 15000).
A timeout identifies the call and slide and is not a clean scan. For a dense
timeline, retry that slide with `--samples 0` to inspect boundaries only, or
increase `--timeout` to keep the intermediate samples. Don't lower it below the
default: a generated band header (per-letter and per-row entrances, about 30
animations and 57 boundaries) takes about 7 s per slide.
5. `shoot <address>` only to judge colour, balance, typography, art, or
   defects invisible to structured data.

```bash
D="node <skill-dir>/verify/diagnose.mjs http://127.0.0.1:<port>/<deck-path>/"
$D list                                  # slides, steps, source files
$D scan my-slide --errors --brief        # one compact line per slide/finding
$D scan --errors --brief --json /tmp/d.json # concise stdout + full JSON artifact
node <skill-dir>/verify/diagnose.mjs --serve --root demos/my-deck scan --errors --brief
$D explain my-slide@1.1 'text=Moving badge'
$D diff my-slide@1.0 my-slide@1          # appeared / disappeared / moved / broke
$D describe my-slide                     # per sub-step text changes and step announcements
$D shoot my-slide@1+300 --out /tmp/s.png # pixels at exactly that position
$D city town@1 screenshot --out /tmp/town.png # city map and labels only
$D city town@1 screenshot --game 2.5 --out /tmp/later.png # exact simulation offset
```

- Point it at a `serve.mjs` preview URL (`node <skill-dir>/serve.mjs --root <dir>`, SKILL.md Preview loop), or omit `<url>` and pass `--serve [--root <dir>]` to start and close an ephemeral local preview automatically (including nested `serve:` layouts in `.github/cracktro.md`). It adds
  `?diagnose` and opens a 1280×720 page with motion on.
- Browser lookup matches `verify/shoot.mjs` (Playwright, `CHROME_PATH`); it
  installs nothing. Missing pinned Chromium falls back to installed Google
  Chrome (reported on stderr); an explicit `CHROME_PATH` is never replaced.
- Console and uncaught errors across every step: `verify/walk.mjs`
  ([smoke guide](verify/smoke.md)).

## Addresses

| Address | Position |
|---|---|
| `slide` | The settled slide after its entrance (step 0). |
| `slide@k` | Settled after in-slide step `k` (`0` is the entrance). |
| `slide@k.j` | Sub-step `j` of step `k`: the instant of the `j`-th animation boundary after step `k`'s trigger (`j = 0` is the trigger itself). |
| `slide@k+ms` | `ms` milliseconds after step `k`'s trigger. |

- `slide` is the stable id (leading `#` ignored) or a numeric index.
- A boundary is the start or end of a CSS animation, CSS transition or Web
  Animation. `timeline <slide>` lists them; no annotations needed.
- Seeking is deterministic: `go(i, { restart: true })`, replay steps `1..k`
  (each settled), pause all animations at `currentTime`, pin the slide clock
  (`slide.remaining()`, `elapsed`). Same address → same snapshot.
- Name elements by `#id` / `[data-cracktro-id]` (plus short CSS path), any CSS
  selector, or `text=<visible words>`. Snapshot ids work as element arguments.

## Commands and output

Each command prints one compact JSON object (never the full DOM or computed
styles).

| Command | Output |
|---|---|
| `list` | `[{ id, index, steps, source }]`. `steps` counts positions including the entrance. |
| `timeline <slide>` | `steps[]`, each with `subs[]` of `{ address, t, starts, ends }`. |
| `snapshot <address>` | `position`, up to `--limit` salient `elements` (box, visibility, opacity, z, transform, running animation, source) and `findings`; `simulators` lists the slide's micro-simulators (locator, status, logical position, run id; see `simulator.md`). |
| `inspect <address> <el>` | One element: box, clipped box, selected computed styles, parents with layout constraints, animations with timing, visibility reasons, source. |
| `explain <address> <el>` | `visible`, `reasons[]` (for example opacity from animation `x` with fill `none`, `display:none` on an ancestor, clipped by a container, covered by an element, off-stage, a not-yet-revealed item), each with a `source`. |
| `diff <a> <b>` | `appeared`, `disappeared`, `moved` and the `findings` new in `b`. |
| `scan [slide...]` | Per slide: `positions` visited, error/warning counts and deduplicated `findings`, each with `firstSeen`, `transient`, `cause`, `source` and `hint`. |
| `describe [slide...]` | Per slide: each step's announcement, per sub-step `shown`/`hidden` text, and `undescribed-change` findings. |
| `shoot <address>` | Writes a PNG of `.stage` at that position. |
| `city [address] [query] [ref] [key=value...]` | Read a [repository city](repotown.md)'s game state. Without a query: one summary per city on the slide (game, seed, time, entity and NPC counts, script errors, vital signs, selection, camera). With a query (`state`, `npcs`, `npc`, `entities`, `entity`, `events`, `errors`, `economy`), its result, filtered by `kind=`, `state=`, `script=`, `type=`, `match=` and `city=`. Exits `1` when a city reports script errors. |
| `city <address> screenshot [city=<id>]` | Save the map and labels as a PNG (`--out`, default `<address>.png`). Returns `file`, `city`, `time` and `frame` instead of the browser query's PNG `dataUrl`. |

Options: `--serve`, `--root <dir>`, `--brief` (one compact line per slide/finding on stdout),
`--json <file>` (write full JSON report to `<file>`, combinable with `--brief`),
`--filter <regex>`, `--limit <n>` (default 40; also caps `city`
query items), `--all`, `--samples <n>` (extra samples between boundaries,
default 1), `--errors`, `--strict`, `--axe <axe.min.js>` (inject a local
axe-core, e.g. the one from `a11y.md`, at settled positions), `--out <file>`,
`--pretty`, `--timeout <ms>`.

Exit codes: `0` no errors; `1` errors, or warnings with `--strict`; `2` usage
or browser failure.

### Browser API

- `await CracktroDeck.deck().diagnose()` returns `list`, `timeline`, `seek`,
  `snapshot`, `inspect`, `explain`, `diff`, `scan`, `describe`, `city`,
  `position`, `release`. Call `release()` to resume normal playback.
- The result also carries plain `version`, `instrumented`, `methods`, `hint`
  (survives JSON serialization). `instrumented` is `false` without
  `?diagnose`; methods still work, but source locations and early runtime
  errors need a reload with `?diagnose`.
- `city(target, query)`: `target` is a slide address or live city id; waits up
  to 5 s for the city to mount; returns `{ address, cities }`, or
  `{ address, ...result }` for a query such as `{ what: "entity", ref: "#42" }`.
  No target reads every live city (or returns a `hint` if the city engine is
  not loaded). Snapshots of city slides also carry `cities`.
- [City time travel](repotown.md): CLI `--wall <seconds>` / `--game <seconds>`
  enables `?diagnose&cityTime` before mounting (no real time elapses). In that
  mode `city`'s third argument `{ wall: s }` or `{ game: s }` advances the
  city before reading.
- `deck().go(target, options)` takes a stable id (`"my-slide"` or
  `"#my-slide"`) or a 0-based index from `deck().list()`; unknown id, `NaN` or
  fractional index throws. Plain `go` backwards enters the earlier slide at its
  **final** step (`go(i + 1)` then `go(i)` lands on slide `i`'s last step).
  Pass `{ restart: true }` to enter at step 0; `seek` and `verify/shoot.mjs`
  do.

## Findings

Every finding has `kind` and `severity`; when known also `element`, `text`,
`source` (`file:line` of the creating `h()`/`svg()` call, or the slide module)
and `hint`.

- **`error`**: confirmed — present when settled, or legible mid-animation for
  ≥100 ms with a responsible animation.
- **`warning`**: heuristic; may be intentional.

| Kind | Meaning | Severity |
|---|---|---|
| `overlap` | Two legible text elements share space. Mid-animation findings carry `transient`, `cause` (the animation, its keyframes and timing) and `duration`. | Error when settled, or when transient for ≥100 ms with a cause; otherwise warning. |
| `covered` | An opaque painted box sits in front of text (stacking order). | As `overlap`. |
| `see-through-text` | Text has less than 0.95 composite background alpha and a border (on at least three sides), tint or radius, or sits over graphics, other text or the band's pattern. A divider or accent bar (one or two sides) and gradient-filled glyphs (`background-clip: text`) are not panels. Give it an opaque `--surface` panel. An SVG label crossing marks may use an opaque 4–6px stroke halo. | Error, settled only. |
| `clipped` | `by` is the ancestor whose `overflow`/`clip-path` cuts the text; `visibleFraction` gives how much is still visible. Text may exceed the box by up to a quarter em per edge. | Error when settled and the ancestor does not scroll. |
| `svg-chart-clipped` | A painted SVG shape marked with `data-cr-chart-mark` (directly or on a group) extends past its root SVG viewport with a `viewBox` and clipping overflow. Check the rendered edge; adjust the mark or `viewBox`. Use `data-cracktro-overflow="ignore"` for intentionally cropped marks. | Warning, settled only. Bounds are approximate and exclude stroke. |
| `text-overflow` | HTML text spills out of its own box (`spill` in design pixels). SVG text has no equivalent layout box; clipping is reported separately. | Error when settled. |
| `svg-text-distortion` | Visible SVG text is stretched unevenly or sheared, for example when an axis is drawn in a stretched `preserveAspectRatio="none"` chart. Preserve the SVG aspect ratio or render labels as HTML beside the plot. For intentional distortion, set `data-cracktro-text-distortion="ignore"` on the text or its container. | Warning, settled only. |
| `offstage` | A visible element extends beyond the 1920×1080 stage. | Error when settled; warning mid-animation (entrances often start off-stage). |
| `flicker` | An element is visible, disappears between consecutive sub-steps, then returns. `visibleAt`, `firstSeen` and `reappears` give the addresses. | Error. |
| `missing-asset` | An image failed to load, or the slide's network request returned 4xx/5xx. | Error. |
| `runtime-error` | An uncaught exception or rejected promise. Captured from page start only with `?diagnose`. | Error. |
| `unhighlighted-code` | A visible `pre`, or multi-line `code`, with at least two lines renders all its text in one colour (line-number gutters excluded). Use [`CracktroDeck.snippet(source, { language })` or ANSI escapes](mechanics-styling.md#agentic-source-highlighting). `lines` gives the line count. | Warning, settled only. |
| `a11y` | `rule` is one of `image-alt`, `name`, `img-name`, `contrast`, `undescribed-change`, or any axe rule. | Per rule; axe `minor` is a warning. |

- `a11y` / `contrast` warns on settled text below 4.5:1 (3:1 for text at
  least 24px, or bold at least 18.66px). It composites foreground alpha,
  panel colours and ancestor opacity, then reports the lowest ratio across
  the band canvas and its dots, crosses, lines or grid. Large text meeting
  3:1 is exempt from the **pattern-only** `see-through-text` check.
  For SVG text, an earlier opaque solid rectangle that fully covers the text
  box can supply its background. Overlapping paint of unknown or mixed colour
  is left unmeasured; inspect it visually.
  Use `scan` without `--errors` to see warnings.
- Collision checks use a font-ink estimate for single-line, axis-aligned HTML
  text; wrapped, rotated and SVG text, clipping, overflow and snapshot boxes
  use full text-range bounds.
- Suppress intentional effects on the element or an ancestor:
  `data-cracktro-overlap="ignore"` (deliberate card stack),
  `data-cracktro-overflow="ignore"` (marquee, crop),
  `data-cracktro-see-through-text="ignore"` (intentional text over a texture),
  `data-cracktro-highlight="ignore"` (ASCII art, plain `pre` output).
- Never reported: text inside its own card/button, items dimmed by `reveal()`
  before their step (`explain` gives `reveal-future`), `aria-hidden`
  decoration, elements moving while off-stage.

## Time-aware accessibility

`describe` uses the runtime's step announcer: each consumed step is announced
in a polite `role="status"` live region once settled, from the first of:

1. the slide's `describe(step, total, direction)`;
2. the slide's `slides.md` `#### Steps` item (`captions.js` `steps`);
3. a summary of text the step showed (`data-say` overrides an element's
   words) or removed.

`describe` reports that text per step (`source`: `slide`, `authored`,
`derived` or `none`) and compares consecutive sub-steps. A text change is
covered if the announcement mentions it (`announcement`), the slide/author
described it (`slide`, `authored`), it is in a live region (`live`), or it is
part of the entrance (`entrance`) or still in the settled entrance DOM (`dom`).

- Any other shown/changed text: `undescribed-change` error. Hidden text:
  warning. Text visible only mid-animation is `transient` (neither final DOM
  nor derived announcement conveys it).
- `CracktroDeck.deck().announcements()` returns the last 50; each also fires
  `cracktro:announce` on `window`. Works without `?diagnose`. See `a11y.md`,
  `voice.md`.

## Cost

- Without `?diagnose`: no `diagnose.js` fetch, no creation sites, only a
  `DIAGNOSE` boolean check in `h()`/`svg()`. The step announcer is always on
  and reads text only when a step is consumed and once after it settles; the
  perf guard (`perf.md`) covers this path.
- With `?diagnose`: one `Error().stack` per `h()`/`svg()` element, errors
  buffered from page start, slide clock pinnable by `diagnose.js`.

## Known limitations

- Mid-animation positions are sampled (every boundary plus `--samples`
  between); shorter defects can be missed. Probe with `@k+ms`.
- Seekable: `document.getAnimations()` only (CSS transitions/animations, Web Animations).
  Canvas, WebGL, `requestAnimationFrame`: as-is, slide clock pinned.
- Runtime exceptions: all slides, no attribution.
- `overlap`, `contrast`, visibility: heuristics. Contrast uses underlying solid colours/band.
  Check images, gradients and glows manually in both themes. Built-in rules only unless `--axe`.
- `see-through-text`: settled positions only. `verify/slide.mjs --diagnose` checks
  every step under both browser color preferences, not necessarily both rendered themes.
- Source locations: load with `?diagnose`. Bundles: served file, no source maps.
- Assumes 1920×1080 stage. SVG text: ancestor clipping checked, surrounding shapes ignored.
- Fully clipped? `scan` skips. Use `explain` to locate clipping ancestor.
