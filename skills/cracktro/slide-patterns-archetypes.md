# Slide archetypes

Load when choosing a slide's skeleton and step engine, or building one. Router, shared rules and the gh-aw
reference deck (`#id` and prefix sources): [slide-patterns.md](slide-patterns.md). `story/check.mjs` reads the
`### ` headings under `## Archetypes` as the dossier `layout` vocabulary: keep them exact and add no other `### `
headings there.

## Pick an archetype

An archetype is the slide's skeleton and step engine (dossier `layout`). Inside a data archetype choose
technique, composition and animation with `visual-language.md`; one archetype hosts many visualizations.

Before locking the skeleton: would a viewpoint reveal an occluded fact? Is this about
the inside or the assembly? Must scale be experienced? Does an actor follow a meaningful
path? Do the data form a spatial population, surface or environment? Is the camera change
a beat? Any yes: include one [Cracktro3D concept](cracktro3d-recipes.md) and record the
[spatial decision](cracktro3d-storytelling.md#record-the-decision). Pick the clearest
explanation, not the newest effect. Keep precise ranks, lookup, dense comparisons,
conventional charts, code, tables and prose-heavy arguments flat.
For a plan → spatial explanation → precise flat result, select a
[hybrid transition](cracktro3d-recipes.md#hybrid-transitions) and keep the same object keys.

| Message | Archetype | gh-aw references (`#id` · prefix) |
|---|---|---|
| "This config causes that behaviour" | Code ↔ consequence split | `#actions-basics` `gha`, `#anatomy-of-a-workflow` `an`, `#reuse-your-ci` `cwa`, `#sandboxed-steps` `sbx`, `#github-native-governance` `gng` (lock lines stepped through the gates they meet) |
| "Input is transformed into output" | Transform pipeline | `#turn-intent-to-workflow` `pfx`, `#compiler-normalization` `nz`, `#safe-outputs` `so`, `#supply-chain-hardening` `ch` (authored lines wired to the hardened jobs they compile into) |
| "One entry point picks the right path" | Router / hub fan-out | `#agentic-workflows-router` `gdr`, `#model-routing` `mr`, `#adaptive-routing` `ar` |
| "Agents and people hand work to each other" | Swimlane hand-off loop | `#event-driven-hand-offs`, `#daily-improvers`, `#terminal-stylist`, `#delight` (`polishLoop`) |
| "Data crosses a trust boundary only here" | Boundary map with travelling packets | `#safety-and-control` `sec`, `#memory-with-a-history` `mhl`, `#distributed-tracing` `dtr`, `#github-app-permissions` |
| "An attack is tried and stopped" | Scenario console | `#agentic-attacks` `atk`, `#integrity-filtering` `igf` |
| "Watch the code become the result" (build-up, compile, walkthrough, run) | Kinetic code story (`kinetic.md`): declarative panels and beats, no per-slide animation code | starter `#feature-kinetic`; `kinetic/examples/` scenes |
| "Layers protect a core" | Physical metaphor on canvas | No current reference slide |
| "This line triggers this rule and this fix" | Trace across panels | `#actions-linting` `awl` |
| "Outcomes improve together over time" | Animated dashboard | `#turn-workflow-to-value` `tv` |
| "Here is what the data shows" | Measured chart that animates into evidence | `#fuzzy-schedules` `fzs`, `#week-of-daily-runs` `fzw`, `#continuous-web-accessibility` `a11y`, `#how-prs-land` |
| "The old way vs the new way" | Side-by-side race / strike-out | `#merge-fast-unslop-daily`, `#its-ok-to-noop` `nop`, Trust the process `tp` |
| "This scales to a fleet" | Dense canvas grid | `#hyperscale-agentics` `hyp`, `#aw-maintenance` `mnt` |
| "Everything hangs on this" (dependencies, calls, ownership) | Story-driven graph explorer | No gh-aw reference; starter `#feature-graph` (massive, WebGL), `#feature-graph-flow` (small, laid out at design time and baked as static SVG) |
| "Grade the process, not just the output" | Drillable unit chart by question | `#the-grader-catalog` `gcat` |
| "Explore it yourself" | Clickable explorer | `#for-pms` `pm`, `#continuous-web-accessibility`, `#work-queue-modeled` |
| "Related facets" | Static figure + fact list series | `ops-visuals.js` panels on the docs landing page (no deck slide uses it now) |
| "Config scope, step by step" | Boundary map with streaming packets | `#opentelemetry` `otx` |
| "A turning-point idea" | Concept manifesto | `concept-style.md` |
| "How to use a tool" | Guide board | `guide-style.md` |
| "Who uses it" (customer logos) | Brand Grid | `brand-grid.md` |
| "What do you think?" (the audience answers on their phones) | Live quiz, vote and leaderboard (`engine/quiz.js`) | `room-activities.md` "Live quizzes"; demo deck `room/examples/quiz/` |

## Archetypes

### Code ↔ consequence split

- **Layout:** file panel left (tab with filename, numbered lines, syntax spans; `CracktroDeck.ansi` renders agent-coloured code), resulting run/diagram right; optional footer strip (`gha-foot`) tying it to gh-aw.
- **Mechanics:** tag each code line *and* diagram part with `data-lit="<stages>"` (space-separated; one line can light several stages). `reveal(el, LAST)` toggles `cr-reveal-lit` on matches and mirrors the stage on `el.dataset.step`; CSS dims the rest. No `show(s)` or hook wrapping (`mechanics-steps.md` "Opt-in per-step emphasis").
- **Why:** the eye jumps between cause and effect without narration.

```js
const ln = (s, ...kids) => h("span", { class: "x-ln", "data-lit": s }, ...kids);
// …build el from ln("1 3", …) lines and h("div", { class: "x-box", "data-lit": "2" }, …) parts
return { group: "story", el, ...reveal(el, LAST) };
```
```css
.x:not([data-step="0"]) :is(.x-ln, .x-box) { opacity: .35; }  .x :is(.x-ln, .x-box).cr-reveal-lit { opacity: 1; }
```

### Transform pipeline

- **Layout:** Step through prompt → Markdown → lock file → result in one stable area. For a line-by-line comparison, place authored and compiled files side by side (`nz`), with chips naming each fix.
- **Mechanics:** a fix table (`FIXES`: source line, output line, chip) drives synchronized highlights; typed text for the input stage; a phase table for timing.
- **Why:** shows the compiler or agent as a visible transformation, not a black box.

### Router / hub fan-out

- **Layout:** request bubble left, hub with numbered steps centre, stacked destination rows right, curved SVG wires between.
- **Mechanics:** a loop types a request, advances `stage`, lights one route (`.gd-wire.on`: blue flowing dash). Adaptive variants add one column per run and update per-model success counts.
- **Why:** turns "it picks the right X" into a spatial choice the audience watches happen.

### Swimlane hand-off loop

- **Layout:** 2–3 labelled lanes (schedule · agents · people), octicon nodes and pills, a measured stats strip or before/after card beside it. 1800×600 SVG.
- **Mechanics:** `aw.lanes`, `aw.edges` and `aw.process` (see `mechanics-diagrams.md` "Animated processes"); the token travels each edge, arriving lights the node and lane. Use `aw.cues` when the cycle branches (a gate rejects, a candidate dies). For "agent files issue → Copilot fixes → a card row flips before → after", build a builder like gh-aw's `polishLoop(cfg)` (grep `const polishLoop`): config supplies lanes, labels, rows, chips and stats; it returns `{ svg, stats, enter, tick }`.
- **Why:** asynchronous collaboration becomes a visible relay; the flipping card ties the loop to one shipped change.

### Boundary map with travelling packets

- **Layout:** one SVG (`viewBox 0 0 1700 700`) with zones (VM, host, firewall, destinations) as rounded regions; wires cross boundaries only at gates.
- **Mechanics:** port gh-aw's enterprise helpers (grep `const xStage`): parts carry `data-s` (step lit) and optional `data-e` (step it goes dark); `<path data-p="k">` spawns a packet that travels to arrive at step `k`. `xStage(svg, n, every, hold, onStep)` returns `{ enter, tick }`; escape text with `xEsc`. `.xsv [data-s]` rests at `.2` opacity, `.on` is 1, `.on.now` gets a soft glow in `--hc`.
- **Why:** where data may and may not flow is the whole security argument; showing it moving makes it stick.

### Scenario console

- **Layout:** scenario strip (selectable), a terminal (`header` with three dots + title), a defence-layer list that stamps BLOCKED/CAUGHT, standards chips (OWASP).
- **Mechanics:** a per-scenario event plan (`in` untrusted input, `cmd` typed command, `blk` block at a layer). Typing is driven from `tick` using `CracktroDeck.now()`; delayed callbacks capture a generation counter so a scenario switch or tour jump cannot land stale effects:

```js
const g = gen; setTimeout(() => { if (g !== gen) return; /* stamp the layer */ }, PK);
```
- **Why:** attacker intent and the exact layer that stops it appear in one frame.

### Physical metaphor on canvas

- **Layout:** a protected core centre, one visible shape per defence layer around it, attacks stopping at the layer that catches them; label layers on the picture, not a legend. Sequential pass/fail checks are gates in series (Transform pipeline), not nested layers.
- **Mechanics:** canvas redrawn in `tick`; **bake static glows into offscreen sprites once** (`bake(w, h, paint)`), never `shadowBlur` per frame (`perf.md`). Use `font(role)` for canvas text.
- **Why:** "defence in depth" becomes a memorable picture rather than a list.

### Trace across panels

- **Layout:** two source files left and right with findings panels below them, a rule card centre; the peak bridges matching findings with one fix label each.
- **Mechanics:** a stage-sized SVG overlay (`viewBox 0 0 1920 1080`) draws wires from each flagged source line through its rule to its finding; `tick` fires the rules in turn, `onNext` skips to the finished cascade, and `still()` draws the peak.
- **Why:** static analysis reads as a traceable path from code to fix.

### Animated dashboard

- **Layout:** 4 KPI tiles over 3 aligned chart panels sharing one time axis, a week counter, a caption.
- **Mechanics:** **one progress variable** drives clip widths, cursor dots, guide lines, KPI numbers and the counter; `onNext` skips to the end if the presenter is ahead; `.done` lands at the finish with one `sfx` cue.

```js
const p = clamp(((t - t0) / 1000 - START) / DUR), w = (1 - (1 - p) ** 2) * (N - 1), x = xs(w);
clips.forEach(r => r.setAttribute("width", x + 12));
onNext() { if (!t0 || done) return false; t0 = Math.min(t0, now - (START + DUR) * 1000); return true; }
```
- **Why:** several outcomes advancing in lockstep read as one story.

### Measured chart that animates into evidence

- **Patterns:** a hypothetical state morphs into measured data (`fzs`: every workflow at `0 0 * * *` spikes, then eases to its real hashed time); a heat map with an hour playhead revealing columns and summing totals (`fzw`); bars that grow with a stagger; a timeline whose dots are buttons (`a11y`).
- **Mechanics:** custom SVG on a wide `viewBox`, `ease = u => u < .5 ? 2*u*u : 1 - (-2*u + 2) ** 2 / 2`; CSS bar growth:

```css
.x-b { transform-box: fill-box; transform-origin: bottom; transform: scaleY(0); }
.active .x-b { animation: du-grow .6s cubic-bezier(.3,1.3,.4,1) forwards; animation-delay: calc(.6s + var(--i) * 60ms); }
```
- **Rules:** label measured and synthetic data-derived parts separately; do not label conceptual parts. Add a `content-rules.md` Exception and a `refresh/<slug>.md` (`data-refresh.md`); tabular figures for numbers; regressions get a dashed orange outline, not colour alone.
- **Story:** choose the idiom, step order and annotations with `data-stories.md` (task-to-idiom table, layer order data → reference → statistic → highlight → annotation, recipes).

### Stepped timeline and crew clusters

- **Layout:** a scrolling dated rail (`aw.history`) optionally driving a contribution grid (`aw.activity`), or teams as clusters, rows or a community wall (`aw.crew`, entering with `aw.flock`).
- **Wiring, options and evidence rules:** [slide-patterns-timeline.md](slide-patterns-timeline.md).
- **Why:** history and teams read as people and dates in motion, not a list.

### Side-by-side race / strike-out

- **Layout:** two lanes (slow/old vs fast/new) on one cycle (`CYC`), each with its own timing constants; or four cases where the invented output is struck out and the honest alternative lit (`nop`).
- **Mechanics:** one cycle clock, per-lane offsets; rejected items get `text-decoration: line-through` + muted or orange colour + a text label.
- **Why:** contrast persuades faster than a list of benefits. Pair blue vs orange (or blue vs green with labels), never red vs green.

### Dense canvas grid

- **Layout:** a central field of small cells (repos), telemetry sinks and outcome cards around it, a return lane closing the loop, a scale ruler stating what one cell stands for.
- **Mechanics:** per-cell state in typed arrays (`Uint8Array(MAX * MAX)`), waves sweep cells per phase, particles report to sinks, counters accumulate.
- **Why:** fleet scale is felt spatially; the ruler keeps it honest.

### Drillable unit chart by question

- **Layout:** a schematic record strip (the thing measured) above one `<button>` cell per measurement in one block, morphing into one column per question over a shared baseline; direct labels give count, the question in plain words and what it reads; a click opens the cell's detail card.
- **Mechanics:** cells keep identity (`transform: translate()`, per-cell `--d` delay) so the sort is visible; `section.dataset.step` drives a lit-all peak callout then a dim-the-rest defaults ring in pure CSS; compute counts from the data array, never type them; a Show evidence excerpt pins the record's scope.
- **Why:** a large reference becomes one claim about the record while every item stays one click away.

### Clickable explorer

- **Mechanics:** real `<button type="button">`s built with `h()`, `aria-pressed` kept in sync, keyboard equivalents through `onNext`/`onKey` (Space/Backspace switch tabs) so presenters never need the mouse; also react on `focus`.
- **Why:** invites the audience to explore after the talk without breaking the presenter flow.

### Story-driven trace explorer

- **Layout:** one embedded UAS explorer (`CracktroUASExplorer.slide({ embed: true, story })`) filling the board, a one-sentence caption per step above it; view switcher, tracks and transport visible but quiet.
- **Mechanics:** each → applies the next story step to the *same* explorer and replay worker (mode, focused session, symbolic selection such as "the costliest call", time); audience changes show "Return to story" (`r`); state lives in a `&uas=` deep link (`uas-explorer.md`).
- **Why:** a recorded multi-agent run becomes a few claims (delegation, context pressure, a large tool result, cost, controls) without losing free exploration.

### Story-driven graph explorer

- **Layout:** one embedded graph viewer (`CracktroGraph.slide({ embed: true, precomputed, story })`) filling the board, a one-sentence caption per step, toolbar quiet in a corner. Use for dependency, call, service, org or ownership graphs over ~40 nodes or that the audience explores (smaller static ones: `diagram-layout.md`); smooth at thousands of nodes and edges.
- **Mechanics:** layout is precomputed (`graph/layout.mjs`) or runs in a worker, never on the page; WebGL for large graphs, edges bundled into trunks. Each → applies the next `focus` step (overview → hub and neighbors → a cluster or bridge); full screen, search and click-to-select stay available (`graph.md`).
- **Why:** the overview shows scale and shape; the steps turn a would-be hairball into two or three claims about specific nodes.

### Static figure + fact list series

- **Layout:** SVG figure one side, kicker, heading, tag, 3–5 staggered fact rows (`--i`) and one operator note; several slides share the frame and a data object (`window.AW_OPS_VISUALS` from `ops-visuals.js`, also used on the docs landing page).
- **Why:** comparable facets read as a set; no animation needed when the diagram already explains.
