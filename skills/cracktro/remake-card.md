---
keywords: remake card, slide producer, dossier, finish.mjs, finish receipts, runtime contract, paper illustrations, chart motion, data-cr-chart-mark
---

# One slide: producer card

Honor release, layout, audience, host rules and scope. Missing inputs, ownership
conflict or wrong base → stop and report.
`Targeted fix` brief: apply only its fix, keep the concept, skip step 4, rerun every check.
`Migration`: same, for its rows plus their verify steps.

## Read once, edit locally

- Confirm id; read assigned `### ... {#id}` Summary, JS, local CSS and dossier.
  Use brief's one-based inclusive `view_range`; refresh stale ranges with
  `node "$SKILL_DIR/story/rank.mjs" locate "$SLIDE_ID"`. Never dump whole decks, runtime,
  diffs, rank extracts or tool spill files.
- Your scaffold stub `deck/<id>.js` already exists; overwrite or edit it in place.
  Never delete a file `index.html` loads.
- Resume from id, decisions, anchors and pending checks. No guide, checker or example preloads.
- Preserve id, band, order, structural slides, frozen content. Small anchored edits only; no
  scripted replacement. Local helpers; report shared needs (simulator modules, script tags).
  Never stage generated captions, edit Rank fields, run `store`, push or open PR.

## Make one point

1. Verify claims against evidence and plan. Flag gaps; never invent measurements.
   Notes and source are public too. Follow host visibility,
   asset, licensing and people rules (`content-rules.md` §Reusable rules). Mascot mode → no private
   details or real identities. Serious topics → role icons. `github` art → suggest `asset-generator`
   MCP (`asset-generator.md`) if enabled and allowed.
   Recheck [citations](bibliography.md) against changed claims, elements, steps.
2. Workflow: intent + evidence → thesis. Separate mechanism, activity, outcome, impact.
   Measurements require source, population, window, snapshot, baseline, limits, reproducible
   refresh plan. Causality requires attributed impact. Attach Show evidence to source node
   (`refresh/evidence.md`). Use literal panel data, including `href`, not expressions.
   Label only synthetic-data visuals **SYNTHETIC**, never concepts.
   Notes is `illustrative` only when notes disclose that synthetic data, otherwise omit it.
   Paper math: add [Show the math](paper/SKILL.md#explain-the-math) beside the visual
   (`CracktroDeck.explain`). Trace results to the paper's method; separate examples from findings.
3. Unique heading, no band prefix. Match Markdown to the initial runtime heading
   (the question, not its later answer). Plan 2–5 beats (assertion, evidence ids, visual);
   one still may hold several. Serve [assigned role](adventure.md) without interaction or audio.
4. Explore ≥3 concepts across three of 5/7/9/11 stars, starting at 11.
   Ask: hidden depth? interior/assembly? felt scale? meaningful path? spatial population,
   surface or environment? viewpoint as beat? Any yes: include a [Cracktro3D alternative
   or hybrid](cracktro3d-recipes.md). Choose clarity, not novelty. Keep exact comparisons,
   lookup, conventional charts, code, tables and prose flat.
   Keep boldest truthful image thumbnail-readable.
   Check [simulation fit](story-delight.md#simulation-fit). Simulation wins → [build and verify](simulation/SKILL.md).
   Assigned simulation: vary presentation only. Keep mechanism, lever, observable and callback
   world. Report conflicts; never substitute animation.
   Measured → record [snapshot or live](data-refresh.md#choose-snapshot-or-live-at-design-time)
   in refresh plan before selection.
   Data → compare three technique sets or compositions against inventory and neighbours.
   Comparison → aligned lengths; change → chronological; shares → countable units.
   Direct labels, never colour alone. Explain win over runner-up. Pick archetype (`slide-patterns-archetypes.md`)
   or recipe (`data-story-recipes.md`).

## Dossier and slide list

Update the supplied dossier. For enums and starter JSON use `node "$SKILL_DIR/story/dossier.mjs"`
(`vocab`, `init`, `slide-md "$STORY_FILE"`) or `node "$SKILL_DIR/story/check.mjs" --print-schema`.
Never copy sample facts, verdicts or scores.

- [Spatial](cracktro3d-storytelling.md#record-the-decision): `candidate`, `reason`;
  if true include `recipe`, `camera-purpose` even if rejected. `scene3D`: `3d:<recipe>`, `staged-transition`.
- `narrative`: patterns, thesis (≤220 characters), structure, techniques, limits and beats.
  `concepts[]`: distinct metaphor worlds or `none`, mechanics, scores (integer 0–3); exactly
  one selected with rationale and no zero. Match `metaphor.world`; a real metaphor needs ≥3
  source/target mappings and ≥2 mechanics kinds. Name a layout archetype or `custom: <pattern>`.
  Record interaction, band id/role and reconsider conditions.
- Data: `visualization` → takeaway, audience, data, intent, patterns, inventory.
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

- Follow the local kit; build DOM/SVG nodes, never markup strings or inline scripts. In
  `deck/<id>.js`, pass `scope: true` on `CracktroDeck.slide` to scope CSS/`@keyframes` and use
  `{ uid, url }` for unique SVG `<defs>` ids. See `arrows.md` §Prefer markers. Use theme tokens,
  one chrome accent, ≤3 vivid hues total. Dark-band colours auto-remap in light mode; explicit `.light`
  rules and `light-dark()` do not. Check both schemes.
- Assigned acronym introduction: [highlight the first use only](acronym-definitions.md).
  Later mentions stay plain, even on the same slide.
- Prefer `...reveal(el, total, { onStep, describe })` or `...stepper(total, { onStep, describe, el })`
  to sync entry (0 forward, `total` back), Next, Back and still. `steps()` counts consumable
  presses. For non-text changes supply `describe` or `#### Steps`; `stepNav: true` when controls keep arrows.
- Story boxes/cases → [presenter steps](mechanics-steps.md#boxes-and-changing-readouts).
  Animate readout replacements. Verify main path with Next/Back alone through slide exit.
- Share one [animation graph](animation-graph.md) across outputs. Use `cycleMs` and draw from
  the applied `frame`. Without a graph use `tick(t)` or `CracktroDeck.now()`, never wall
  time. Cap custom cycles with `CracktroDeck.animationLoops()`;
  hold the last frame. Provide deterministic `still()` and suppress step transitions under `.still`
  and `prefers-reduced-motion: reduce`. With `CracktroDeck.reducedMotion()`, `.motion-off` and
  `prefers-reduced-motion`, drop animation, not steps.

## Render and verify

Before Visualization, `#### Reading` for visuals: raw JSON
`[{"type":"text","text":"Describe the finding."}]`. Show credits: source,
sample, period. Mark `data-cr-chart` containers and animated `data-cr-chart-mark`
children, including custom dot plots and shared rulers encoding values.
Full-motion `chartMotion` must count and animate every expected chart.
Run a finite CSS or Web Animation ≥200 ms on a visible marked child during
entry or a step, e.g. reveal the measured span with `clip-path` from zero.
Graph or `tick()` updates alone, container movement and decorative scans
don't establish [chart motion](story-rank.md#deck-liveness).
Opacity alone isn't step motion. `still-switch`: move geometry ≥200 ms or report
the encoding cap. Measure settled ratios; prevent flex shrink. Namespace classes;
never style `.stage`. Use opaque text surfaces. Fix overlaps every step, both themes.

Shared: defer finish until writers stop; add `--shared`. Coordinated:
`--receipt "$RECEIPTS"` (reruns replace stale); return `ID.json` privately.

```bash
node "$SKILL_DIR/card/finish.mjs" "$SLIDE_ID" --story "$STORY_FILE"
```

Finish: syntax, story, evidence, themes, chart motion → refresh Reading and captions.
`--shared` → no caption writes; return fields for captions and voice.
Otherwise recorded voice → check disk (`voice.md`), rebuild changed clips
(`tts/voice.mjs build --slides "$SLIDE_ID"`), run `node "$SKILL_DIR/tts/voice.mjs" check`.
Never install voice for preview.

**Distinct port per slide.** Omit the URL. Manual:
`node "$SKILL_DIR/serve.mjs" --port 0` (`--room` needs `--room-port 0`); use its
printed URL. Retry `EADDRINUSE` with `--port 0`; stop only your server.
Report counts, exits, skips, blockers, failing ids, first cause and temporary paths
(`verify.json` includes `signals.records`).
Review `<id>.sheet.png` first; open full frames for marked or unclear cells.

For snapshot + live, also [verify both modes](data-refresh-live.md#verify-both-delivery-modes).

## Rank and return

Target **85/100**; floor **70/100**, boringness **≤1/3**. Coordinator checks 85+ distribution.
Send fresh read-only reviewer (small/high) audience, context, `story-rank.md` §Rubric and §Flags;
inspect both final themes and flagged steps together.
Return coverage and `clean` or findings apart from scores; recheck fixes.
No images/delegation → request reviewer from coordinator or report blocked.
Save `{id,scores,why,fix}`; rerun finish with `--scores "$SCORES_FILE"`. No staging.
Coordinator alone stores scores. Return ignored files separately; never commit scratch. Report `rank-total`,
`node-check`, `story-check` (explicitly **no rank gate**), `evidence` (zero panels = skip), `voice`,
`walk`, `smoke`, `overflow`, `diagnose`, `shoot-light`, `shoot-dark` and host checks separately
as pass, skip with reason, or fail. Return outputs as the brief specifies.
