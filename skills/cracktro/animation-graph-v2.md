---
keywords: animation graph migration, migration playbook, upgrade-graph.mjs, v0.11.5, loopFor, ambientInputs, experience migration, external decks, graph v2, rollback
---

# Animation Graph v2 migration playbook

Use this when upgrading a v0.11.5 or earlier deck to a release containing
Animation Graph v2. **Publish the authored sources and runtime together.**
Scaffolding alone leaves old declarations in place, and v2 rejects them.

## 1. Establish a rollback point

From the consumer repository root, follow [update steps 1–3](update.md#1-release-notes-differential).
Record the clean deck revision, layout release, installed skill version and runtime
stamp. Resolve mismatches before changing anything. If the runtime is shared,
inventory every consumer. Stop if a frozen slide needs a change without approval.

On the old runtime, capture an entrance, a stepped sequence and each kind of
interactive output the deck uses. Record slide IDs, step order, control values,
model seed or recording, mute state and export poses. Use the same browser,
viewport and inputs after migration. Keep evidence in `.cracktro-work/update/`.

## 2. Preview the conversion

Use the **target** skill from the [reviewed immutable release](setup-install.md).
Set `SKILL` to its installed directory, `DECK` to the layout's deck directory
and `SLIDE` to one assigned, editable slide file. Quote paths containing spaces.

```sh
mkdir -p .cracktro-work/update
node "$SKILL/engine/upgrade-graph.mjs" --dry-run --json "$DECK" > .cracktro-work/update/graph-before.json
```

Pass one or more files or deck directories. A directory selects only `deck.js` and
`deck/*.js`; pass helpers elsewhere explicitly. The default is **dry run**. The tool
tokenizes source and uses `node --check` for syntax, never loading the deck. It doesn't
read `Frozen` metadata: write only assigned, editable files. Inspect the diff after writing.

`--json` prints `{ from: "v0.11.5", graphVersion: 2, write, files: [{ file, changed, written, changes, manual }] }`.
`changes` lists original lines and fields; `manual` lists lines and reasons. Review
items don't cause a nonzero exit. Argument, file or syntax-check failures do:
stop and resolve the error before writing. Assign each finding to a slide or
shared-helper owner. An empty report does not prove that dynamic code is safe.

## 3. Convert one slide at a time

Follow the [migration assignment rules](update.md#6-apply-findings). Start with
one representative slide, inspect its diff, then repeat for the other assigned
files. Handle shared defaults and helpers separately. Never bulk-write the deck.

```sh
node "$SKILL/engine/upgrade-graph.mjs" --write "$SLIDE"
git diff -- "$SLIDE"
node "$SKILL/engine/upgrade-graph.mjs" --dry-run --json "$SLIDE"
```

**Expected:** `changed: false` on the second pass. If a `manual` item remains,
record how its behavior was preserved or why it is unrelated. Do not delete
a hook merely to make the report empty.

### One graph owner per slide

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

### Manual review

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
  cross-file scores manually. Put authored layers in `graph.soundtrack`, using
  `graphFor` only for slides without their own graph. Keep generated band headers
  and appendix entries in `soundtrack.slides`. Preserve mutes, cues and
  inherited music. Check the [soundtrack contract](soundtrack.md).
- For paused CSS keyframes, enable `frameAnimations: true` on the deck.
  With motion enabled, confirm the paused effects' `currentTime` advances;
  a clean dry run cannot detect an unsampled stylesheet.

## 4. Verify the integrated deck

Refresh the runtime, worker files and optional modules together using
[update step 4](update.md#4-new-runtime). If already refreshed, verify the
stamp matches the target. Repeat the inventory with the same extra helper
paths as before, then run the [host and preview checks](update.md#5-lint-build-fix-all).

```sh
node "$SKILL/engine/upgrade-graph.mjs" --dry-run --json "$DECK" > .cracktro-work/update/graph-after.json
node "$SKILL/scaffold.mjs" --validate-sources
node "$SKILL/build/cli.mjs" --check --lint
```

| Exercise | Compare with the baseline |
|---|---|
| Entry, pause, seek, replay, Next and Back | Same cue endpoints, step order and labels. Ambient motion may continue without blocking settlement. |
| Controls, simulation and audio | At the same accepted observation, HTML, Canvas, shader, 3D, voxels and score agree. Mute stays muted. Use a recording rather than expecting live arrivals to repeat. |
| Rapid exit, re-entry and tour return | No stale frame, duplicate canvas, worker growth or duplicate playback. Inspect `CracktroDeck.deck().inspectGraph()` for failures and pending observations. |
| Reduced motion, stills, PDF and video | Final poses and accessible labels remain readable. Capture does not unlock audio. |
| [Performance](perf.md) | Compare frame delivery, busy time and memory on the same device. Target 60 FPS; investigate any motion below 30 FPS. |

## 5. Publish or roll back

Publish only when every consumer has no pending rewrites, all manual findings
are accounted for and the applicable checks pass. Report blocked checks as
blocked. Ship the deck, engine, layout and CI pins in one release.

If a check fails, hold publication. To roll back, restore the saved deck revision
and pins, reinstall its matching skill, refresh the complete runtime for all
affected consumers and repeat the baseline smoke checks. For decks still on
[v0.11.5](https://github.com/githubnext/cracktro/releases/tag/v0.11.5), keep that
release until migration is possible. Never mix v1 workers with a v2 runtime.
