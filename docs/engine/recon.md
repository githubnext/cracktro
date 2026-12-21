# Phase 0: the configured Cracktro intro

Inspected `da34572`. The implementation is a presentation **skill**, not a
single timed demo. The only `group: "intro"` in the configured tutorial is
`title`. Its four states are opening, Install, Generate and Present. The next
slide is the generated Features band header. There are 54 `.slide` elements
in this build, not 54 scenes in the intro. No sine scroller, starfield,
copper/raster bars or Rocket score were found in the starter or runtime.
The stars on the title are a repository **count**.

## Baseline

From the repository root run `node skills/cracktro/scaffold.mjs` with the
checked-in `.github/cracktro.md`. Open `demo/index.html` locally in a fresh
Chrome profile, dark color scheme, motion enabled, 960 by 540 CSS pixels,
DPR 1. Leave audio, captions, live refresh and kiosk off. Starting at
DOMContentLoaded, take the 12 samples in each row of the sequence below,
then issue the next key. Alt+Right deliberately bypasses the ordinary
cross-band keyboard nudge (`engine/runtime.js:8261-8283`).

| State | Input | Expected result |
| --- | --- | --- |
| title | load | loader fades; zero visible rows |
| install | Right | command and copy control |
| generate | Right | second row |
| present | Right | third row |
| features | Alt+Right | `#features` and its initial chapter |

[Manifest](../../artifacts/baseline/baseline.json): 60 PNGs taken with
Playwright and Chrome `Page.captureScreenshot`. File suffixes are requested
offsets, **not** measured presentation times. `tMs` is relative to navigation
request; `sceneMs` is relative to DOMContentLoaded or completion of the key
press. Both use the midpoint of the host capture interval (`captureMs`).
Use actual offsets for comparison. Initial resource loading before DOM ready
is not sampled. The first frame can already be partway through an effect.
CSS timelines, random glow phases, frame-count-dependent easing and user input
are independent; there is no single seek that restores them. These are
visual references, not deterministic pixel fixtures. They cover the intro
and its exit, not the entire tutorial, other skins or arbitrary user decks.

## Source and execution

Paths below are relative to `skills/cracktro/` unless noted. Browser sources
are classic JavaScript with JSDoc and `engine/runtime.d.ts`; Node tooling is
ES modules. `scaffold.mjs` assembles HTML and copies scripts, assets and
fonts, not a bundled application. The generated HTML loads `runtime.js`,
support modules, registered slide scripts, then `deck.js`, which calls
`CracktroDeck.create` (`starter/deck.js:431`). The separate `build/` tools
refresh deck artifacts. Use Node 26, adjacent `node --test` suites, `node
--check`, TypeScript `--checkJs` for the runtime and the repository DOM lint
(`sh .github/scripts/dom-lint/check.sh`). Browser tools are locked in the
skill package. No package format script; match existing JS style.

`engine/runtime.js:12734` schedules `frame(t)` at 12417, which reschedules
itself at 12418. It paints the background, advances captions, calls the
active slide's optional `tick(clockPin ?? t - clockOff)` in milliseconds,
caps CSS loops, updates step UI, presenter and settlement. Reading mode takes
a separate path. `title` has **no tick**. Navigation invokes its callbacks;
backward entry and `still()` show all three steps. `engine/scenes.js` is a
separate optional step/cue helper, not the tutorial title clock.
`engine/slide-worker.js` is an RPC worker, not the renderer.

## Effect inventory: opening through the first band boundary

R = `engine/runtime.js`, T = `starter/deck/title.js`, D = `starter/deck.js`.
CSS properties in the table are browser interpolations, not JS writes.
Unless specified, there is no canvas or per-frame layout read. The shared
stage is 1920 by 1080 scaled to the viewport.

| Effect and source | Elements | Changing output and time source | Reads / canvas |
| --- | --- | --- | --- |
| First paint, `scaffold.mjs:254-285` | `#cracktro-loader`, paragraphs, `.ld-bar i` | CSS `ld-run` translateX -100% to 250% every 1.2 s; ready state fades overlay opacity | none |
| Base and drifting lights, R:6402,12399-12473; D:171-181 | `canvas.bg` | rAF eases RGB and theme components per call; four random initial phases, accumulated clamped deltas, radial gradient fill, blend and alpha; skin can suppress glow | viewport width/height and DPR; quarter-size 2D backing store |
| Blueprint, R:7337,12473-12546 | `canvas.gridc` and detached tile canvas | rAF eases angle, recomputes scale, grid colors, spacing and alpha; redraw only on cache-key change; lines/grid/dots/crosses/none are theme choices | same viewport inputs; DPR capped at 2; 2D strokes, fills and repeated tile |
| Title mark, R:296-302,4155-4169; D:41-45; T:27-43,100-end | section, kicker, `h1` with `.line.l-grad > .ch`, slogan, link with SVG paths, snapshot/live spans | kicker CSS `rise` after 100 ms for 900 ms (opacity, translateY, scale, blur). Glyph `--i` and `--bx` set once, gradient clipped to text. `hue` definition alone does not animate the title. Live count updates on data, not frames | no text measurement |
| Three cumulative reveals, T:2-26,44-100 | `dl`, row divs, `dt`, `dd`, code, button, status and cue paragraphs | input toggles visibility via class and replaces cue text; each newly shown row uses CSS `rise` for 450 ms ease-out. Copy status is event-driven. Motion-off removes animation | selection/clipboard on demand, no frame reads |
| Step and deck progress, R:4186-4187,4215-4222,6715-6738 | progress bar, `.stp` pips and nav buttons | rAF checks step key; on change updates children, classes, disabled and ARIA state; background/shadow transition 250 ms, end opacity, progress transform 800 ms on navigation | no per-frame geometry for pip painting |
| Exit, R:4115-4154,8253-8283 | outgoing and incoming slide sections | active/leaving classes; CSS vertical push across groups, horizontal within group, transform over 800 ms; first load has zero horizontal distance | none |
| Features entry, R:4248-4295,6420-6520; D:237-241 | band kicker, heading spans, subtitle, map rows, chapter sections and list items | CSS `settle` (opacity, translateY, blur) 700 ms with 30 ms glyph stagger; `rise` on kicker, subtitle, map and current chapter items (45 ms row stagger). Chapter items override ordinary `rowin` | no frame measurement in these CSS effects |

## Content and migration inputs

- Repository `.github/cracktro.md` is Markdown with YAML front matter for
  deck path, sources, hosting, voice and demo choices. `scaffold.mjs` supplies
  title substitution (`%TITLE%` becomes `cracktro` here), loader text, CSS,
  script ordering and asset copying. Generated `demo/` is not the source.
- `starter/slides.md` is the ordered Markdown link list. `starter/slides/title.md`
  supplies heading, summary, keywords, captions, reading JSON and metadata;
  `starter/slides/features.md` describes the boundary. Other slides have
  individual Markdown and JS sources; band headers derive from `BANDS`.
- D:7-45,116-181,237-446 contains stage dimensions, shared CSS, kit, sound
  definitions, themes, band and chapter order, typography, skin overrides
  and configuration. Intro base `[9,14,12]`, palette `#0a3d1f`, `#0a2e1a`,
  `#06331a`, `#0b3a24`, grid `[140,242,166,0.03,0.075]`, 40-unit cells,
  15 degrees and green accents are **before** skin overrides. R contains
  built-in skins, theme defaults, icons, easing and keyframes. Saved settings,
  URL and media preferences matter.
- T is executable JS, not serialized content. It owns the command, repository
  link, dated snapshot, `repo-stars` binding, three labels and descriptions,
  four cues, notes, selection fallback, ARIA announcements and step logic.
  The title icon uses the runtime icon kit. D and T include CSS strings.
  A text-only migration would lose interaction and accessibility.
- `engine/fonts/` contains proportional Mona Sans VF and fixed-width
  Monaspace Neon VF. Browser layout handles wrapping and variable font
  metrics. The gradient offset is `-120px * character index`, not measured
  glyph width. No bitmap atlas or width-based scroller.
- Repository `starter-voice/index.js` and `starter-voice/title.webm` provide
  optional recorded narration; generated `captions.js` comes from Markdown.
  R:12199-12305 uses HTML Audio with speech fallback. R:3325-3826 uses native
  Web Audio `AudioContext.currentTime` for synthesis, not a tracker library.
  D:154-157 plays an arpeggio (60,64,67,72) and 2.4 s pad (48,55,64).
  No intro BPM or audio playhead drives navigation. The separate sequencer
  at R:3772-3805 uses `128 + 18*k` BPM and a 25 ms scheduling interval.

## Clock audit

Reproduce the file/line inventory from the skill directory (includes comments
and non-intro facilities, excludes tests, fixtures and vendored MSAGL):

```sh
rg -n 'Date\.now|performance\.now|setInterval|setTimeout|requestAnimationFrame|\.animate\(|@keyframes' \
  engine starter scaffold.mjs -g '*.{js,css,html,mjs}' -g '!*.fixture.*' -g '!*.test.mjs' -g '!msagl.js'
```

44 matching files. R alone has 133 matching lines. rAF: 5458, 6391-92,
7406, 8582, 11234, 12191, 12418, 12734. `performance.now` covers slide
clock, parking, navigation, evidence, recording, captions and reading;
`Date.now` covers wall time, expiry and timers. Intervals at 3805 and 9513
schedule music and timer paint. Timeouts include transition cleanup, audio,
navigation, recording and kiosk (`11959-11970`); kiosk is not the default
timeline. `.animate()` at 9446 is timer UI. R keyframes span 4122-5417;
D:70,93,98,104,410-411 adds slide/skin effects and scaffold:285 the loader.
T calls none of these APIs but references `rise`. Additional clocks include
CSS transitions, media completion, Web Audio and the animation loop cap
(R:7944). Grep hits in networking, simulations and other slide modules are
not intro effects.

## Open questions

1. **Blocking: what is the replacement boundary?** There is no independent
   intro renderer. Removing R's loop removes the shared `tick` dispatch,
   presenter and settlement work for the whole deck. Retaining that renderer
   for other slides conflicts with the no-legacy requirement. Is the target
   just the starter opening with the host lifecycle retained, or the public
   deck engine and all consuming slide modules?
2. **Blocking: what replaces the public callback contract?** `engine/runtime.d.ts`
   exposes actual elements, `tick`, navigation and a pausable clock. For
   example `starter/deck/feature-graph.js:61-62` reads host bounds and
   `feature-shaders.js:184` has its own tick. JSON and numeric CSS slots
   alone do not preserve those callbacks. No consuming decks or event traces
   are supplied for full migration. Which interactions stay host services,
   and how should manual dwell and live inputs be represented for seeking?
3. **Phase ordering:** both background canvases already exist. If the
   shared background is in scope, Phase 5 parity requires a canvas path
   before the Phase 7 helper or an approved DOM equivalent.
4. Hosting is GitHub Pages per repository configuration. No COOP/COEP
   configuration was found in `serve.mjs`; the file preview does not
   establish production isolation. Can deployment supply both headers?
   Assume transfer is necessary until verified. This alone is not blocking.
