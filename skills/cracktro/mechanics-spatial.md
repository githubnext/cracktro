---
keywords: spatial layout, slide map mosaic, slide cursor, two-page spread, spatial preview quality, responsive thumbnails, CracktroDeck.preview, setLayout, preview-capture, panelsPerSpread
---

# One story, two presentation layouts

Write the bands, slides, builds, reading equivalents and interactions once.
Grid is the default. Spatial projects the same IDs into illustrated spreads
and frames the same live scene. The text-only reading view is independent:
`?view=reading&layout=spatial#<id>` waits to lay out panels until the reader
switches to the stage.

## Upgrade an existing deck

1. Refresh the engine with the [normal upgrade](update.md) (shared runtime:
   [workspace upgrade](workspaces.md#upgrade-and-rollback)). Ship `spatial.js`
   beside `runtime.js`. Only spatial viewing and spatial exports fetch it.
   No slide edits or extra script tags.
2. From the consumer root run `node <skill-dir>/scaffold.mjs --reading` or
   use the integrated build. Generation derives layout hints from the slide
   metadata and records which modules can be built on demand. Use a full run
   after placement changes; `--only <id>` updates one slide's metadata.
3. Open `?layout=spatial#<id>` to see the spread. Press **Space** or **Enter**
   to open that specific panel. Compare `?layout=grid#<id>`.

Scripts still register in order. In both layouts the generated index can place
modules with literal `group`, `key` and `under` before running their builders.
The runtime mounts the visible spread, briefly keeping the outgoing spread
during a turn. Zooming in drops offscreen neighbors. A cold panel doesn't
start its graph or enter its scene. Selecting a mounted draft promotes it;
leaving the spread discards unvisited drafts and cancels graph prewarming.
Keep builders repeatable and
start workers, timers and subscriptions in `enter`, not `build`. Page
turns don't visit slides, advance builds or mark lessons complete. Dynamic placement,
startup dependencies such as locks and soundtrack declarations, localization,
diagnostics, prebuilt `slides` arrays and older decks without routing metadata
keep their usual construction path. Those decks still get spatial previews.
Return placement fields directly on the slide. Unknown object spreads,
computed keys and later placement mutations prevent safe deferral. Presenter
windows build slides at startup for the next-slide preview. Search uses
published text where available. A text query can build missing entries on
demand, retaining the text rather than the unvisited slide trees.
Single-slide embeds always use grid, regardless of saved preferences.

For a score that varies by slide ID, register the layers in
`synth({ soundtrack: { slides: { routes: { relay: { instrument: "mechanical", everyBars: .25 } } } } })`
instead of returning them from `graphFor`. The score needs those layers at
startup, before the slide's first visit. This keeps the slide builder lazy.
If you also use `graphFor`, the engine builds modules at startup by default.
Set `graphFor.soundtrack = false` on the callback before `create()` only if
it never returns a `soundtrack` field (even `soundtrack: false`).

Use `deck.list()` for navigation and stable IDs, not unvisited DOM. For legacy
startup code that inspects all scenes or depends on builder order, set
`presentation.preview: false` to keep eager builds; this doesn't disable spreads.

## Responsive thumbnails for large decks

In spatial layout, **G** shows every spread as a miniature mosaic page,
preserving page breaks and relative panel positions. The map balances pages
across rows, gives denser spreads more width and scrolls on small screens
rather than shrinking the panels indefinitely. Select a tile to jump there.
The map trims excess page height and fits tiles to the deck's aspect ratio.
Thumbnails stay uncropped, even when the presentation uses tall panel slots.
Tiles use published thumbnails and the preview headline and caption for
accessible labels. Without a thumbnail, the map can show a ready image or
simple SVG from the slide's preview alongside the numbered title. It never
builds unvisited scenes to fill the map. **D** switches to the band-based view
designer; **Esc** returns to the mosaic.

For reviewed decks, install the [browser prerequisites](setup-verify.md#optional-screenshot-verification)
and add `--thumbnails` to the publishing build:

```sh
node <skill-dir>/scaffold.mjs --stage dist --thumbnails
# Or, in a workspace:
node <skill-dir>/workspace.mjs build --url https://owner.github.io/project/ --thumbnails
```

Publish the entire output, including `thumbnails/`. The build captures the
entry view and indexes searchable slide text and notes. An unvisited routed
panel uses a lazy `<picture>` instead of constructing the scene. The browser
selects a 320, 640 or 960 pixel PNG using the displayed panel width and
device pixel ratio. During zoom the decoded thumbnail fades into the live
slide at the same camera position. Reduced motion skips the fade.
Regenerate after visual or content changes. Without this flag,
builds need no browser and use the live preview parts described below.

When the zoom-out finishes, the spread parks the active graphics. WebGL graph slides release
their viewer unless `release: false` is set, and treemaps release their
canvas backing store. Reopening the parked panel restores its view without
replaying the build. This doesn't unload visited slide modules or their data.

On a phone, turn through the deck twice, zoom into a panel, then return to
the spread. Check that the selected image size matches the panel in Safari
Web Inspector and that detached previews don't accumulate across turns.

## Design a spread

A scene opens as a flat two-page spread: read down the left page, then
down the right. Keep
important subjects clear of the center gutter. A single frame can fill the whole spread.
The automatic layout fits **up to twelve frames per spread**, six per page.
Full pages mix rows of two or three panels, with wider cells for dense subjects.
On narrow panels, keep headlines short enough to read in three lines.
It balances longer bands over multiple spreads in story order and prefers
to keep examples with their parent. A band header counts as a frame; a build
doesn't. Automatic layout groups adjacent short bands in story order to aim
for **at least two panels per page**. A leftover short band can join a larger
neighbor if it fits. Different camera settings or spread limits, explicit
breaks and authored boxes keep scenes separate. Use `breakBefore: true` on
a band's first slide to guarantee a fresh spread.

Before coding the scene, decide what reads **from far away**: a familiar
shape from the slide, a direction of travel, one short line. Band boundaries,
order, comparison, density, interaction, aspect and theme inform the layout.
Check the page as a whole. Avoid a row of miniature dashboards. Don't put a
conclusion only in an illustration.

For live previews the spread enlarges the real heading and dominant visual.
`head()` marks its title automatically. Otherwise the runtime looks
for a heading and a large figure, chart, SVG, canvas or content block. For a
more deliberate composition, annotate existing elements in `build` with the
kit's `preview` helper (also `CracktroDeck.preview`):

```js
preview(title, "title", [.05, .04, .90, .28]);
preview(diagram, "visual", [.04, .35, .92, .61], [.25, 0, .5, 1]);
```

Both calls return the original node. The optional third argument places it in
the panel; the fourth zooms into a region of the visual (here the middle half).
Both use `[left, top, width, height]` fractions of their respective boxes.
Omit both for automatic fitting, or use `data-cr-preview="title"` and
`data-cr-preview="visual"` directly. Pick one title and one or more separate
visuals, never ancestors of each other. Use elements present before `enter`,
such as a diagram's SVG outline rather than a canvas painted only on entry.
If the original illustration uses an HTML or SVG image, mark that visual
or its container explicitly. The spread loads and exports that artwork
without fetching unrelated images from the cold panel.
The parts move and resize as the panel opens; supporting detail returns in
the live slide. Check the headline and focal subject at actual spread size.

If artwork lives outside the stage, listen on the slide for the synchronous
`cracktro:spatial-frame` event. Move it back before measurement when
`data-cr-frame` is present and restore it when the attribute is removed.
For asynchronous artwork, handle `cracktro:preview-capture` on the slide
and call `event.detail.waitUntil(readyPromise)` during dispatch. Spread
export waits for the drawing and capture before releasing the panel.
Do not enter the scene or advance builds to draw its preview. Lazy engine
prewarming follows actual slide visits, not spread browsing.

To override the generated hints, add a public [slide field](slides.md#format)
after Visualization and before Bibliography, Evidence or Rank:

```markdown
#### Preview

{"headline":"Where does work wait?","caption":"One reviewer, three queues","motif":"path"}
```

Use one or more keys. `headline` (64 characters) and `caption` (96) label
the panel button for assistive technology; the visible title remains the
slide's own heading. `motif` suggests a composition: `burst`, `split`, `path`,
`code`, `orbit`, `branch` or `wave`. For example, `split` favors side-by-side
visuals when there is room. Keep necessary details in the slide and its Reading
blocks, not just in the arrangement.

## Direct the camera

Optional `CracktroDeck.create` options, using an existing group and slide ID:

```js
presentation: {
  layouts: ["grid", "spatial"], defaultLayout: "grid", allowLayoutSwitch: true,
  bands: { review: { defaultLayout: "spatial" } }
},
spatial: {
  recipe: "graphic-novel", composition: "automatic", camera: "cinematic",
  bands: { review: { panelsPerSpread: 6 } },
  panels: {
    queue: {
      breakBefore: true,
      anchors: {
        diagram: { rect: [.1, .2, .8, .7] },
        bottleneck: { parent: "diagram", rect: [.5, 0, .5, 1] }
      },
      beats: { 0: "spread", 1: "bottleneck", 2: "panel" }
    }
  }
}
```

- Use **I** or **Spatial layout** to switch; `await deck.setLayout("spatial")`
  and `deck.layout()` are the controller equivalents. URL choice overrides
  the saved viewer choice, then band and deck defaults. Keep both layouts
  enabled. `allowLayoutSwitch: false` hides switching for fixed displays.
- A spatial deep link opens on the **whole spread** with the cursor on the
  linked panel. **Left/Right** and horizontal swipes zoom all the way out and
  move the cursor one visible slide in story order, crossing spreads as needed.
  At either end the cursor stays put. Browsing leaves the live slide, build
  and URL unchanged. **Shift+Left/Right** or the double chevrons turn a whole
  spread, selecting its first visible panel or the live slide on its own spread.
- **Space** or **Enter** opens the highlighted panel without consuming a build.
  Click a panel or tab to it and activate it to open it directly. Once inside,
  the live slide fills the stage at the deck's native aspect ratio, without
  a border or folio. Use **Space/Enter** to advance and **Backspace** to
  rewind. **Esc** zooms out without moving the cursor. Keyboard focus
  follows the cursor; **Tab** can also select another panel.
  **Shift+I** or **Whole spread** toggles zoom. Switching layouts alone keeps
  the current beat.
- For direct slide skips (**Cmd/Alt+Left/Right** inside a panel),
  `camera: "cinematic"` pulls back slightly between neighbors, pans, then
  eases into the next panel. Longer moves get more time, up to 2.4 seconds;
  changing rows doesn't zoom all the way out. Keep ordinary builds still unless a
  detail needs a new frame. `camera: "cut"`, **Q** off and reduced motion
  skip the glide.
- To make a scene smaller, set `panelsPerSpread` (1–12, both pages combined)
  on `spatial` or an individual band. Use `breakBefore: true` to begin a
  spread at a particular slide. These boundaries also apply to deep links,
  filtered views and spread exports. Band overrides also accept `camera`.
  For `composition: "authored"` supply non-overlapping `box: [x, y, scale]`
  in design-frame widths and heights, e.g. `[0, 0, 1]` and `[1.05, .25, .75]`.
  Unspecified boxes still use automatic geometry. A slide's own `spatial`
  properties override its `panels[id]` settings.
- `beats` maps existing [steps](mechanics-steps.md) (entry = 0) to the spread,
  the full-stage panel or an anchor. Explicit spread and anchor beats keep
  their camera framing; camera and spread PDF exports keep their print framing.
  Rectangles are `[left, top, width, height]` fractions
  of the parent. Pair each close-up with a conventional reveal, label or
  operable detail. Keep comparisons together on a grid slide or restate both
  sides in a build. A shared picture must make sense in each individual view.
- Presenter and audience normally choose layouts independently. Set
  `presentation.syncLayout: true` to send framing and page turns from the
  linked presenter window too. Room activities follow the story, not the camera.

## Validate both layouts

Serve the deck and run `node <skill-dir>/verify/spatial.mjs <deck-url>` to
inspect every spread. The **spatial pane quality** metric is the percentage
of panes with a visible title, a detected graphic and no dense selected visual.
It flags visuals with over 120 visible characters or more than four visible
text blocks as potential miniature slides. Use `--json` for per-pane findings;
exit 1 means at least one pane needs review, and exit 2 means the check could
not complete. Empty or unreachable panes are not a pass.

This is a heuristic: canvas pixels, screenshots embedded as images, visual
legibility and meaningfulness are not verified. The checker recognizes SVG
shapes, images, canvas, video, charts and `role="img"`, but may flag CSS-only
art as missing. A dense diagram can be valid. Inspect every spread at actual size.
For a flagged pane, mark the actual heading and a distinct, focused illustration
with `preview()` rather than the whole slide or a screenshot. If no suitable
graphic exists, add one to the slide. Re-run the check after changes.

Try the unmodified tutorial in grid at `#steps-before-slides`: advance one step, press
**I**, **Esc**, **Right**, **Left**, **Enter**, then **I**. The same step, hash,
inputs, narration and simulation must survive. Open `?layout=spatial#feature-sound-and-skins`:
the first spread should highlight that frame. Press **Space** to open it and
**Space** again for its first build. Press **Right** to see the full spread
with the next slide highlighted. Press **Left**, then **Enter** to resume the build.
Check both pages and the central gutter. Zoom out from a close-up and check
that the selected frame shows its original illustration. Reverse the zoom
mid-flight, select another panel, open its deep link in grid, and repeat with reduced
motion. Check keyboard focus, a narrow viewport, every authored anchor,
the reading equivalent and the [four export formats](pdf.md#export).
