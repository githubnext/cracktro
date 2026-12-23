# Migrate slides to the experience API

**Optional, one slide at a time.** Existing APIs still work. Follow the
[update playbook](../update.md) for release pins, frozen slides, assignment
and verification. Use a release whose `engine/runtime.d.ts` declares
`Experience`. Scaffolding refreshes the engine, not authored slide code.

## 1. Inventory ownership

In the assigned slide, find `loop`, `graph`, `ambientInputs`, `ambient`,
`CracktroSim.attach`, `scene3D`, `shader` and manually chained hooks.
Check `deck.js` for `loopFor`, `synth` and `soundtrack.slides[id]`. Move
animation graphs (`operators`), not kit helpers named `graph()` that draw SVG.
Record ID, steps, timing, model settings, mute policy and expected still.
Capture the same intervention before and after.

## 2. Move declarations, not outcomes

Before, given `el`, a positioned `belt` inside it and a native `scene`:

```js
const field = CracktroDeck.shader(el, {
  shader: "flow", bind: { intensity: "--lift" },
}, { host: belt });
const gate = CracktroDeck.scene3D(el, scene);
return {
  group: "dark", el, loop: { cues: { lift: { duration: 900 } } },
  enter(dir) { field.enter(dir); gate.enter(dir); },
  tick(t, frame) { field.tick(t, frame); gate.tick(t, frame); },
  remaining() { return Math.max(field.remaining(), gate.remaining()); },
  async still() { await Promise.all([field.still(), gate.still()]); },
  leave(dir) { field.leave(dir); gate.leave(dir); },
};
```

After, with the same scene, hosts and `--lift` bindings:

```js
return { group: "dark", el, experience: {
  signals: { lift: 900 }, scene3D: scene,
  shader: { host: belt, shader: "flow", bind: { intensity: "--lift" } },
} };
```

Keep custom slide behavior. Delete only the adapter calls and spreads
replaced by `experience`. It chains both renderers, takes the longest
remaining time, and awaits both before the authored `still()`.

| Existing owner | Move to `experience` |
|---|---|
| `loop: 600` | `loop: 600` or `signals: { progress: 600 }`. |
| `loop.cues`, `loop.bindings` | `signals: { lift: { delay: 100, duration: 600 }, angle: "t * 90" }`. Strip `--` only on declaration. Keep `stillMs` and legal `cycleMs`. |
| Keyed `graph`, `loop.tracks`, StepRise | Copy the entire `graph` or `loop` unchanged. Do not also specify shorthand timing. Leave `steps`, `onNext`, `onPrev` on the slide. |
| Slide, scene or graph ambient defaults | Keep one `ambient` layer. Preserve per-object IDs, recipes and `false` overrides. Element-only recipes can stay as-is. |
| `CracktroSim.attach(slide, options)` | Return the slide itself with `sim: options`. Keep `ready`, controls, seed, worker files, synchronization and teardown of authored listeners. Never attach twice. |
| `ambientInputs()` reading a model field, `bind` writing the same CSS variable | Replace both with e.g. `signals: { load: { from: "q.stages.0.queued", input: [0, 5] } }`. Keep the readout pending until sampled. Don't mix `ambientInputs` with `from`. |
| `soundtrack.slides[id]` | Move the layer map or `false` to `experience.soundtrack` **or** leave it in the deck, never both. Preserve layer names, deck seed, tempo, motifs, bands and `synth({ soundtrack: … })` even after moving the last local layer. Don't enable sound in a previously silent deck. |

**Keep the lower-level API** for custom `snapshot`, `adapt`, `update`,
native passes, multiple effects of one kind or a legacy `tick` without
a graph. Don't replace exact measurements with float animation slots.
A seek acknowledgement isn't a snapshot: for a
specific export instant, finish the intervention and wait for its matching
model frame via `remaining()` **before** the final graph sample. A still
does not seek or advance a simulation for you.

### Controls and derived data

For a slider or step, keep the same value that paints the chart. Expose it
through a pure `ambientInputs()` on the slide. Sound can read these `--keys`
directly; it needs neither a simulation nor a dummy graph. A graph slot with
the same name takes precedence.

A static binding can live beside `id` even when `build()` supplies its value.

| Control | Check beyond the final still |
|---|---|
| [Step](../../../demos/odyssey/deck/radio-shadow.js) | Follow `--bandwidth` (120, 40, 120). Only the local voice dips; the band continues. |
| [Independent switches](../../../demos/tokengeist/deck/trace-lab.js) | Try all four combinations. Depth 3 at cutoff 0.85 isolates the budget cap, a state the scripted steps skip. |
| [Selector](../../../demos/self-determination/deck/support.js) | Read `nav.current()` for both buttons and arrows. Mute and resume on a non-default choice. |

Keep computed aggregates on the slide when the model does not publish a
single scalar. Only `from` signals conflict with `ambientInputs`, not `sim`:

```js
return { el, group: "dark", experience: { sim, soundtrack: layers },
  ambientInputs: () => shares };
```

For example, [the urn lab](../../../demos/path-dependence/deck/urn-lab.js)
derives five shares from the same accepted pick history that it draws.
Compare the exact fractions after the same seed and interventions, not just
rounded labels. Keep the seed sweep separate from the visible run.

### Optional scores

The deck already has a continuous tune. Local layers are optional.
Omit `sound` to keep the default, or follow the [starter](../starter/deck.js)
and define a deck-wide lead and groove before adding local parts.

Move only entries with an authored owner. Keep generated appendix mutes
such as `slides: { bibliography: false }` on the deck; check the actual ID
in `deck.list()`. Put static layers or mutes beside `id`. If a factory
such as [slip(step)](../../../demos/self-determination/deck/same-task.js)
serves one slide, keep it and the returned `experience` inside `build()`.
Pass only shared layers through `kit` and treat them as read-only:

| Intent | `experience.soundtrack` |
|---|---|
| Reuse a map or combine individual layers ([GAN](../../../demos/gan/deck.js)) | `inks` or `{ press, handoff }` |
| Extend the whole map ([title](../../../demos/wanninkhof/deck/title.js)) | `{ ...sea, gusts }` |
| Adapt one layer without importing `breeze` ([gust lab](../../../demos/wanninkhof/deck/gust-lab.js)) | `{ mean: { ...sea.mean, bind: { intensity: prediction } }, lull, gust }` |

Keep the synth on the ordinary URL. A muted score still gives the viewer
a working dock speaker and **M** shortcut. Remove the obsolete `scoreButton`
option and `.cr-score-button` styles. Don't introduce a `?score=1` gate.

```js
// deck.js: keep the existing score settings, without the moved slide entries.
CracktroDeck.create({
  sound: CracktroDeck.synth({ muted: false, soundtrack }),
});
// In a slide module, no flag needed:
const experience = { graph, soundtrack: layers };
```

For a deck migrating from band music, use
`synth({ music, soundtrack, musicFallback: true })`. This keeps the existing mute preference
and plays band transitions only where the score has no declaration.
These settings are not equivalent:

| Setting | Result |
|---|---|
| Deck `sound: false` | No audio, including local scores. |
| `experience.soundtrack: layers` | Add local voices to shared music (`multi-head`). |
| `experience.soundtrack: false` | Silence even deck and band music (`attention`). |
| Omitted `experience.soundtrack` | Inherit shared music only (`architecture`). |

These three slides share [one band](../../../demos/attention/deck.js).
Check that inherited IDs stay absent from the score's `slides` map.

Only if the deck deliberately offers a version with no audio, use
`sound: offer && CracktroDeck.synth({ soundtrack })` to gate it once.
`sound: undefined` selects the built-in tune, not silence.

## 3. Refresh and compare

From the consuming repository, substitute the installed skill path and slide ID:

```sh
node <skill-dir>/scaffold.mjs
node <skill-dir>/scaffold.mjs --validate-sources
node <skill-dir>/build/cli.mjs --check --lint
node <skill-dir>/verify/slide.mjs <id> --diagnose --out .cracktro-work/update/experience
```

Check scaffold's `optional:` list. If declarations live outside scanned
sources, rerun with the needed modules, e.g. `--with shaders,3d,pipeline`
(`pipeline` includes `sim`). Refresh runtime, loop, worker and applier
together; never hand-edit generated engine copies.

Compare normal motion, Q, back/forward, re-entry and cold capture. For
`scene3D`, [record the recipe and still](../cracktro3d-storytelling.md#record-the-decision);
assume WebGL2. Check non-WebGL alternatives for standalone shader effects.
Check the original start state, M, mute and `controller.soundState().score`.
If the score exists but stays silent, check `scoreBlockedBySkin` in that
same state. Preserve any existing opt-in skin override, not just the synth.
Record each cue's slide ID, layer and one-based step. Compare
[visit plans](../soundtrack.md#score-contract) with and without `stepTimes`.
For example, listen for `copies` on the second advance in
[copy-number](../../../demos/cyp2d6/deck/copy-number.js) and `pinned` on
the third in [alignment](../../../demos/cyp2d6/deck/alignment.js), neither
on entry. Start at step zero: navigating backward can enter on the last
step. Silent traversal alone cannot check cue timing.

Confirm the same model outcome and no stale CSS, sound, workers or canvases
after leaving. [Runnable example](examples/deck.js) · [API](../experience.md).

### Gallery decks in this checkout

`demos/*/index.html` loads the shared skill runtime. Edit the authored
`deck.js` and `deck/*.js`, not old engine copies. Skip consumer scaffolding.
For one gallery demo, replace `onnx-webgpu` below with its directory name:

```sh
node skills/cracktro/serve.mjs --dir demos/onnx-webgpu --serve . --port 0
node --test --test-skip-pattern='^(?!gallery |onnx-webgpu$)[a-zA-Z0-9 -]+$' .github/scripts/soundtrack-demos.browser.test.mjs
```

Require the named subtest and its `Silent traversal` slide/state counts in
the output. A file-only pass can mean the filter skipped the parent test.
Gallery scores start after the first interaction unless muted. Compare the counts and
`deck.soundState().score` before and after, including explicit `false`
entries for silent slides. Compare objects
structurally, not as JSON strings: deck entries now come first. For interactive
slides, compare the actual `ambientInputs()`, labels and control states at
each step, not just the number of steps.
