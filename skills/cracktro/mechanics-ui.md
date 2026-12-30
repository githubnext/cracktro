---
keywords: viewer UI, toolbar, more tools menu, accessibility settings, reading view, tours, overlays
---

# Cracktro mechanics: viewer UI, tours and overlays

Part of [Cracktro deck mechanics](mechanics.md).

## Deck toolbar buttons

`CracktroDeck.registerToolbarButton` adds a button to the dock or the **More
tools** menu; call it from a deck script before or after `create()` or `load()`:

```js
const unregister = CracktroDeck.registerToolbarButton({
  id: "workflow-editor",          // unique
  label: "Edit workflow",         // nonempty: tooltip and accessible name
  icon: ["M3 16 16 3 21 8 8 21H3Z"], // aw.icons name, or filled SVG paths on a 24-unit grid
  visibility: "show",             // "show" (default), "kiosk" or "both"
  placement: "dock",              // "dock" (default) or "menu"
  onClick: ({ deck, button, mode }) => editorDialog.showModal(),
});
```

- `onClick` runs in the user gesture; `mode` is `"show"` or `"kiosk"`.
- The **More tools** dock button (⋯, rightmost in the dock) opens a menu of secondary controls:
  Speaker notes (N), Language, Break timer (Ctrl+3), Browse bibliography,
  Share a link (S) and Kiosk mode (K), then deck tools registered with `placement: "menu"`. Use it
  for tools the presenter rarely needs. Menu tools show their label; choosing
  one closes the menu and returns focus to ⋯. Arrows, Home and End move through
  the menu; Escape or a press outside closes it. Kiosk mode hides the menu and
  moves `"both"` or `"kiosk"` menu tools to the kiosk dock beside the stop and
  timer buttons.
- Buttons follow the dock's idle fade and Tab order and stay out of the kiosk
  lobby, reading view, embeds, presenter window, recordings and print.
- Open editors in a native modal `<dialog>`: it keeps keys and swipes out of
  slide navigation and holds kiosk rotation until closed. Build stateful dialog
  and inspector UIs with [`CracktroDeck.reactive` / `services.reactive`](reactive.md)
  rather than imperative DOM mutation. The deck owns the editor and its data.
  `unregister()` removes the button.

## Accessibility settings and reading view

- The first Tab reveals **Accessibility settings**; Enter opens the dialog and
  focuses **Low vision reading view**. Later Tabs go through the slide, then the
  dock in visual order (rows top to bottom, left to right; re-sorted when width,
  kiosk mode or visible tools change).
- Slide dots are pointer-only, outside the Tab order; the map, search and typed
  numbers reach the same slides.
- Escape that no dialog, mode or focused widget uses (a graph clears its
  selection first) releases focus so deck keys work; the next Tab resumes from
  there.
- The slide map (G or the dock grid button) has an **Accessibility** entry. A
  slide picked in the map or in search adds a browser-history entry, so Back
  returns to the slide you left. The
  grid icon sits left of Search and stays visible when the dark dock
  dims. The Examples button hugs the last visible control in its row, moving
  left on desktop only when Clear drawings is visible.
- **Disable animations** and Q update the same saved preference as
  `controller.motion(false)`; a `motion=0` link applies without saving.
- Reading view: `controller.setView("reading")` or `?view=reading#slide-id`;
  `setView()` reads the mode; `"stage"` or **Back to stage** returns. It
  reflows with light/dark palettes, a **Text size** control (Default, 150%, 200%
  or 300% of the base size, remembered per deck and compounding with browser
  zoom), authored captions and labeled navigation,
  keeps the current slide and tour, and pauses stage animation, audio and kiosk
  rotation without changing the motion preference. Presenter windows and embeds
  stay in stage mode. Author reading content per `slides.md`.

## Tours, presentation and overlays

`tours` maps names to `{ title, summary, bands?, slides?, engine? }`.

- List a column head when including its examples. Unknown ids/groups and orphan
  examples warn. `#id&tour=name` opens a tour; custom views use the share/map
  builder.
- A stop should show content, not a band title. A group in `bands` also pulls in
  its header slide. In a short tour (10 stops or fewer) list content slide ids
  in `slides` only, with no `bands` and no header ids; keep `bands` for long
  tours covering whole bands. Build checks warn on a listed header id, or on
  `bands` that bring headers into a tour of 10 stops or fewer.
- Jumping out of a tour parks its current slide; B resumes it, X forgets it.
- The slide map opens with **Tours** collapsed. Expand it to choose a tour or
  custom view, or press T to expand it and focus the current view. D opens
  **Design a view** directly.
- `engine` (`codex`, `claude`, `copilot`, `pi` or `agy`) fixes the agent type
  while the deck is open on the tour: `aw.pickEngine()` returns it in workflow
  and random modes and `aw.tourEngine()` reports it. Explicit engines (e.g.
  `engine: "copilot"`) stay. Starting or forgetting a tour with a different
  engine reloads the deck on the new link; a jump out keeps the loaded engine
  until X. PDF/video export of another tour uses the loaded engine. An unknown
  engine warns and fixes nothing.

Presentation and overlays:

- S or **More tools** › Share a link opens sharing (links, embed, PDF, video). Kiosk launch links open a
  gesture-gated lobby before starting audio/fullscreen. K rotates main-line
  slides; captions and voice are optional integrations.
- P opens a linked presenter window that syncs navigation, steps, ink and
  evidence panels. Embedded slides (`embed=1`) hide chrome and autoplay locally
  without changing saved mute.
- N opens speaker notes (a slide without notes shows "No speaker notes for this slide.", as the
  presenter window does); Ctrl+1/2/3 give zoom, drawing and timer. Notes, the
  break timer and kiosk mode are also in the **More tools** menu; kiosk mode's
  dock keeps its own timer and stop buttons. Set the break length with the
  arrow keys in the timer itself. In a
  `scheme: "auto"` deck the slide map bar has a switch labelled with the mode it
  turns on (Light mode or Dark mode).
- Leaving zoom erases the arrows and boxes drawn while zoomed, as in ZoomIt.
- Evidence opens from the flow node representing its source (`evidence` on
  `aw.agent`, `aw.person`, `aw.developer`/`maintainer`/`contributor` or
  `aw.box`) or a `CracktroDeck.evidence` button. A slide-level `evidence` config
  is deprecated (it still renders a labeled **Evidence** button in the
  top-right corner; `create` warns). The phone dialog is
  `CracktroDeck.phone`. Both hold deck interaction while open.
- New controls need a title/shortcut, accessible name and keyboard behavior;
  runtime key changes also update the keyboard-map documentation.

Evidence accepts only these `kind` values and link targets:

| Kind | `href` |
|---|---|
| `yaml`, `markdown` | GitHub `/blob/<full-40-hex-SHA>/<path>?plain=1#L<first>-L<last>` matching the complete excerpt (single-line `#L<n>` allowed). |
| `issue`, `pull` | GitHub `/issues/<n>` or `/pull/<n>`, respectively. |
| `comment` | GitHub `/issues/<n>#issuecomment-<id>` or `/pull/<n>#issuecomment-<id>`. |
| `review` | GitHub `/pull/<n>#discussion_r<id>` (a review comment, not a whole review). |
| `discussion` | GitHub `/discussions/<n>`, optionally `#discussioncomment-<id>`. |
| `diff`, `run` | An HTTPS source URL; the runtime does not enforce a particular path. Link the actual diff or recorded run. |

All require `title`, nonempty string-array `lines`, 1-based `first`, and `mark`
entries within the excerpt. Only `issue`, `pull`, `comment`, `review` and
`discussion` accept `outcome` and a nested pinned `source`. Use `pull`, not
`pr`, and `markdown`, not `md` (`Evidence` in `runtime.d.ts`).

### Slide locks

Set `lock` on `build()` result or in `config.slides`. Stable `id` required
(modules inherit). Require all configured conditions:

- `lock: { notBefore: "2027-12-01" }`: opens at midnight UTC that day (e.g. an
  Advent calendar).
- `lock: { afterSlides: ["intro", "example"] }`: opens after those slides were
  shown unlocked, in any order; no tour needed.
- `lock: { tour: "intro" }`: opens after every stop of that tour is visited;
  jumping to the last stop does not count.

- Locked → retain slot; show padlock, requirements, **Start tour** if applicable.
- Progress: per deck page and browser. Unfinished tour survives detours, not
  reloads. Unlock → reload current slide. Date boundary → reload manually.
- Reading mode, search, captions, voice, captures/exports → placeholder while locked.
- Presentation gate only, **not access control**. Browser receives builders
  and assets. Never include confidential or embargoed content.

## Desktop layout in narrow preview panes

Use `create({ forceDesktop: true })` for a design-sized virtual CSS viewport
or link with `?viewport=1920x1080` (`&viewport=...` after an existing query).
Keep each axis within 320–16384 px. Slide `width`/`height` and stage scaling
stay unchanged.

The virtual viewport remaps px-based CSSOM width/height media features (including min/max and
forward ranges) and orientation, including later-inserted head styles, and sets
mobile viewport metadata. Other media queries, cross-origin stylesheets and
JavaScript `matchMedia` are not emulated.
