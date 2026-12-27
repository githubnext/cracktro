---
keywords: remake card, slide producer, rank refinement, card/finish.mjs, workspace preview, dossier, SVG minimization, runtime integration, paper illustrations, engine selection
---

# One slide: producer card

Honor brief: reviewed release, layout, audience, host rules, files. Missing inputs, ownership
conflict or base mismatch → stop and report.
Target GitHub Pages over HTTPS by default. No `file://` fallback for unpublished previews.
`Targeted fix` brief: apply only its fix, keep the concept, skip step 4, rerun every check.
`Migration`: same, for its rows plus their verify steps.

## Read once, edit locally

- Confirm id; read assigned `### ... {#id}` Summary, JS, local CSS and dossier.
  Use brief's one-based inclusive `view_range`; refresh stale ranges with
  `node "$SKILL_DIR/story/rank.mjs" locate "$SLIDE_ID"`. Never dump whole decks, runtime,
  diffs, rank extracts or tool spill files.
- Your scaffold stub `deck/<id>.js` already exists; overwrite or edit it in place.
  Never delete a file `index.html` loads.
- Compaction → resume from id, decisions, changed anchors, pending checks. Read needed ranges
  only. No linked guide, checker source or example preloads.
- Preserve id, band, order, structural slides, frozen content. Small anchored edits only; no
  scripted replacement. Local helpers; report shared needs (simulator modules, script tags).
  Never stage generated captions, edit Rank fields, run `store`, push or open PR.

## Make one point

1. Target supplied audience. Verify claims against evidence and data plan. Flag gaps; never invent
   measurements. All shipped content public, including notes and source. Follow host visibility,
   asset, licensing and people rules (`content-rules.md` §Reusable rules). Mascot mode → no private
   details or real identities. Serious topics → role icons. `github` art → suggest `asset-generator`
   MCP (`asset-generator.md`) if enabled and allowed.
   Recheck [citations](bibliography.md) against changed claims, elements, steps.
2. Workflow: intent + evidence → thesis. Separate mechanism, activity, outcome, impact.
   Measurements require source, population, window, snapshot, baseline, limits, reproducible
   refresh plan. Causality requires attributed impact. Attach Show evidence to source node
   (`refresh/evidence.md`). Label only synthetic-data visuals **SYNTHETIC**, never concepts.
   In the slide list, Notes is `illustrative` only when notes disclose that synthetic data, otherwise omit it.
   Illustrating a scientific paper's math? Place a [Show the math](paper/SKILL.md#explain-the-math)
   button beside the visual with `CracktroDeck.explain`. Trace the displayed result to the paper's
   equation or method, distinguishing illustrative inputs from reported findings.
3. Unique finding heading, no band prefix. Plan 2–5 beats (assertion, evidence ids, visual);
   one still may hold several. Serve [assigned role](adventure.md) without interaction or audio.
4. Explore ≥3 concepts across three of 5/7/9/11 stars, starting at 11.
   Ask: hidden depth? interior/assembly? felt scale? meaningful path? spatial population,
   surface or environment? viewpoint as beat? Any yes: include a [Cracktro3D alternative
   or hybrid](cracktro3d-recipes.md). Choose clarity, not novelty. Keep exact comparisons,
   lookup, conventional charts, code, tables and prose flat.
   Keep boldest truthful image thumbnail-readable.
   Check [simulation fit](story-delight.md#simulation-fit). Simulation wins → [build and verify](simulation/SKILL.md).
   For assigned simulation beats vary presentation only; preserve tested mechanism, lever,
   observable and callback world. Report conflicts to the coordinator; never substitute animation.
   Measured → record [snapshot or live](data-refresh.md#choose-snapshot-or-live-at-design-time)
   in refresh plan before selection.
   Climb the [engine ladder](engine-first.md#ladder) before drawing: workers compute,
   CracktroViz/Diagram lay out, Sketch/3D/shaders render, one graph times. Hand-draw last;
   finish fails 20+ hand-drawn call sites with no engine unless dossier `engines` says why.
   Data → compare three technique sets or compositions against inventory and neighbours.
   Comparison → aligned lengths; change → chronological; shares → countable units.
   Direct labels, never colour alone. Explain win over runner-up. Pick archetype (`slide-patterns-archetypes.md`)
   or recipe (`data-story-recipes.md`).

## Dossier and slide list

For dossier enums and starter JSON use `node "$SKILL_DIR/story/dossier.mjs"`
(`vocab`, `init`, `slide-md "$STORY_FILE"`) or `node "$SKILL_DIR/story/check.mjs" --print-schema`.
Never copy sample facts, verdicts or scores.

- Always record [spatial](cracktro3d-storytelling.md#record-the-decision) `candidate` and
  `reason`, and `engines` (`considered`, `reason`). For `scene3D` follow that contract; declare `3d:<recipe>` and `staged-transition`.
- `narrative`: patterns, thesis (≤220 characters), structure, techniques, limits and beats.
  `concepts[]`: distinct metaphor worlds or `none`, mechanics, scores (integer 0–3); exactly
  one selected with rationale and no zero. Match `metaphor.world`; a real metaphor needs ≥3
  source/target mappings and ≥2 mechanics kinds. Name a layout archetype or `custom: <pattern>`.
  Record interaction, band id/role and reconsider conditions.
- Data: `visualization` → takeaway, audience, data, intent, patterns, inventory.
  `visualization.engines`: catalog IDs in `considered`, why you chose or rejected them in `reason`.
  `concepts[].visual` → techniques[], one composition, one animation, visual scores;
  winner: no zero, accuracy ≥2.
- Tests: removal, substitution, causality; data adds diversity and encoding.
  Review: no zero, honesty and grounding ≥2. Producer → `plan`, `self`; never claim Editor
  review. Measured → persist `## Story` (`json story` fence) in refresh plan. Fresh Editor
  reviews captures for `slide`.
- Update Heading, durable Summary, Keywords and Captions together. After Captions classify what
  shipped in `#### Visualization`: `slide-type`, `techniques`, `composition`, `animation`; data
  also needs `analytical-intent` and `narrative-pattern`. Lists primary first; `custom:<kebab-name>`
  only for techniques, composition and animation. Optional devices and free-text continuity.
- JS `notes`: three lines, `What:`, `Why:`, `When:`. Captions: separate dialogue, one `- `
  per turn. Odd Host frames/asks; even Builder answers with mechanism/example/trade-off.
  Respond to prior turn; name key observation or prerequisite. Keep caveats. No names or recitation.
  Max ~30 words/turn.

## Runtime contract

- Reuse kit helpers (`svgLabel`, `rangeInput`, `cr-motion`). DOM/SVG nodes only;
  no markup strings or inline scripts. `CracktroDeck.slide({ scope: true, ... })`
  scopes CSS/`@keyframes`. Use `{ uid, url }` for SVG `<defs>` ids.
  See `arrows.md` §Prefer markers. Use theme tokens,
  one chrome accent, ≤3 vivid hues total. Dark-band colours auto-remap in light mode; explicit `.light`
  rules and `light-dark()` do not. Check both schemes.
- Assigned acronyms: [highlight only the first use](acronym-definitions.md).
- Prefer `...reveal(el, total, { onStep, describe })` or `...stepper(total, { onStep, describe, el })`
  to sync entry (0 forward, `total` back), Next, Back and still. `steps()` counts consumable
  presses. For non-text changes supply `describe` or `#### Steps`; `stepNav: true` when controls keep arrows.
- Story boxes/cases → [presenter steps](mechanics-steps.md#boxes-and-changing-readouts).
  Animate readout replacements. Verify main path with Next/Back alone through slide exit.
- Share one [animation graph](animation-graph.md) across outputs. Use `cycleMs` and draw from
  the applied `frame`. Without a graph use `tick(t)` or `CracktroDeck.now()`, never wall
  time. Cap custom cycles with `CracktroDeck.animationLoops()`;
  hold the last frame. Deterministic `still()`. Under `.still`, `.motion-off`,
  `CracktroDeck.reducedMotion()` or `prefers-reduced-motion: reduce`, drop motion, not steps.

## Render and verify

From the checkout root (workspace: the member directory), add `--shared` in shared checkouts:

```bash
node "$SKILL_DIR/card/finish.mjs" "$SLIDE_ID" --story "$STORY_FILE"
```

Finish: syntax, story, evidence, themes, chart motion → refresh Reading and captions.
`--shared` → no writes; return fields for integrated captions and voice.
Otherwise recorded voice → check disk (`voice.md`), rebuild changed clips
(`tts/voice.mjs build --slides "$SLIDE_ID"`), run `node "$SKILL_DIR/tts/voice.mjs" check`.
Never install voice for preview.

**Distinct port per slide.** Omit the URL: verify serves the assembled workspace member
or standalone deck. Manual: `node "$SKILL_DIR/workspace.mjs" preview <member> --port 0`
at workspace root or standalone `node "$SKILL_DIR/serve.mjs" --port 0`
(`--room` needs `--room-port 0`). Use only the printed URL.
Retry `EADDRINUSE` with `--port 0`; stop only your server.
Report counts, exits, skips, blockers, failing ids, first cause and temporary paths
(`verify.json` includes `signals.records`).
Review `<id>.sheet.png` first; open full frames for marked or unclear cells.

For snapshot + live, also [verify both modes](data-refresh-live.md#verify-both-delivery-modes).

## Minimize the rendered layout

After the first render, before Rank, have the visual reviewer inspect `<id>.sheet.png`
and describe the layout, repeated elements and connections across steps. Match those
regions to the slide source and diagnostics; a screenshot alone cannot identify a helper.
Work within the brief; don't restyle or edit frozen slides. For each distinct visual
job (not each node), replace raw SVG and local helpers with a smaller equivalent
from the pinned runtime where it fits:

- Repeated text styling → `svgLabel`; hand-built glyphs → [semantic icons](icons.md).
- Card links → `connect`; SVG wires and workflow nodes → [aw builders](mechanics-diagrams.md).
- Routed technical layouts → [CracktroDiagram](technical-diagrams.md); data layouts →
  [CracktroViz](visualization-engines.md). Keep custom paint when the runtime owns layout.

Remove obsolete geometry, CSS and handlers. Rerun finish after edits; compare the same
steps in both themes, Back, still and reduced motion. Preserve meaning, placement,
evidence targets, accessible labels and interaction. Revert a substitution that loses
behavior. Keep original artwork when no equivalent fits.

Record the **final** layout as `layoutReview` alongside (not inside) `scores`:
`[{"role":"lane labels","feature":"svgLabel","status":"reused","reason":"One style for all lanes"}]`.
Group repeats. Name the API used or considered: `reused` for runtime-owned work,
`missed` for replaceable raw SVG still present (explain the blocker), `custom` for
necessary bespoke work (name the mismatch). Use `[]` for no relevant roles; omit
and report blocked if uninspected. Never count runtime-generated SVG as a miss.

## Rank and return

Target **85/100**; floor **70/100**, boringness **≤1/3**. Coordinator checks 85+ distribution.
Send fresh read-only reviewer (small/high) audience, context, `story-rank.md` §Rubric and §Flags;
inspect both final themes and flagged steps together.
Return coverage and `clean` or findings apart from scores; recheck fixes.
No images/delegation → request reviewer from coordinator or report blocked.
Append your `layoutReview` to the returned review without changing reviewer fields;
rerun finish with `--scores "$SCORES_FILE"`. Return integration score and inventory path. No staging.
Coordinator alone stores scores. Return ignored files separately; never commit scratch. Report `rank-total`,
`node-check`, `story-check` (explicitly **no rank gate**), `evidence` (zero panels = skip), `voice`,
`walk`, `smoke`, `overflow`, `diagnose`, `shoot-light`, `shoot-dark` and host checks separately
as pass, skip with reason, or fail. Return outputs as the brief specifies.
