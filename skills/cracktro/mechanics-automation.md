---
keywords: automation, WebMCP, settled state, screenshot, capture
---

# Cracktro mechanics: automation and capture

Part of [Cracktro deck mechanics](mechanics.md).

## Drive a deck with WebMCP

Open a normal deck page over HTTPS or localhost in a browser supporting the
[WebMCP API](https://developer.chrome.com/docs/ai/webmcp/). No MCP server,
package or deck setup needed. Registration requires only
`document.modelContext.registerTool`; the deck passes its promise to
`waitForToolsUntil` when available.
In Chrome, enable
`chrome://flags/#enable-webmcp-testing` and inspect tools in
[DevTools → Application → WebMCP](https://developer.chrome.com/docs/devtools/application/webmcp/);
Chrome DevTools MCP needs `--categoryExperimentalWebmcp`. Embeds, presenter
windows and browsers without the API register nothing.

| Tool | Behavior |
| --- | --- |
| `cracktro_list_slides` | List slide IDs, headings, current-view membership, and named tours with their slide IDs. |
| `cracktro_get_state` | Read the current slide and steps, whether the deck has settled, and the active display mode, tour, captions, and kiosk state. |
| `cracktro_snap_slide` | Return the current stage slide as an `image/png` content block (base64, up to 1280 px on the longest side). Keeps the current reveal step and leaves out browser chrome, dialogs, and speaker notes. |
| `cracktro_navigate` | Use `next`, `previous`, `step_forward`, `step_backward`, or `jump` with a `slideId`. Steps behave like stage arrow keys; skipping steps uses normal stage or reading-view navigation. Jumping outside a tour leaves it. |
| `cracktro_set_tour` | Start a tour by `name` or pass `null` to clear the filter. |
| `cracktro_set_mode` | Switch `mode` to `stage` or `reading` without saving a preference. |
| `cracktro_set_captions` | Set `enabled` to turn stage captions on or off. Turning them on starts auto-advancing kiosk mode; turning them off does not stop it. Reading view already includes any authored captions. |

- Mutation tools return the settled state. Wait while a dialog, export or
  staged transition is active.
- No editing, PDF/video export or speaker notes.
- Snapshots use the PDF renderer, need stage mode, download nothing and do not
  advance the deck. JSON-only clients can base64-decode the image block's
  `data`. If the slide changes during capture, retry.
- Game diagnostics belong to the [Repotown release](repotown.md):
  `repotown_city_state` and `repotown_city_query` with `?diagnose` (no
  `cracktro_city_*` tools).

## Settled state and screenshot automation

Use the controller instead of fixed sleeps:

```js
const deck = CracktroDeck.deck();
deck.go(deck.list().find(slide => slide.id === "review-loop").index, { restart: true });
await deck.whenSettled({ timeout: 10000 });
const state = deck.state();
// { index, id, steps: [done, total] | null, revision, settled }
const consumed = deck.step(1); // true only for an actual in-slide step
await deck.whenSettled();
```

- `whenSettled()` defaults to 10 s and rejects on timeout. It waits for loader
  removal, fonts, current-slide images, finite stage/wash/progress animations
  and any finite positive `slide.remaining()` reaching zero, then two quiet
  frames. `window` also receives `cracktro:settled` with the same state in
  `CustomEvent.detail`.
- Infinite animations and JavaScript slide clocks are **not frozen**; use Q,
  reduced motion or still-state logic for a still image.
- For a [graph slide](animation-graph.md#check-before-shipping), compare
  `deck.inspectGraph()` with the visible result. Settlement alone does not
  prove that the expected inputs reached the drawing.
- Embedded preview panels can throttle frames enough to time out; use the CLI
  below instead.

```bash
node <skill-dir>/verify/shoot.mjs \
  "http://127.0.0.1:4329/<deck-relative-to-serve>/" \
  title,review-loop --out screenshots --timeout 10000 --max-steps 1000
```

- Omit ids → all slides. Capture initial frame + each step consumed by
  `onNext`. 1280×720, reduced motion, forward restart per slide.
- Kiosk/embed/presenter flags stripped; skin/viewport retained; tours off.
  `--max-steps` = safety bound, not press count.
- Default PNG includes chrome. Chrome-free PR images → capture `.stage`.
  Never commit captures.
- Creation/edit → run `--mosaic screenshots/deck-mosaic.png` and inspect
  image. Improvements → `--refine` with only this round's repair IDs; skip if none.
  Initial/final overview → all impacted authored slides; new deck → omit ids
  ([scope](setup-verify.md#required-impacted-slide-mosaic)). One labeled mosaic
  of final settled builds in selection order (no ids → deck order).
  Built-in Bibliography and Ontology slides are omitted from the mosaic,
  not from stage-only per-step captures.
- It uses an existing `playwright`, `@playwright/test` or `playwright-core`
  (project, skill location or global npm root, including `@playwright/cli`) and
  installs nothing. Set `CHROME_PATH` for an existing browser (`playwright-core`
  needs one); `CRACKTRO_SHOOT_CHROME_ARGS` adds launch flags. `--help` needs no
  browser packages. See [setup.md](setup-verify.md#optional-screenshot-verification);
  for final-build captures or a README gallery see
  [readme-gallery.md](readme-gallery.md).
- Report missing package/browser prerequisites separately from passing Node
  tests.
