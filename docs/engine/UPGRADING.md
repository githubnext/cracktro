# Move one slide to the worker

For decks pinned to **v0.11.5 or earlier**, first follow the
[graph v2 migration](../../skills/cracktro/animation-graph-v2.md).
Refresh the whole engine with the usual scaffold command and serve it with
the skill's `serve.mjs`. No new script tag or deck-wide graph is required.
The ports below are optional for slides that never declared animation.

**One-line entrance:** add `graph: 600` to a slide and use
`transform: scaleX(var(--progress, 0))` on its meter. No `enter`, `tick`,
or track file is needed. `--progress` reaches 1 after 600 ms and stays
there until exit. An existing `tick(t, frame)` can read
`frame.values["--progress"]`. Use [named cues](#replace-a-numeric-loop)
when you need separate timings or a different variable name.

## Playbook: upgrade an existing tutorial deck

Run these Bash commands from the repository root. `demo` is the current
tutorial; substitute your deck directory and title. For a layout
with `slides.md` **outside** the deck, omit `--dir "$deck"` on the validation
and refresh commands so the scaffold uses the configured paths. Keep the
explicit `--dir "$reference"` for the disposable comparison deck.

### 1. Compare before changing anything

Save a restorable copy of the deck and its Markdown, including ignored
files. Git alone won't back up the ignored `demo/` directory. Record the
current title, three Right presses, the first band change, and representative
content slides at a consistent viewport. Then generate a **separate**
reference from the updated skill:

```bash
skill=skills/cracktro
deck=demo
node "$skill/scaffold.mjs" --dir "$deck" --validate-sources
reference=.cracktro-work/reference
mkdir -p .cracktro-work && mkdir "$reference" || exit 1
node "$skill/scaffold.mjs" --dir "$reference" --title cracktro
for file in deck.js deck/{title,citation-research,feature-data-story,design-a-theme}.js; do
  if test -f "$deck/$file"; then
    diff -u "$deck/$file" "$reference/$file" || test "$?" = 1 || exit 1
  else
    printf 'Not in this deck; skip %s\n' "$file"
  fi
done
```

Stop on validation or scaffold errors. A diff is a **review list**, not
a patch to apply wholesale. No diff means the five authored files already
match. Use the generated reference, not raw `starter/` templates containing
`"%INTRO%"` and other placeholders. Don't add absent tutorial slides to
a custom talk. Minimal and light starters can use the individual patterns
below without adopting the tutorial kit.

### 2. Refresh the engine, then port only the matching behavior

Run `node "$skill/scaffold.mjs" --dir "$deck"` to refresh the runtime and
its module tree together. It preserves existing authored JS; running it
alone does **not** port the slides. Keep local IDs, slide order, content,
citations, notes, theme and music. Work through these changes in order,
checking each slide before moving on:

| File | Changes to merge | What to check |
| --- | --- | --- |
| `deck.js` | Bring over `.ct-heading-loop` styles, `entryGraph`, its kit export and `graphFor`. Merge any existing selector rather than replacing it. | A normal heading starts after 100 ms and settles at 1 s. Explicit declarations and authored ticks keep control. |
| `deck/title.js` | Follow the [StepRise port](#worked-port-presenter-triggered-rise). Keep `steps()`, the visibility classes and the static path. | Right reveals Install, Generate, Present independently. Left then Right replays only the removed row. Copy and live stars still work. |
| `deck/citation-research.js` | Combine the heading and five 450 ms cues with `entryGraph`, starting at 0, 550, 1100, 1650 and 2200 ms. | The prompt settles at 2650 ms. Citation links and locators still work. |
| `deck/feature-data-story.js` | Generate one 650 ms cue per bar, staggered by 55 ms. Bind each mark to its own `--bar-N` via `--bar-progress`. | Eight bars settle at 1035 ms. Guide, median and outlier still wait for input. |
| `deck/design-a-theme.js` | Use one 14 s `--drift` graph and keep `tick: live`. | Skin labels update, Projector pins the previews and reduced motion stops drift. |

Remove the replaced keyframes or inline writers with each port, not shared
rules still used elsewhere. Do not convert step-triggered demos, canvas
painting or interactive simulations to entry cues. For a slide that must
stay on its original animation code, omit `graph` and have `graphFor`
return `undefined` for it.

### 3. Verify and roll back safely

```bash
node "$skill/scaffold.mjs" --dir "$deck" --validate-sources
node "$skill/serve.mjs" --dir "$deck"
```

Use the printed HTTP URL. Check each changed slide on first entry, after
leaving and returning, with `?motion=off`, and in still export. Compare
against the saved captures, including rapid forward/back steps. Direct
`file:` previews should remain readable but do not exercise workers.
If a port fails, restore that authored file from backup; restore the
dependent kit and slides together if reverting `entryGraph`. If reverting
the engine too, restore the complete saved deck, not just `runtime.js`.
Repeat the comparison after upgrading; remaining differences should be
intentional local customizations. Discard only the temporary reference.

## Try the animation graph example

Open `#feature-animation-graph` in a fresh tutorial over HTTP(S). The
[slide module](../../skills/cracktro/starter/deck/feature-animation-graph.js)
shows how to drive several CSS variables from one worker. To add the
example to an older tutorial with the same kit, copy that module and
its [companion Markdown](../../skills/cracktro/starter/slides/feature-animation-graph.md)
from the reference into the matching directories, add its link to
`slides.md` after `feature-visual-concepts`, then run
`node "$skill/scaffold.mjs" --dir "$deck" --sync-scripts --reading`.
This regenerates the slide script list and captions from the manifest.

For a layered example, continue to `#feature-orbital-loom`. See the
[animation graph guide](../../skills/cracktro/animation-graph.md) for
techniques and [MSAGL layout](../../skills/cracktro/diagram-layout.md)
for regenerating the routed diagram.

## Rebuild the tutorial intro

From the repository root:

```sh
npm --prefix skills/cracktro run engine:migrate
npm --prefix skills/cracktro run --silent engine:validate -- starter/content/graph.json starter/content/tracks.json
node --test skills/cracktro/engine/migrate.test.mjs skills/cracktro/engine/migrations/index.test.mjs
```

The one-time extraction from the old title and deck scripts is checked in as
[`starter/intro.json`](../../skills/cracktro/starter/intro.json). Edit that
source, not its generated copies. It contains the title strings, snapshot,
copy and live-data labels, repository, theme, music and two millisecond cues.
The converter expands the easing curves into tracks and preserves `content`
on the graph. It does **not** run or parse arbitrary slide JavaScript.
For another deck, first separate its data from the event handlers as below.
Use `engine:migrate -- --source path/to/intro.json --out path/to/output`
from the skill directory to try another input. Unsupported source fields
or malformed timings produce a nonzero exit and a `migration-report.md`
checklist. Do not publish stale output after a failed conversion.

Commit the [generated files](../../skills/cracktro/starter/content/) with
the source. A fresh tutorial scaffold embeds them in the external title
module and shared deck configuration; no runtime fetch or inline script
is needed. A scaffold refresh deliberately preserves existing authored
files. For an existing deck, port its title in place or copy the relevant
changes from a fresh scaffold, keeping local content and steps.

## Worked port: presenter-triggered rise

Before, toggling the shown class started `animation: rise .45s ease-out both`.
The reveal clock belonged to the browser. After, the title's `steps()`
still returns `[done, 3]`, and the graph uses one slot per revealed row:

```js
graph: {
  operators: { title: { op: "StepRise", params: { count: 3 },
    context: { "--kicker": "track:kicker" } } },
  tracks, stepMs: 450, stillMs: 1000,
},
```

1. Keep semantic DOM, keyboard state, visibility, clipboard and ARIA updates
   in `build` and the existing event handlers. For new operator-owned DOM,
   use `ctx.create(tag, parent, className)` in `mount` and `ctx.emit` for
   static attributes and text. `StepRise` reuses `ctx.container` (the slide
   host), so no wrapper changes its child selectors.
2. Allocate stable numeric properties with `ctx.slot` in `mount`. Use a
   short, scoped name per independent value. Here `--reveal-1` through
   `--reveal-3` are dimensionless progress, while `--kicker` uses the
   slide-local clock. Avoid writing these properties from `tick`.
3. In [`StepRise.update`](../../skills/cracktro/engine/operators/StepRise.js),
   read the start times from `frame.inputs.get("steps")`. Sample the
   `reveal` track at `t - start` in seconds, writing only
   `frame.values[slot]`. No timers, layout reads or structural ops.
   The adapter truncates the list when going back. A second press can
   start another row before the first finishes. `stepMs` includes any
   delay; `stillMs` covers the initial entrance. Export completes all rows.
4. Replace the keyframes with CSS such as `opacity: var(--reveal-1, 0)`
   and `transform: translateY(calc(.3em * (1 - var(--reveal-1, 0))))`.
   Keep units, scale and blur in CSS. Only enable these formulas on the
   graph path; direct-file and initially reduced-motion previews must
   show readable rows immediately.
5. Register a new operator in `engine/operators/index.js` and include its
   source in `CORE_ENGINE` in `scaffold.mjs`. Test the port without a DOM:
   `evaluateAt(graph, tracks, 2.25, { steps: [2, 2.1] })` should have two
   different nonzero row progress values and a zero third row. Then
   compare Chrome captures at the [recorded offsets](recon.md#baseline),
   including reverse, reduced motion and still export, before removing
   old writers. The interactive host is not a second renderer.

## Versioning

Author graph documents at `version: 2` and track documents at `version: 1`.
The slide `graph` declaration defaults to v2. Document migrations don't
rewrite authored slides or host module imports. For each incompatible document
change append a pure `vN → vN+1` function to the corresponding list in
[`engine/migrations/index.js`](../../skills/cracktro/engine/migrations/index.js).
For incompatible operator parameters, increment the definition's `version`
and append a `({params}) => ({version: N + 1, params: ...})` migration to
its `migrations` list. Omitted operator versions mean v1. Add old/new
fixtures to `engine/migrations/index.test.mjs`. Load and validation share
the upgrade path; validation prints `{errors, applied}` including each
upgrade's path, source and destination versions. Unknown future versions
are errors, not defaults.

## Replace a numeric loop

Suppose an existing slide creates a bar in `build`, with logic like:

```js
enter() { start = CracktroDeck.now(); },
tick(t) { bar.style.transform = `scaleX(${Math.min(1, (t - start) / 600)})`; }
```

Keep the bar and its semantics. Add a property to that slide's registration:

```js
graph: { signals: { fill: 600 } },
```

Set the formula in the slide's existing CSS:

```css
.bar { transform-origin: left; transform: scaleX(var(--fill, 0)); }
```

The `Host` operator exposes `--fill` on the slide root, not a new wrapper.
The worker samples the cue as a linear track, clamps it after 600 ms and
the applier writes only changed numeric values. Remove the obsolete timing
code after comparing the result. For comparison, omit the graph while
the old `tick` is still present. Never maintain two writers to the same CSS
property. Keep unrelated hooks; `enter`, `leave`, steps and `still` still run.

For an expression, use `graph: { signals: { x: "20 * sin(t)" } }`
and `translateX(calc(var(--x, 0) * 1px))`. For native operators and a
score, put them on the same graph. The optional callback below belongs
on the built slide:

```js
graph: {
  root: "local",
  operators: {
    local: { op: "Host", params: { host: true }, context: { "--fill": "track:fill" } },
  },
  tracks: {
    version: 1, bpm: 100, rowsPerBeat: 4,
    tracks: { fill: [{ row: 0, value: 0, interp: "linear" }, { row: 4, value: 1 }] },
  },
  stillMs: 600,
},
tick(t, frame) {
  this.el.classList.toggle("complete", frame.values["--fill"] === 1);
},
```

The example reaches row 4 at 0.6 s. `frame.t` is the applied time in
seconds; `t` remains the deck clock in milliseconds. Keep callbacks for DOM
work, not to recalculate graph variables. Explicit graph intervals exclude their end:
choose a duration covering the whole intended visit, not just the reveal.
Names and time are local; another slide can use `local` and `fill` without
sharing state. `graphDocuments` from `animation.js` compiles the declaration into graph and
track data in Node, without executing the authored slide. It does not parse
arbitrary JavaScript or convert DOM callbacks automatically.

For repeated effects, see the [starter's `graphFor`](../../skills/cracktro/starter/deck.js):
it returns the same delayed, eased heading cue for matching slides without
an authored tick. Each instance has its own worker, not a shared timeline.
An explicit graph wins. For a starter slide with coordinated entrances,
return `graph: entryGraph(el, cues)` from `build` using `entryGraph`
from the kit. This combines the heading and
content cues in one worker. Use final styles by default and apply the
animated formulas under `.ct-heading-loop` so a file preview or a deck
opened with reduced motion shows the completed content. See
[research citations](../../skills/cracktro/starter/deck/citation-research.js)
and the [staggered bars](../../skills/cracktro/starter/deck/feature-data-story.js).
Keep presenter-driven steps separate: entrance time starts on slide
entry, not when the presenter presses an arrow key. The
[theme preview](../../skills/cracktro/starter/deck/design-a-theme.js) uses
a full graph for drift and keeps its live skin label on the UI thread.

## Check the result

Compare the same viewport and inputs at entry, mid-rise and settlement.
In the example expect 0, 0.5 and 1 at 0, 300 and 600 ms. Check reduced
motion and export, leave for a legacy slide, then return. The original inline
properties should be restored on leave. Inspect `controller.inspectGraph()`
at each sample. For a runnable example see the
[radar](../../skills/cracktro/starter/deck/feature-animation-graph.js)
and the [lifecycle API](../../skills/cracktro/mechanics-lifecycle.md#worker-graph-loop).
