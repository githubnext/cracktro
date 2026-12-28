---
keywords: CSS, styling, syntax highlighting, Monarch, Monaco, snippets, registerGrammar, themes, legibility, audio isolation
---

# Cracktro mechanics: code, CSS, themes and sound

Part of [Cracktro deck mechanics](mechanics.md).

## Agentic source highlighting

Give `CracktroDeck.snippet` a string or an array of verbatim lines and a
`language`. Use the same ID for [evidence](refresh/evidence.md), a reading
block (`{ type: "code", language, text }`), a Dracula `codeTour` or a
[kinetic code panel](kinetic.md). No editor widget or deck-side imports.

```js
const query = CracktroDeck.snippet([
  "Events",
  "| where Timestamp > ago(1d)",
  "| summarize count() by Region",
], { language: "kql", first: 12, mark: [14], label: "Events by region" });
```

- Use `javascript` (`js`, `mjs`, `cjs`), `typescript` (`ts`), `python` (`py`),
  `sql`, `kql` (`kusto`) or `lean` (`lean4`). IDs are case-insensitive.
- On first use a shared Web Worker fetches the requested
  [language definition](https://github.com/microsoft/monaco-editor/tree/main/src/languages/definitions)
  from `raw.githubusercontent.com` at the revision pinned in `engine/syntax-worker.js`.
  JavaScript shares TypeScript's tokenizer. KQL and Lean aren't in that directory;
  their grammars ship locally. Only the language ID goes into the URL, never the
  excerpt. The worker parses, compiles and tokenizes; the page renders text spans.
  Serve the deck over HTTP(S) and allow same-origin module workers.
- Cracktro implements a small, dependency-free subset of Monarch, not the editor.
  Use ordered regex rules, `include`, named regexes and word lists, `cases`,
  capture-group actions, `@brackets` and state transitions (`next`, `@push`,
  `@pop`, `@popall`). Other Monaco IDs (e.g. `rust`, `go`, `yaml`) work when
  `<id>/<id>.ts` exports a literal `language` object using supported rules.
  Computed TypeScript definitions and embedded languages aren't supported.
  On failure the source stays readable and the console explains why.
  Wait for `CracktroDeck.deck().whenSettled()` before captures.
- For an offline or custom language, register a reviewed
  [Monarch grammar](https://microsoft.github.io/monaco-editor/monarch.html) once
  in `deck.js` before creating slides, not in a repeatedly called `build`.
  Registration before first use takes precedence over fetching. Use data only:
  no callbacks, remote scripts, participant-supplied rules or URLs.

```js
CracktroDeck.registerGrammar("routing", {
  keywords: ["send", "via"],
  tokenizer: {
    root: [
      [/#.*/, "comment"],
      [/[a-z]+/, { cases: { "@keywords": "keyword", "@default": "identifier" } }],
      [/\d+/, "number"],
    ],
  },
});
const route = CracktroDeck.snippet("send 42 via queue", { language: "routing" });
```

Monarch state carries across lines, not across listings. An empty line runs
the rules once, so `^$` can open or close a state without emitting text.
The static reading HTML export waits for highlighting and includes the
light palette and styled runs. It needs no scripts or network to view.
Spans expose
`data-cr-token` (e.g. `keyword.routing`); use standard token families like
`keyword`, `string`, `number`, `type`, `operator` and `comment` for the
theme palette. Custom token names can be styled with scoped CSS.

**Manual ANSI.** `CracktroDeck.ansi` accepts the same options. Omit `language`
for plain text or write ANSI SGR escapes to choose the colours yourself.
Escapes take precedence over `language` for the whole listing:

```js
const R = "\x1b[0m", K = "\x1b[38;5;203m", S = "\x1b[32m", C = "\x1b[2;3m";
const code = CracktroDeck.ansi([
  `${C}# runs on every push${R}`,
  `${K}on${R}: ${S}push${R}`,
  `${K}permissions${R}: ${S}read-all${R}`,
].join("\n"), { first: 12, mark: [13], label: "workflow.yml, lines 12-14" });
```

- Returns `pre.cr-ansi` with one `.cr-ansi-l[data-line]` per line. `first` adds
  line numbers (`.cr-ansi-n`) from that value; `mark` lists absolute line
  numbers rendered as `<mark>`; `label` sets `aria-label`.
- Supported: `0` reset, `1` bold, `2` dim, `3` italic, `4`/`21` underline,
  `7` inverse, `9` strike-through, `22`-`29` resets, `30`-`37`/`90`-`97`
  foreground, `40`-`47`/`100`-`107` background, `39`/`49` default colours,
  `38;5;n`/`48;5;n` (256 colours) and `38;2;r;g;b`/`48;2;r;g;b` (truecolor).
  Style carries across lines until reset; other escapes are dropped.
- Base colours are `--cr-ansi-0` to `--cr-ansi-15` (GitHub dark);
  `--cr-ansi-fgd`/`--cr-ansi-bgd` are default text/panel colours. Rules have
  zero specificity, so deck CSS wins. The panel stays dark in light bands.
  The built-in `dracula` skin retunes them to the Dracula palette (`theme-skins.md`).
- `CracktroDeck.ansi.strip(text)` removes the codes (e.g. for copying).
- Evidence `lines` and reading-view `code` blocks render the same codes;
  `refresh/evidence.mjs` ignores them when comparing with pinned source.
- Build output with DOM nodes only; never interpolate code into HTML.
- `verify/diagnose.mjs scan` warns `unhighlighted-code` on a single-colour
  multi-line `pre`/`code` block (`diagnose.md`).

## Reserved runtime CSS classes

Some runtime chrome uses unprefixed classes. Do not reuse these for authored
elements or target them with broad overrides (common collisions, not an
exhaustive list or a styling API). Lint rule `css/reserved-runtime-class`
rejects deck or slide CSS whose selector subject is one of them:

| Runtime feature | Reserved classes |
| --- | --- |
| Slide badges | `.proto` (research prototype), `.xbadge` (experimental) |
| Band headers | every `bh-*` class (`.bh-row`, `.bh-q`, `.bh-map`, ...): don't use `bh-` as a slide prefix, even for an id like `bisection-headroom` |
| Stage and overlays | `.stage`, `.wash`, `.notes`, `.cc` (captions), `.skt` (status toast), `.lby` (lobby), `.evd` (evidence dialog) |
| Navigation and status | `.progress`, `.dots`, `.drow`, `.arrows`, `.stp` (step indicator), `.vnb` (examples button), `.tourp` |
| Dock controls | `.snd` (sound), `.fzb`, `.smb`, `.mrb` (more tools), `.mrm` (its menu), `.ksb`, `.ccb`, `.vcb`, `.pwb`, `.wzb`, `.tmb`, `.drb`, `.ink-pad`, `.cr-toolbar`, `.cr-dock-action` |
| Viewer mode and state | `.light`, `.compact-nav`, `.nav-idle`, `.kiosk`, `.embed`, `.presenter`, `.motion-off`, `.inking`, `.zooming`, `.touring` |

- Use `.slide`, `.active`, `.leaving`, `.bh`, `.ch`, `.kicker` and `.line` only
  in their documented roles. Leave the `fm-*` (flows), `cn-*` (concepts),
  `cw-*` (crew), `hs-*` (history) and `ac-*` (activity) families to their
  helpers. Prefixes such as `cr-*` are internal.
- Shared deck CSS and slide-module CSS apply document-wide; slide scoping cannot
  protect an element whose class runtime rules already target. Scope to your
  own elements (`.demo-status .demo-badge`, not `.proto` or `.slide .proto`).
- Avoid unscoped element rules (`text`, `svg`, `button`) and state rules
  (`.on`, `.off`, `.head`).
- Prefix slide-local classes and keyframes with the slide id, e.g.
  `s-<slide-id>-label`, `s-<slide-id>-pulse`; even `.ac` can collide with a
  deck-wide selector.

## Legible text surfaces

- Bordered, tinted or rounded text container → opaque `var(--surface)` or
  `color-mix(in srgb, var(--accent) 10%, var(--surface))`. Never tint
  `transparent`.
- Text boxes → `opacity: 1`. Dim background or individual children only;
  text opacity ≥ `0.65`. Check contrast.
- SVG labels crossing lines, bars or areas → halo:
  `paint-order: stroke; stroke: var(--surface); stroke-width: 4–6px;
  stroke-linejoin: round`. Mix SVG fills behind labels into `--surface`
  instead of lowering `fill-opacity`.
- `node <skill-dir>/verify/slide.mjs --diagnose` checks every step in light
  and dark themes for see-through text surfaces.

## CSS layout pitfalls

- `grid-template-rows: none` clears explicit tracks but does **not** disable
  Grid or stop implicit `auto` rows stretching. Use explicit tracks,
  `align-content: start`, or flex.
- Lengths need units (`grid-auto-rows: 120px`, not `120`), including CSS strings
  passed via `h(..., { style: ... })`. For a shrinkable body track use
  `minmax(0, 1fr)` and `min-height: 0`; check fixed rows plus gaps/padding fit
  1920×1080.
- `:not(.lbl)` excludes only the exact `lbl` class, not `.demo-lbl`,
  descendants or all SVG text; `text:not(.lbl)` can restyle labels. Use explicit
  prefixed label/body selectors and inspect computed style.
- SVG `text-anchor="start"` is a presentation attribute, so a matching CSS
  `text-anchor: middle` overrides it. Scope text rules, set the anchor on a
  specific label class (or inline), and inspect computed `text-anchor` before
  moving coordinates.
- Typography comes from `var(--sans)`, `var(--display)`, `var(--mono)` and
  `"wdth" var(--wdth)`; canvas text uses `CracktroDeck.font(role)`.

## Themes, sound and audio isolation

`THEME[group]` controls a band's canvas and header:
`{ base, pal, grid, ang, cell, accent, light?, blend?, red? }`.

- `ang` is in **radians** (the starter converts degrees).
- Legacy `music` and `prog` select and transpose entrance jingles, not the continuous score.
- `light` changes text/chrome treatment; `blend: "multiply"` tints a light
  canvas with the glows; `red` enables security-wash staging.
- Check contrast against the brightest glow overlap, not just `base`.
- `create({ scheme: "light" })` starts every band from the light default.
  `scheme: "auto"` (default) follows `prefers-color-scheme`; in light mode
  (also forced by a skin with `scheme: "light"`) dark-authored bands get a
  derived light theme with deck CSS, inline and SVG colours mirrored
  (`theme.md` Light decks and colour schemes).
- Skins overlay in order: band theme, `skin.band`, `skin.dark` or
  `skin.light`, then `skin.bands[group]`; `fixed` theme keys resist overrides.
  T/Shift+T cycles skins; link `skin=...` and `aw-skin` storage select one.
  Skin typography/tokens/sound are overlays too (`theme.md`).
- Saved viewer preferences (`aw-*`, `cracktro-*` and RepoTown's
  `repotown-city-sound` in localStorage) are keyed by the deck's directory, e.g.
  `aw-skin@/repo/` or `aw-skin@/repo/talks/a/` (GitHub Pages shares one origin
  per owner, and one site may host several decks); a site-root deck keeps bare
  names. On localhost, `serve.mjs` supplies a hash of the resolved deck
  directory, so a different project on the same port starts fresh. Other
  local static servers use a hash of the page path and title. Slide links,
  query parameters and `/index.html` don't change that identity.

`create()` includes [game music](soundtrack.md) and action feedback.
Customize `sound` with `CracktroDeck.synth({ muted: false, soundtrack, sounds })`.
Put the tune in `soundtrack.layers`, changes in `bands` and `slides`,
and one-shots in `sounds`. A slide cut leaves the music and UI buses intact.
Event lists use runtime voices (`tone`, `bell`, `pad`, `osc`, `click`, etc.);
kit functions schedule through `K.cue`, `K.play` and `K.schedule` (`SynthDef`/
`SynthKit` in the declaration file). `K` is the kit passed to
`synth(K => ({ ... }))`, not the returned sound:

| API | Contract |
|---|---|
| `sfx.<name>(...args)` | A named `sounds` entry: event list or callback `(t, ...args)`. Uses the 15-second cue window unless `{ always: true }`; optional `gap` throttles repeats in seconds. |
| `K.play(fn)` | Unless muted, initializes/resumes audio and calls `fn(t)` at audio-context time + 0.01 seconds; no cue-window limit. |
| `K.cue(fn)` | Like `play`, but drops calls more than 15 seconds after the last slide change or step. |
| `K.schedule(events, t)` | Schedules events at absolute audio time `t` plus each event's `at`; it does not initialize audio or check mute. Call inside `play`/`cue`, not with a slide-clock timestamp. |

- Audio times, durations and offsets are **seconds**, unlike slide `tick(t)`.
- `master` is persistent (compressor/delay); `out` is a per-slide bus that every
  slide change `cut()`s (fade and replace) so themes cannot leak. Put slide
  sounds on `out`; only intentionally persistent audio (e.g. techno) uses
  `master`. Timer ticks/rings use the echo-free `dry` bus via `play`, not a
  slide-scoped cue.
- Audio unlocks on a user gesture and respects persisted mute. M toggles sound.
  The legacy `techno` sequencer takes over while active; the score rejoins
  its grid when it stops. Prefer synced parts for new decks. Keep custom
  `Sound` implementations aligned with the declared interface.
