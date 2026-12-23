# Cracktro deck mechanics

Runtime contracts for authoring and driving decks. Load only the file for the
task at hand.

- Talk content lives in `<deck>/deck.js` and slide files `<deck>/deck/<id>.js`;
  the engine is `<skill-dir>/engine/runtime.js`, copied in by the scaffold.
  `<skill-dir>`, `<deck>` and `<slides>` come from `SKILL.md` and the host
  layout.
- The authoritative API is `engine/runtime.d.ts`; these files explain contracts
  and gotchas it cannot express.

| When you need | Load |
|---|---|
| Slide files and `--sync-scripts`, splitting `deck.js`, `scope`/`uid`, `CracktroDeck.load` content loaders, band order, `key`/`under` columns, stable ids, `BANDS` header template | [mechanics-slides.md](mechanics-slides.md) |
| Keyboard/touch navigation, the `steps()` contract, `reveal`, `data-step`/`data-lit`, `stepper`, timed steps (`scenes.js`), `aw.history` wiring, `deck.step`/`go` | [mechanics-steps.md](mechanics-steps.md) |
| Transitions and timing, `enter`/`leave`/`tick`/`still`, the slide clock, `animationLoops`, PDF/`capture` frames, reduced motion, shaders, workers, `lazyEngine`, `interactiveFrame` | [mechanics-lifecycle.md](mechanics-lifecycle.md) |
| Coordinate motion, simulation, visuals and sound through shared signals | [experience.md](experience.md) |
| Author a slide-local `loop` or animation `graph`, from cues to layered operators | [animation-graph.md](animation-graph.md) |
| HTML card `connect`ors, `aw.icon` names, SVG builders, `aw.lanes`/`edges`/`process`/`cues` | [mechanics-diagrams.md](mechanics-diagrams.md) |
| ANSI code highlighting (`CracktroDeck.ansi`), reserved runtime CSS classes, CSS layout pitfalls, `THEME`, skins, `synth` and audio buses | [mechanics-styling.md](mechanics-styling.md) |
| Toolbar buttons, accessibility settings and reading view, tours, presentation/overlays, evidence `kind`s, slide locks, `forceDesktop`/`viewport` | [mechanics-ui.md](mechanics-ui.md) |
| WebMCP tools, `whenSettled`/settled state, `verify/shoot.mjs` screenshots | [mechanics-automation.md](mechanics-automation.md) |
