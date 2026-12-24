---
keywords: animation graph migration, upgrade-graph.mjs, v0.11.5, loopFor, ambientInputs, experience migration, external decks, graph v2
---

# Migrate an authored deck from v0.11.5 to animation graph v2

Follow [update](update.md) for pinning, ownership, frozen slides and before captures.
Use the **target** skill. Scaffolding installs its engine but leaves your slide JavaScript intact.
Review the old runtime and keep a clean, restorable working tree.
If a deck cannot migrate yet, keep its matching skill and installed runtime
pinned to [v0.11.5](https://github.com/githubnext/cracktro/releases/tag/v0.11.5).

```sh
node <skill-dir>/engine/upgrade-graph.mjs --dry-run --json <deck>
node <skill-dir>/engine/upgrade-graph.mjs --write <deck>/deck/<id>.js
node <skill-dir>/engine/upgrade-graph.mjs --json <deck>/deck/<id>.js
```

Pass one or more files or deck directories. A directory selects only `deck.js` and
`deck/*.js`; pass helpers elsewhere explicitly. The default is **dry run**. The tool
tokenizes source and uses `node --check` for syntax, never loading the deck. It doesn't
read `Frozen` metadata: write only assigned, editable files. Inspect the diff after writing.

`--json` prints `{ from: "v0.11.5", graphVersion: 2, write, files: [{ file, changed, written, changes, manual }] }`.
`changes` lists original lines and fields; `manual` lists lines and reasons. Review
items don't cause a nonzero exit. Argument, file or syntax-check failures do.
On the second pass expect no changes; verify every outstanding manual item separately.

## One graph owner per slide

Use the [animation graph](animation-graph.md) on the module **or** the slide returned
by `build`. Keep the existing ID, timing, steps, CSS variable reads, controls and hooks.

```js
// Before
return { group, el, loop: {
  cues: { lift: { delay: 100, duration: 600 } },
  bindings: { "--wave": "t" }, stillMs: 700,
}, ambientInputs: () => ({ "--speed": speed }) };

// After
return { group, el, graph: {
  signals: { lift: { delay: 100, duration: 600 }, wave: "t" }, stillMs: 700,
  inputs: () => ({ "--speed": speed }),
} };
```

| Old source | New owner |
|---|---|
| `loop: 600` | `graph: 600`; with other settings use `graph.signals.progress: 600`. |
| `experience` with `loop` or `graph` | Flatten into `graph`. Preserve `sim`, `shader`, `scene3D`, `ambient`, `soundtrack` (including `false`) and `signals`, including `{ from: "q.state", input: [0, 1] }`. |
| Slide `ambient` / `ambientInputs` | `graph.ambient` / `graph.inputs`. Preserve `--` on inputs and consumers; strip it only when naming a signal. Keep element and object recipes where they are. |
| Native timing | Keep `operators`, `root` or `slides`, `transitions`, `tracks`, `context`, `stepMs`, `stillMs`, `cycleMs`. Native `op: "Loop"` becomes `"Host"`; graph `version` is optional `2`. Track documents and operator versions stay at `1`. |
| `loopFor` in `create` or `load` | Use `graphFor(slide)` returning the new declaration or `undefined`. The CLI renames simple constant-duration defaults; review conditional defaults by hand. |
| `loop: "legacy"` | Omit the graph for that branch. Keep the slide's own `tick` if needed. |

## Manual review

- The CLI targets literal `CracktroDeck.slide` declarations, direct returns and literal
  `create`/`load` slide arrays. It doesn't resolve arbitrary aliases, helper factories,
  spreads, computed keys or external JSON. Search those sources too. Don't migrate a
  pipeline model's `graph`, a kit drawing helper, nested ambient recipes, media loops
  or shader nodes as slide animation. Resolve duplicate owners and signal names by hand.
- Reproduce the old `loopFor` predicate in `graphFor` or move the default into each
  affected slide's graph. Exclude `file:` fallbacks and intentionally graph-free
  slides from `graphFor` too: omission alone now allows the default to apply.
- Integrations importing `slideLoopDocuments` from `engine/loop.js`: switch to
  `graphDocuments` from `engine/animation.js` and pass the flat declaration.
  Check external graph and track documents separately; the CLI only edits JavaScript.
- Replace applier `play()`, `pause()` and positional `seek` calls with
  `deck.controlGraph("resume" | "pause" | "seek", ms?)`. Internal transport
  integrations must update both ends: `seek(sample)` carries a revision,
  `flush()` runs on the deck tick and the shared header has six integers.
  Do not reuse v1 buffers. For art direction call `directed.bind(el, host, paint)`
  without creating or passing a renderer.
- Simple inline `CracktroSim.attach` returns and direct shader/3D adapter spreads
  can migrate. For custom hosts, native updates or chained hooks, compare call order,
  lifecycle and teardown. Keep authored work. Don't run an adapter twice or remove
  custom rendering just because a `tick` was reported.
- Keep `sound` and `synth` in deck config. The utility moves an inline
  `soundtrack.slides` map of JSON objects or `false` when every ID matches
  one literal slide in the same config. Review other maps, references and
  cross-file scores manually. Don't duplicate local score ownership
  between `soundtrack.slides[id]` and `graph.soundtrack`. Preserve mutes, cues and
  inherited music. Check the [soundtrack contract](soundtrack.md).

Refresh the runtime and loaded modules together. Run `scaffold.mjs --validate-sources`,
`build/cli.mjs --check --lint` and the [update checks](update.md#5-lint-build-fix-all).
Compare entry, each step, back, re-entry, reduced motion, stills, mute and model state
against the same interventions before migration. Check for stale workers or canvases on exit.
