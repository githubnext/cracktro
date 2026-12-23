# Direct a scene, not a collection of meshes

**Claim → flat alternative → roles → relationships → composition → staging →
style → implementation capability → motion → reduced/export state → quality report.**
Start with the question and write the last sentence in HTML. For exact comparisons,
tables, code, dense charts and prose stay flat. For a hidden relationship try a
section or highlight first. Use depth only to reveal something specific; use
a hybrid only if the audience needs to follow an identity back to an exact answer.

1. Give every visible mark a persistent ID and a [role](art-direction/catalog.md).
   Protect subject and evidence first. Keep a reference fixed; mute context.
   Write directed edges, e.g. `queue flows-to bay`, `bay blocks queue`. An edge
   justifies an action; it doesn't generate a world.
2. Choose one bounded pattern and one focal ID per beat (two for paired worlds).
   Place silhouettes in normalized `[left,top,width,height]` rectangles, reserve
   `copySafe` and `focusArea`, name two to four depth bands from back to front.
   Mark `foreground`, `critical` labels and any tighter `maxOcclusion`. Give
   dressing a motif or relationship; the claim must survive its removal.
3. Establish → anchor → reveal → inspect → resolve. Say which edge each move
   reveals (`reveals` names its type; default first edge). Hold the camera
   during a change of encoding. Remove unnecessary beats. Choose one primary
   shape motif and one secondary rhythm for the deck; list forbidden devices.
   Repeat the notch in an SVG threshold, a spatial gate and a profile tick,
   not just a shader. Use one accent role plus shape, pattern, count or label.
4. Pick a family, then a capability. Run scaffold with `--with art-direction`
   or reference `CracktroArt` and rerun scaffold. Only spatial slides also
   reference `scene3D`. The page compiler runs synchronously; WebGL loads on
   entry. For 2D consume `tokens`, `report.dressing` and the same `bind`/paint
   without a renderer. [Four cards and running examples](art-direction/studies.md).

```js
const directed = CracktroArt.compile(description);
const view = description.medium === "2d" ? undefined :
  CracktroDeck.scene3D(el, directed.scene, { ...directed.options, host });
return { group: "studies", ...directed.bind(el, host, view, (state, frame) => {
  caption.textContent = state.stage;
}) };
```

`bind` combines the existing stepper and StepRise graph. Don't add another loop.
`frame` is the immutable graph sample; `sample(frame)` is an absolute projection,
not a clock. `position` and `size` override template coordinates in world units,
`composition.height` frames an orthographic view. Use `count` or ordered
`members` for one instanced population (capacity); `source` optionally indexes
an accepted snapshot's state. Pass `snapshot` through the ordinary adapter.
Use `label:true` and a positioned HTML `[data-anchor="id"]` inside the host.
Never move evidence, labels, axes or measurements with ambient motion.
Only reviewed deck code may supply `native` geometry, material, program Map or
pass; declare its complete cost, including pass work, and pair setup with disposal.

For hybrids make `hybrid.phases` the staging list. Bind unique native selectors
with matching `data-key`, `data-orientation` and (for aggregates) space-separated
`data-members` on both ends. Name any order/orientation change and why. Use
`[data-endpoint=source|spatial|target]` to switch the host between native marks
and rendered canvas; expose the native answer without `[data-rendered]`.
Keep the exact answer in the last phase with neutral ambient. Verify Back,
rapid Next, Q, OS motion preference, forced colors, capture and PDF.

`CracktroArt.check(description, observations)` returns JSON-ready findings;
`readable(report)` formats them. Supply normalized projected `rects` per beat,
viewport dimensions, renderer counters, moving `fps` and measured lifecycle,
determinism, readability and camera-lock outcomes. Missing observations aren't
proof of a pass. Bounds are conservative proxies, not pixel masks.
Use `debug(host, report)` to see ranked silhouettes and exclusion zones.
Run `sameness(descriptions)` across substantive slides; name a `continuity`
callback rather than changing a deliberate reprise. Warnings are hypotheses,
not a grade. Capture **every** stage and require a fresh reviewer for clarity,
intentionality, clutter, coherence, recognizable primitives and the flat answer.
See [sources and limits](art-direction/sources.md).
