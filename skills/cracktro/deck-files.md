---
keywords: deck files, ownership, slide object, deck.js, file structure, JSON data, legacy migration
---

# Deck files, ownership and the slide object

Resolve `<deck>`, `<slides>` and `<skill-dir>` from `SKILL.md` §Deck layout.

## Files and ownership

| Path | Owns | Rules |
|---|---|---|
| `<deck>/index.html` | ES module scripts, HTML/CSS `#cracktro-loader`, canonical/Open Graph/Twitter meta, `cracktro-people` meta (scaffold mirrors layout `people`), `AGENT GUIDE` markers | Hand-written; build metadata changes only the served or emitted copy. Deck-relative asset URLs. Never a second slide list. |
| `<deck>/captions.json` | Generated captions and low-vision reading metadata from `<slides>` | Scaffold seeds it only when missing; `--reading` refreshes it. One slide per line within each map limits merge conflicts. |
| `<deck>/images.json`, `<deck>/voice/index.json` | Image provenance and recorded voice metadata | Data sources; preview and staging derive the JavaScript globals required by existing deck scripts. |
| `<deck>/runtime.js`, `runtime.d.ts`, `reactive.js`, `reactive.d.ts` | Copies of `<skill-dir>/engine/` | Fix runtime defects in the engine, then refresh with the scaffold; never hide a fix in one talk. |
| `<deck>/deck/<id>.js` | One slide, `CracktroDeck.slide({ id, scope: true, css, build })` | One slide per file (lint `deck/one-file-per-slide`); loaded by `<script type="module" src="./deck/<id>.js">` before `deck.js`, in `<slides>` order ([mechanics-slides.md](mechanics-slides.md)). `--sync-scripts` rewrites the tags; `split-deck.mjs` (or `build/cli.mjs --split`) splits a legacy monolith. |
| `<deck>/deck.js` | Shared CSS, the `kit` helpers, band themes, tours, skins, sound | Never inline slide definitions. |
| `<slides>` | Canonical ordered slide metadata, band headers, optional public Learning and Bibliography metadata, agent-only Frozen, Visualization, Evidence and Rank | Format in [slides.md](slides.md). Reorder with `edit/cli.mjs --list` / `--moves <file\|->` (`--dry-run` previews; [slide editing](slides.md#editing)). Learning journeys use competency relationships; never equate a visit with completion. |
| `references/` beside `<slides>` | Public CSL-JSON records keyed by stable id | [Bibliography](bibliography.md). Cite from slide metadata, not by copying formatted references into slide modules. |
| `<deck>/fonts/`, `pdf.js` | Shipped engine assets and licences | |
| `<deck>/assets/avatars/`, `assets/github-skin/` | Mascot avatars and GitHub skin template artwork | Copied only when the deck uses them: avatars for people (`aw.developer`/`maintainer`/`contributor`/`person`/`who`/`crew`, `who:`, `mascot`, `avatar`) or `room.js`; skin art for `skins.github.slideTemplates`. Add `--with avatars` or `--with github-skin` when only data files mention them. |
| Optional engines | `uas*.js` + `assets/uas/` ([uas-explorer.md](uas-explorer.md)), `graph.js` + vendored `msagl.js` ([graph.md](graph.md)), `kinetic.js` ([kinetic.md](kinetic.md)), `treemap.js` ([treemap.md](treemap.md)), `repotown.js` ([repotown.md](repotown.md)), `room.js` and `quiz.js` ([room.md](room.md)), `sim.js` ([simulator.md](simulator.md)), `plot.js` and `viz*.js` ([visualization engines](visualization-engines.md)) | Each loads only on a slide or deck that opts in. `room.js` stays idle unless `serve.mjs --room` opened the deck; quizzes run standalone without a room. |
| `<skill-dir>/build/` | Layout/parser helpers, metadata API/CLI, Vite plugin, Astro adapter | [setup-build.md](setup-build.md). |
| `<skill-dir>/tts/`, `perf/`, `refresh/`, `story/`, `starter/` | Voice tooling, performance guard, data/evidence helpers, story validation, starter sources | Implementation files, not a second host deck. |

Host-owned diagrams, social cards, voice clips or extensions follow the host's content
policy, not gh-aw's asset whitelist.

## Migrate generated data scripts

Preview the mechanical conversion, then add `--write`:

```sh
node <skill-dir>/migrate-data.mjs --dir <deck>
node <skill-dir>/migrate-data.mjs --dir <deck> --write
node <skill-dir>/migrate-data.mjs --voice <external-voice-dir> --write
```

The converter parses complete JSON assignments without executing them, checks existing
JSON and image provenance, and refuses conflicts. It replaces `captions.js`, legacy
`reading.js`, `images.js` and `voice/index.js` with data files, preserving the existing
`images.json`. Keep the script tags: `serve.mjs` and the build adapters generate those
scripts from data for preview and deployment. Legacy scripts still work but trigger
`data/legacy-javascript` lint warnings. For a bare static server, stage with
`scaffold.mjs --stage` first; do not commit generated JavaScript.

## Slide object

The authoritative API is `<skill-dir>/engine/runtime.d.ts`.

```js
slides.push({
  id: "review-loop",
  group: "process",
  key: "review",          // optional column head
  // under: "review",    // alternatively, a same-group example of that head
  notes: "What: ...\nWhy: ...\nWhen: ...",
  el: h("section", { class: "slide demo-review" }, /* content */),
  enter(dir) {},          // 1 forward, -1 back; reset local state here
  graph: 600,             // optional: --progress rises over 600 ms
  tick(t, frame) {},      // applied graph sample, paused while parked
  onNext() {},            // true only when an in-slide step was consumed
  onPrev() {},
  steps() { return [done, total]; }, // required when onNext is supplied
  stepNav: true,          // optional: dock step buttons, for content that keeps ←/→ when focused
  still() {},             // optional finished frame for export
});
```

- [Animation graph](animation-graph.md): declare `graph` here or beside the
  registration `id`, not both. Draw from `frame.t` (seconds) and `frame.values`.
  Without a graph, use `CracktroDeck.now()` or `tick(t)` (ms), never wall time.
- Runtime helpers: `h`, `letters`, `font`, `aw`, `synth`, `reactive`, `create`.
  See [CSS namespaces](mechanics-styling.md), [icons/diagrams](mechanics-diagrams.md),
  [steps](mechanics-steps.md), [reactive UI](reactive.md).
- `experimental`: optional badge string. Host validates feature registry.
