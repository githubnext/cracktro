---
keywords: deck mechanics, runtime API, slide contracts, navigation, lifecycle, runtime.d.ts, presentation layouts
---

# Cracktro deck mechanics

`SKILL.md` + host layout → `<skill-dir>`, `<deck>`, `<slides>`.
Edit `<deck>/deck.js` and `<deck>/deck/<id>.js`, never scaffolded
`<skill-dir>/engine/runtime.js` copy. API authority: `engine/runtime.d.ts`.
Load matching contract only:

| When you need | Load |
|---|---|
| Slide files and `--sync-scripts`, splitting `deck.js`, `scope`/`uid`, `CracktroDeck.load` content loaders, band order, `key`/`under` columns, stable ids, `BANDS` header template | [mechanics-slides.md](mechanics-slides.md) |
| Keyboard/touch navigation, the `steps()` contract, `reveal`, `data-step`/`data-lit`, `stepper`, timed steps (`scenes.js`), `aw.history` wiring, `deck.step`/`go` | [mechanics-steps.md](mechanics-steps.md) |
| Grid and spatial layouts, generated graphic novel previews, zoom, camera anchors and presenter framing | [mechanics-spatial.md](mechanics-spatial.md) |
| Transitions and timing, `enter`/`leave`/`tick`/`still`, the slide clock, `animationLoops`, PDF/`capture` frames, reduced motion, shaders, workers, `lazyEngine`, `interactiveFrame` | [mechanics-lifecycle.md](mechanics-lifecycle.md) |
| Coordinate motion, simulation, visuals and sound on a slide-local `graph`, from signals to layered operators | [animation-graph.md](animation-graph.md) |
| Upgrade slide declarations, deck defaults and integrations to graph v2 | [animation-graph-v2.md](animation-graph-v2.md) |
| HTML card `connect`ors, `aw.icon` names, SVG builders, `aw.lanes`/`edges`/`process`/`cues` | [mechanics-diagrams.md](mechanics-diagrams.md) |
| Monarch snippets, custom grammars and ANSI code highlighting, reserved runtime CSS classes, CSS layout pitfalls, `THEME`, skins, `synth` and audio buses | [mechanics-styling.md](mechanics-styling.md) |
| Toolbar buttons, accessibility settings and reading view, tours, presentation/overlays, evidence `kind`s, slide locks, `forceDesktop`/`viewport` | [mechanics-ui.md](mechanics-ui.md) |
| Reactive signals (`state`, `derived`, `effect`, `batch`), `createScope`, linear-time DOM reconciliation (`render`, `keyed`, `slot`) for dialogs, toolbars and stateful slide UI | [reactive.md](reactive.md) |
| WebMCP tools, `whenSettled`/settled state, `verify/shoot.mjs` screenshots | [mechanics-automation.md](mechanics-automation.md) |
