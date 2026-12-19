# Graph viewer, skins and tests

Part of [graph.md](graph.md). Shared rules live there.

## API

`CracktroGraph.view(el, layout, opts)` returns
`{ el, renderer, layout, fit(), zoom(f), select(id), focus(ids, { neighbors, zoom, padding, animate, fit }), caption(text), play(stop, opts), camera(), visible(), describe(), resize(), relocate(move), fullscreen(on?), isFullscreen(), textures(), destroy() }`.
`focus` takes node ids and `{ group }` entries.

- `onSelect(node | null)` reports selections. `onOpen(node)` fires when an `evidence` node is clicked or opened with Enter (the hook outside a `CracktroDeck.create()` deck, which has no evidence panel).
- Host is `role="application"`; selections are announced in an `aria-live` region; `describe()` gives a text summary for the reading view.
- Captions (story, tour, `caption(text)`) are accessibility-only: announced and returned by `describe()`, never drawn.

## Renderer

- Default `renderer: "webgl"` from the first step at any size; falls back to SVG when WebGL or enough vertex attributes are unavailable.
- `renderer: "svg"` stays SVG. `"auto"` selects by `threshold` (default 1,500 nodes + edges).
- WebGL draws SDF node shapes, line edges and arrowheads in a few draw calls, plus a culled 2D label overlay: `maxLabels` (400), `minLabelPx` (9), `labels: "auto" | "always" | "never"`.
- `readable` (default 28 CSS px = deck body size, or a function returning screen px): the zoom `focus()` and tour stops stop at. `slide({ readable })` measures through the deck's scale.

## Toolbar and interaction

- Toolbar: zoom −/+, Fit, full screen ⛶, node search (Enter cycles label/id matches, Escape clears), node-count and renderer label. Styled only with `--ui-line`, `--ui-bg`, `--ui-fg`, `--ui-hi`, `--ui-accent`. Fitted views start below it.
  - `controls: false` hides it. Slides hide it by default (the dock zooms, searches and goes full screen); `slide({ controls: true })` restores it.
- Pointer: drag pans; wheel zooms around the pointer (scroll up = in), including macOS two-finger scroll while hovering with no click or modifier, in SVG and WebGL. Manual zoom interrupts camera animations. Scroll never reaches the deck; scrolling over toolbar/search is untouched. Double-click fits. Click selects a node and its neighbors.
- A click never captures the pointer; capture starts only when a press moves into a pan, and the pan ends on button-up even outside the page.
- With nothing selected, focused or hovered, everything draws dimmed/unselected.
- Keys on the focused viewer: `+` / `-` zoom, `0` fit, arrows pan, `[` / `]` cycle the selected node's neighbors (or all nodes), `f` full screen, `/` (full screen) search, Escape clears. Because arrows pan, stepped slides set `stepNav` (dock shows step buttons).

## Full screen

- `fullscreen: false` removes the button and `f` key.
- Same framing and step; exits on Escape, `f`, ⛶ or `fullscreen(false)`; leaving the slide or `destroy()` exits first.
- Slides are transform-scaled (traps `position: fixed`), so the viewer moves into a `.cg-fs` overlay (`role="dialog"`, `aria-modal`) on `<body>` copying the slide's colors, fonts and an opaque background. It requests native full screen and falls back to filling the window.
- Keys stay inside the overlay (the deck cannot change slides underneath). The toolbar (if shown) moves top-left and drops its search box.
- Full screen and the `screen` layer use the deck's light/dark theme: every resize re-reads WebGL colors (nodes, edges, palette, label halo); `body.light` gives light toolbar/search chrome. Theme changes while open apply on the next resize.

### Full-screen node search

- `search: false` removes it. Compact combobox top-right, full screen only, both renderers; `/` focuses.
- Matches labels (ids at 0.8 score) with the deck's `CracktroDeck.fuzzy`: every space-separated term must appear as in-order letters within a window ≤ 1.5× its length; tighter windows, word starts and earlier hits rank higher; ties → shorter label.
- Debounced 80 ms (`SEARCH_DEBOUNCE`), ranked in a dedicated worker `cracktro-graph-search` (`graph.js` with its own matcher copy); without Workers, on the page.
- Lists the best 8 (`SEARCH_LIST`) with matched letters bold, plus a match count. Listed nodes light up and are framed live; the active option (Up/Down or pointer) is also marked selected. No match / empty box drops the highlight.
- Enter or click selects and zooms. Escape clears text → second Escape returns focus to the viewer → third leaves full screen. Typed keys never reach viewer or deck.

## Bleed, insets and window layer

- `slide({ bleed: true })`: viewer fills the slide, title floats over it.
- `inset` (`view` option, or `slide({ inset })` for embeds with their own title): `{ top, bottom }` screen px, or a function of the viewer's client rect. Bands stay drawable; the toolbar moves inside them; fits and stops frame the space between. Full screen ignores insets.
- `slide({ screen: true })`: while active, the viewer moves to a fixed window-sized `.cg-screen` layer (`data-graph` = slide id, for scrim styling) just under the stage, above the backdrop. Slide content and chrome stay on top; stage and slide pass pointer events through. Leaving puts it back (overviews, print, thumbnails keep the in-slide copy). Outside a deck stage it does nothing.
- `screen: n`: move to the layer only from story step / tour stop `n` (tour start state = `-1`); stepping back before `n` returns it.
- `--cg-bg` fills the whole layer. Moves keep the camera continuous (same zoom, graph stays put on screen; `relocate(move)` does this for any viewer you move).
- First build in the layer: `screen: true` opens fitted to the window; `screen: n` opens on its home view (`view(el, layout, { home })`, a function returning the in-slide box's client rect) so the first frame matches the thumbnail; a later no-focus step glides to fill the window.
- Resize re-fits only while the camera rests on the home view or a fit; after pan, zoom or a stop it keeps the same part in view.

## Images and icons

- SVG: one `<pattern>` per URL. WebGL: every distinct image, icon and styled sprite in one mipmapped atlas — 128 px cells (32 px when many), texture ≤ 2,048 px. Over capacity → plain fill + warning.
- Media nodes use styled sprites. Icon chips keep their leading icon at readable scales and become compact centered sprites below 24 CSS px height. Sprites stay ≥ 24 CSS px across (incl. high-DPI); plain nodes keep their size.
- The atlas repaints styled cells only when resolved theme/palette colors change or an image loads, never on camera change.
- Avatars show the supplied `icon` (or `person`) until load and on failure. Unknown icons warn and keep the fill.
- Engine marks (`icon: "claude"`, `"copilot"`, …, `shape: "circle"`) use `CracktroDeck.aw.brand()` / `aw.fg()` colors; use the engine name as the icon, not an operation glyph. People: `image: CracktroDeck.aw.avatars[name]` with optional fallback `icon`.
- Images load ≤ 8 at a time with `crossOrigin="anonymous"`: deck origin, `data:` URL, or a CORS host (GitHub avatars are).
- `textures()` → `{ entries, cell, size, loaded, failed, dropped }`, or `null` for SVG. Selection, focus and dimming apply to pictures and icons as to fills.

## Skins

`skin`: a preset — `deck` (default, follows slide colors), `blueprint`, `neon`, `paper`, `mono` — or an object extending one:

```js
skin: { base: "paper", accent: "#c2410c", palette: ["#1d4ed8", "#b91c1c", "#15803d"] }
```

- Keys `bg`, `fg`, `node`, `stroke`, `edge`, `edgeOpacity`, `accent`, `font`, `palette` become CSS custom properties on `.cg` (`--cg-bg`, `--cg-fg`, `--cg-node`, `--cg-stroke`, `--cg-edge`, `--cg-edge-opacity`, `--cg-accent`, `--cg-font`, `--cg-p0`…); both renderers read them, so deck CSS can restyle without JS.
- Default palette: Okabe-Ito (color-vision-deficiency safe).
- No card border or rounded frame: `.cg` is a borderless `--cg-bg` fill (only outline: the 2px focus ring). For a framed card, style the slide's container, e.g. `.my-graph { border: 1px solid #3d444d; border-radius: 16px; overflow: hidden; }`.

## Tests

```sh
node --test skills/cracktro/graph/
```

Browser tests use headless Chrome with SwiftShader WebGL and skip without Chrome.

| Test | Checks |
|---|---|
| `viewer.browser.test.mjs` | page never loads `msagl.js`; SVG and WebGL views; search; full-screen search (worker, options, highlight, key isolation); focus; 3,000-node MDS; cancellation; stale fallback; story steps; worker-compiled tours played along their route |
| `screen.browser.test.mjs` | `screen: n` from step `n`; camera continuity in/out; `screen: true` fitted to window; home-view framing; re-fit on resize |
| `lazy.browser.test.mjs` | [Loading](graph-slide.md#loading) contract on the starter deck |
| `graph.test.mjs`, `diagram.test.mjs` | Node: normalize, layout, keys, packing, pins, licenses, starter demo agreement |
