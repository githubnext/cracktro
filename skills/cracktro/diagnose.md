# Structured diagnostics

Use structured diagnostics to find rendering defects at any slide, step or
animation sub-step without guessing from screenshots. They report where the
defect is, when it first appears, what causes it and which source line to edit.
Use screenshots for aesthetics and for anything structured data cannot show.

The engine library is `engine/diagnose.js`, which the scaffold copies with the
runtime. The agent CLI is `verify/diagnose.mjs`, and
`verify/fixtures/diagnose/` holds a deck with planted defects.

## Agent loop

1. `scan` the slides you changed. Use `--errors` to see only confirmed defects.
2. For each finding, run `explain` (or `inspect`) on the element at the
   finding's `firstSeen` address. Open the `source` file and line it reports.
3. Make the targeted fix, then run `scan` again on the same slides. Use
   `snapshot` or `diff` on the affected addresses to confirm.
4. Run `describe` after any change to steps, text or animation timing, so every
   meaningful text change still has a textual equivalent (`a11y.md`).
5. Capture `shoot <address>` only to judge aesthetics: colour, balance,
   typography, art. Defects that structured data cannot see also need one:
   canvas, WebGL, or text baked into an image.

```bash
D="node <skill-dir>/verify/diagnose.mjs http://127.0.0.1:<port>/<deck-path>/"
$D list                                  # slides, steps, source files
$D scan my-slide --errors                # confirmed defects, each once, with firstSeen and cause
$D explain my-slide@1.1 'text=Moving badge'
$D diff my-slide@1.0 my-slide@1          # appeared / disappeared / moved / broke
$D describe my-slide                     # per sub-step text changes and step announcements
$D shoot my-slide@1+300 --out /tmp/s.png # pixels at exactly that position
$D city town@1 screenshot --out /tmp/town.png # city map and labels only
$D city town@1 screenshot --game 2.5 --out /tmp/later.png # exact simulation offset
```

Point the CLI at a preview URL from `serve.mjs` (SKILL.md, Preview loop). It
adds `?diagnose` and opens a 1280×720 page with motion on. It uses the same
Playwright and `CHROME_PATH` lookup as `verify/shoot.mjs` and installs nothing.
If the pinned Chromium is missing, it tries installed Google Chrome and reports
the fallback on stderr; an explicit `CHROME_PATH` is never replaced.
For console and uncaught page errors across every consumed step, use
`verify/walk.mjs` as described in [the smoke guide](verify/smoke.md).

## Addresses

| Address | Position |
|---|---|
| `slide` | The settled slide after its entrance (step 0). |
| `slide@k` | Settled after in-slide step `k` (`0` is the entrance). |
| `slide@k.j` | Sub-step `j` of step `k`: the instant of the `j`-th animation boundary after step `k`'s trigger (`j = 0` is the trigger itself). |
| `slide@k+ms` | `ms` milliseconds after step `k`'s trigger. |

`slide` is the stable slide id (a leading `#` is ignored), or a numeric slide index.

`timeline <slide>` lists every step and sub-step with its time and the
animations that start or end there. A boundary is the start or end of a CSS
animation, CSS transition or Web Animation on the slide. Reveal steps,
`steps()` hooks and slide entrances all use the existing navigation code, so no
annotations are needed.

Seeking is deterministic:
- It restarts the slide with `go(i, { restart: true })`.
- It replays steps `1..k` and waits for each to settle.
- It then pauses every running animation and sets its `currentTime`, and pins
  the slide clock (`slide.remaining()` and the `elapsed` counters).
- Seeking the same address twice gives the same snapshot, whatever was seeked
  in between.

Elements are named by:
- their `#id` or `[data-cracktro-id]` anchor, plus a short CSS path below it;
- any CSS selector;
- `text=<visible words>`.

The ids in snapshot output can be used as element arguments.

## Commands and output

Every command prints one compact JSON object. Default limits keep the output
small. The full DOM and full computed styles are never dumped.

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
| `city [address] [query] [ref] [key=value...]` | Read a [repository city](city.md#debugging)'s game state. Without a query: one summary per city on the slide (game, seed, time, entity and NPC counts, script errors, vital signs, selection, camera). With a query (`state`, `npcs`, `npc`, `entities`, `entity`, `events`, `errors`, `economy`), its result, filtered by `kind=`, `state=`, `script=`, `type=`, `match=` and `city=`. Exits `1` when a city reports script errors. |
| `city <address> screenshot [city=<id>]` | Save the map and labels as a PNG (`--out`, default `<address>.png`). Returns `file`, `city`, `time` and `frame` instead of the browser query's PNG `dataUrl`. |

Options: `--filter <regex>`, `--limit <n>` (default 40), `--all`,
`--samples <n>` (extra samples between boundaries, default 1; `--limit` also caps `city` query items), `--errors`,
`--strict`, `--axe <axe.min.js>`, `--out <file>`, `--pretty` and
`--timeout <ms>`.

Exit codes:
- `0`: no errors.
- `1`: errors found, or warnings with `--strict`.
- `2`: usage or browser failure.

`--axe` injects a local axe-core file, such as the bundled one from `a11y.md`,
and runs it at settled positions.

In the browser, `await CracktroDeck.deck().diagnose()` loads the library and
returns the same API: `list`, `timeline`, `seek`, `snapshot`, `inspect`,
`explain`, `diff`, `scan`, `describe`, `city`, `position` and `release`.
For [City time travel](city.md#time-travel), add `--wall <seconds>` or
`--game <seconds>` to a City query. The CLI enables `?diagnose&cityTime`
before mounting, so no real time elapses in the viewer. In that mode an
optional third argument to `city`, `{ wall: seconds }` or `{ game: seconds }`,
advances the selected city before reading it.

`city(target, query)` seeks `target` (a slide address, or a live city id),
waits up to 5 s for its city to mount and returns `{ address, cities }`, or
`{ address, ...result }` with a query object such as
`{ what: "entity", ref: "#42" }`. Without a target it reads every live city,
and returns a `hint` when the city engine is not loaded. Snapshots of a slide
with a city also carry `cities`, the same summaries. Call
`release()` to resume normal playback. The result also carries plain data, so
a tool that JSON-serializes it (and drops the methods) still sees `version`,
`instrumented`, `methods` and `hint`. `instrumented` is `false` unless the
deck was opened with `?diagnose`; `hint` then says to reload with it for
element source locations and early runtime errors. The methods work either way.

To drive slides yourself, `deck().go(target, options)` takes a stable slide id
(`"my-slide"` or `"#my-slide"`) or a 0-based index from `deck().list()`. An
unknown id, `NaN` or a fractional index throws. Plain `go` keeps presenter
semantics: moving back to an earlier slide enters it at its **final** step, so
`go(i + 1)` then `go(i)` lands on slide `i`'s last step. Pass
`{ restart: true }` to enter at step 0 from the forward entrance in any order;
`seek` and `verify/shoot.mjs` do this.

## Findings

Every finding has `kind` and `severity`. When known, it also has `element`,
`text`, `source` (a `file:line` taken from the `h()`/`svg()` call that created
the element, or the slide module file) and `hint`.

- **`error`**: a confirmed defect. It is present in the settled state, or it is
  legible mid-animation for at least 100 ms with a responsible animation.
- **`warning`**: a heuristic. It might be intentional; check it.

| Kind | Meaning | Severity |
|---|---|---|
| `overlap` | Two legible text elements share space. Mid-animation findings carry `transient`, `cause` (the animation, its keyframes and timing) and `duration`. | Error when settled, or when transient for ≥100 ms with a cause; otherwise warning. |
| `covered` | An opaque painted box sits in front of text (stacking order). | As `overlap`. |
| `clipped` | `by` is the ancestor whose `overflow`/`clip-path` cuts the text; `visibleFraction` gives how much is still visible. | Error when settled and the ancestor does not scroll. |
| `text-overflow` | HTML text spills out of its own box (`spill` in design pixels). SVG text has no equivalent layout box; clipping is reported separately. | Error when settled. |
| `svg-text-distortion` | Visible SVG text is stretched unevenly or sheared, for example when an axis is drawn in a stretched `preserveAspectRatio="none"` chart. Preserve the SVG aspect ratio or render labels as HTML beside the plot. For intentional distortion, set `data-cracktro-text-distortion="ignore"` on the text or its container. | Warning, settled only. |
| `offstage` | A visible element extends beyond the 1920×1080 stage. | Error when settled; warning mid-animation (entrances often start off-stage). |
| `flicker` | An element is visible, disappears between consecutive sub-steps, then returns. `visibleAt`, `firstSeen` and `reappears` give the addresses. | Error. |
| `missing-asset` | An image failed to load, or the slide's network request returned 4xx/5xx. | Error. |
| `runtime-error` | An uncaught exception or rejected promise. Captured from page start only with `?diagnose`. | Error. |
| `unhighlighted-code` | A visible `pre`, or multi-line `code`, with at least two lines renders all its text in one colour (line-number gutters excluded). Colour it with ANSI SGR escapes and `CracktroDeck.ansi` (`mechanics.md` "Agentic source highlighting"). `lines` gives the line count. | Warning, settled only. |
| `a11y` | `rule` is one of `image-alt`, `name`, `img-name`, `contrast`, `undescribed-change`, or any axe rule. | Per rule; axe `minor` is a warning. |

Text collision checks use a font-ink estimate for single-line, axis-aligned HTML
text, rather than counting the font's empty ascent/descent area as visible text.
This avoids false kicker/title overlaps in animated band headers without
changing their spacing or entrance. Wrapped, rotated and SVG text retain the
conservative full text-range bounds; clipping, overflow and snapshot boxes
also continue to use full bounds.

Mark intentional effects so they are not reported:
- `data-cracktro-overlap="ignore"` on an element or ancestor, for example a
  deliberate stack of cards.
- `data-cracktro-overflow="ignore"`, for example a marquee or a deliberate
  crop.
- `data-cracktro-highlight="ignore"`, for example ASCII art or plain output
  in a `pre`.

These cases are never reported:
- text inside its own card or button (containment);
- items dimmed by `reveal()` before their step (`explain` gives `reveal-future`);
- `aria-hidden` decoration;
- elements that are moving while off-stage.

## Time-aware accessibility

`describe` uses the same functions as the runtime's step announcer. Each
consumed step is announced through a polite `role="status"` live region once it
settles. The text comes from the first of these that applies:

1. the slide's `describe(step, total, direction)`;
2. the slide's `slides.md` `#### Steps` item (`captions.js` `steps`);
3. a summary of the text the step made visible (`data-say` overrides an
   element's words) or removed.

`describe` reports this text for each step (`source` is `slide`, `authored`,
`derived` or `none`). It also compares consecutive sub-steps.

A text change counts as covered if any of these hold:
- the step announcement mentions it (`announcement`);
- the slide or author supplied the description (`slide`, `authored`);
- it is inside a live region (`live`);
- it is part of the entrance (`entrance`), or still shown in the settled
  entrance DOM (`dom`).

Any other shown or changed text is an `undescribed-change` error. Hidden text is
a warning. Text visible only mid-animation is marked `transient`; neither the
final DOM nor a derived announcement can convey it.

`CracktroDeck.deck().announcements()` returns the last 50 announcements. Each
one also dispatches `cracktro:announce` on `window`. This works without
`?diagnose`. See `a11y.md` and `voice.md`.

## Cost

Without `?diagnose`, the runtime:
- does not fetch `diagnose.js`;
- records no creation sites;
- adds only a `DIAGNOSE` boolean check to `h()`/`svg()`.

The step announcer is always on. It reads text only when a step is consumed,
and once more after the step settles. The perf guard (`perf.md`) covers the
normal path.

With `?diagnose`, the runtime also:
- records each `h()`/`svg()` call site, using one `Error().stack` per element;
- buffers errors from page start;
- lets `diagnose.js` pin the slide clock.

## Experiment

Two agents were given the same task on the fixture deck: find and fix every
defect by editing only `deck/*.js`. Agent A had screenshots only, via a
`.stage` capture after N steps and an optional delay. Agent B had this CLI.
Every shell command was logged. Quality was judged by running `scan` and
`describe` on each result and checking that the control slides were unchanged.

Results from one run (Claude agents, same model, same prompt apart from the
tooling section):

| Metric | A: screenshots | B: diagnostics |
|---|---|---|
| Elapsed time | 77 s | 116 s |
| Tool calls | 13 | 13 |
| Shell output read | ~4.1k tokens | ~4.5k tokens |
| Screenshots viewed | 9 (~11k image tokens) | 0 |
| Fix iterations | 2 | 2 |
| Defects claimed fixed | 7 of 7 | 7 of 7 |
| Defects left, per the oracle | 1 (`flicker` still hides and re-shows text with no description) | 0 |
| Announcements verified | No | Yes (`describe --strict`) |
| Controls unchanged | Yes | Yes |

B read about 70% fewer tool-output tokens (~4.5k against ~15k including
images), because it read compact JSON rather than images. It took longer in wall-clock time, since each CLI call
boots a browser. A fixed what it could see. It missed the change that has no
visual signal (an unannounced step), and it did not confirm that its fixes
held at intermediate sub-steps.

Running the oracle on A's result also exposed a false positive in this tool.
A text range includes the font's full content area, so text that fits
exactly in an `overflow: hidden` box was reported as clipped. Clipping now
tolerates up to a quarter em on each edge for text, and the `clean` control
covers this case.

Caveats: the fixture is small, this is a single run, and the slide ids and
source comments hint at the defects. Image tokens are estimated at
width × height / 750. Treat these numbers as indicative rather than
conclusive.

## Known limitations

- Mid-animation positions are sampled: at every boundary plus `--samples`
  points between boundaries. A defect shorter than the sampling gap can be
  missed. Use `@k+ms` to probe a specific time.
- Only motion that the browser exposes through `document.getAnimations()` can
  be seeked: CSS animations, CSS transitions and Web Animations. Canvas, WebGL
  and `requestAnimationFrame`-driven JavaScript motion are seen only as they
  are at the moment of capture. Pinning the slide clock steadies most
  clock-driven slides.
- A runtime exception is reported on every slide. Exceptions are not
  attributed to a single slide.
- `overlap`, `contrast` and the visibility thresholds are heuristics. Contrast
  ignores background images and gradients. Without `--axe`, only the built-in
  accessibility rules run.
- Source locations need `?diagnose` from page load. For decks built with a
  bundler, they point at the served file, without source maps.
- Diagnostics assume the 1920×1080 stage of the default layout.
- SVG text is not checked for overflow against a surrounding shape, since SVG
  shapes do not define text layout boxes. Actual ancestor clipping can still
  be reported.
- `scan` does not report an element that is clipped away completely, because
  it only checks elements that are still visible. Use `explain` on the element to get the
  clipping ancestor.
