# One slide: producer card

Use the brief's reviewed release, layout, audience, host rules and files. Stop and report missing
inputs, ownership conflicts or a base mismatch.
`Targeted fix` brief: apply only its fix, keep the concept, skip step 4, rerun every check.
`Migration`: same, for its rows plus their verify steps.

## Read once, edit locally

- Read the assigned `### ... {#id}` Summary, JS, local CSS and dossier. Check the id before
  editing. Use the brief's one-based inclusive `view_range`; refresh stale ranges with
  `node "$SKILL_DIR/story/rank.mjs" locate "$SLIDE_ID"`. Never dump whole decks, runtime,
  diffs, rank extracts or tool spill files.
- Your scaffold stub `deck/<id>.js` already exists; overwrite or edit it in place.
  Never delete a file `index.html` loads.
- After compaction, resume from the id, decisions, changed anchors and pending checks.
  Read only the needed range or guide section. Never preload linked guides, checker source or examples.
- Preserve id, band, order, structural slides and frozen content. Use small anchored edits, not
  scripted replacement. Keep helpers local; report shared changes needed, including simulator
  modules or script tags. Never stage generated captions, edit Rank fields, run `store`, push or open a PR.

## Make one point

1. Address the supplied audience, not assumed users. Keep what is true. Check claims against
   delivered evidence and data plan; flag gaps, never invent measurements. Everything shipped,
   including notes and source, is public. Respect host visibility, asset, licensing and people rules
   (`content-rules.md` §Reusable rules); no private details or real identities in mascot mode.
   Use role icons for serious topics. For `github` skin art, suggest the `asset-generator` MCP
   (`asset-generator.md`) if enabled and allowed.
   Recheck [citations](bibliography.md) against the edited claims, elements and steps.
2. On workflow slides, put intent and evidence before thesis. Distinguish mechanism,
   activity, outcome and impact. Give measured values a source, population, window, snapshot,
   baseline, limits and reproducible refresh plan. Causal claims need attributed impact evidence.
   Attach Show evidence to its node (`refresh/evidence.md`). Label a visualization **SYNTHETIC**
   only when derived from synthetic data; leave conceptual material unlabelled.
   In the slide list, Notes is `illustrative` only when notes disclose that synthetic data, otherwise omit it.
3. State a finding in a unique heading, never prefixed by the band title. Plan 2–5 beats, each
   an assertion, supporting evidence ids and a visual. Beats can coexist on a still.
   Serve the [assigned role](adventure.md); the point needs no interaction or audio.
4. Explore ≥3 concepts across three of 5/7/9/11 stars. Start at 11: go over the top.
   Ask: hidden depth? interior/assembly? felt scale? meaningful path? spatial population,
   surface or environment? viewpoint as beat? Any yes: include a [Cracktro3D alternative
   or hybrid](cracktro3d-recipes.md). Choose clarity, not novelty. Keep exact comparisons,
   lookup, conventional charts, code, tables and prose flat.
   Keep the boldest truthful image readable at thumbnail size.
   Screen metaphors for [simulation fit](story-delight.md#simulation-fit). If a simulation-backed
   concept wins, build and verify it using the [simulation slide guide](simulation/SKILL.md).
   If the brief assigns an approved simulation beat, explore how to present it without changing its
   tested mechanism, lever or observable. Keep the planned world for callbacks. If the beat cannot
   work on the slide, send the conflict back to the coordinator rather than substituting animation.
   For measured slides, [decide snapshot or live](data-refresh.md#choose-snapshot-or-live-at-design-time)
   in the refresh plan before choosing a concept.
   Vary the mechanic, not the paint. On data slides compare three different technique sets or
   compositions against the inventory and neighbours. Fit the task: aligned lengths for comparison,
   time in order for change, countable units for shares. Label directly; never rely on colour alone.
   Explain the win over the runner-up. Pick one archetype (`slide-patterns-archetypes.md`)
   or recipe (`data-story-recipes.md`).

## Dossier and slide list

Update the supplied dossier. For enums and starter JSON use `node "$SKILL_DIR/story/dossier.mjs"`
(`vocab`, `init`, `slide-md "$STORY_FILE"`) or `node "$SKILL_DIR/story/check.mjs" --print-schema`.
Never copy sample facts, verdicts or scores.

- Always record [spatial](cracktro3d-storytelling.md#record-the-decision) `candidate` and
  `reason`. For `scene3D` follow that contract; declare `3d:<recipe>` and `staged-transition`.
- `narrative`: patterns, thesis (≤220 characters), structure, techniques, limits and beats.
  `concepts[]`: distinct metaphor worlds or `none`, mechanics, scores (integer 0–3); exactly
  one selected with rationale and no zero. Match `metaphor.world`; a real metaphor needs ≥3
  source/target mappings and ≥2 mechanics kinds. Name a layout archetype or `custom: <pattern>`.
  Record interaction, band id/role and reconsider conditions.
- Data: `visualization` records takeaway, audience, data, intent, patterns and inventory.
  Each `concepts[].visual` uses techniques[], one composition, one animation and visual scores;
  winner has no zero and accuracy ≥2. Record removal, substitution and causality tests, plus
  diversity and encoding for data. No zero in review; honesty and grounding ≥2. Use `plan`
  and `self` for your plan, never claim an editor reviewed it. Persist measured stories under
  `## Story` in the refresh plan (`json story` fence). A fresh Editor reviews captures for `slide`.
- Update Heading, durable Summary, Keywords and Captions together. After Captions classify what
  shipped in `#### Visualization`: `slide-type`, `techniques`, `composition`, `animation`; data
  also needs `analytical-intent` and `narrative-pattern`. Lists primary first; `custom:<kebab-name>`
  only for techniques, composition and animation. Optional devices and free-text continuity.
- Keep JS `notes` as three newline-separated speaking cues: `What:`, `Why:`, `When:`. Captions
  are a separate conversation, one `- ` turn per speaker. Odd Host frames or asks; even Builder
  answers with mechanism, example or trade-off. Respond to the previous turn, name the key observation or prerequisite,
  keep caveats, no names or recitation, about 30 words per turn at most.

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
- Use [presenter steps](mechanics-steps.md#boxes-and-changing-readouts) for story-bearing
  boxes and cases. Animate replacement readouts. Verify the entire main path with Next and
  Back alone, including that the last step yields to the next slide.
- Use `tick(t)` or `CracktroDeck.now()`, not wall time. Cap cycles with `CracktroDeck.animationLoops()`;
  hold the last frame. Provide deterministic `still()` and suppress step transitions under `.still`
  and `prefers-reduced-motion: reduce`. With `CracktroDeck.reducedMotion()`, `.motion-off` and
  `prefers-reduced-motion`, drop animation, not steps.

## Render and verify

From the checkout root, add `--shared` in shared checkouts:

```bash
node "$SKILL_DIR/card/finish.mjs" "$SLIDE_ID" --story "$STORY_FILE"
```

Finish checks syntax, story, evidence, themes and chart motion, then refreshes this slide's
Reading and captions. `--shared` skips writing; return fields for integrated captions and voice.
Otherwise for recorded voice check disk space (`voice.md`), rebuild changed
clips (`tts/voice.mjs build --slides "$SLIDE_ID"`) and run `node "$SKILL_DIR/tts/voice.mjs" check`.
Never install voice to preview.

**Distinct port per slide.** Omit the URL: verify owns its server. Manually use
`node "$SKILL_DIR/serve.mjs" --port 0` (add `--room-port 0` with `--room`); use only
its printed URL. Retry `EADDRINUSE` with `--port 0`; always stop only your server.
Report counts, exits, skips, blockers, failing ids, first cause and temporary paths
(`verify.json` includes `signals.records`).
Review `<id>.sheet.png` first; open full frames for marked or unclear cells.

For snapshot + live, also [verify both modes](data-refresh-live.md#verify-both-delivery-modes).

## Rank and return

Target **85/100**; the individual slide floor is **70/100**, with boringness **≤1/3**.
The coordinator checks the 85+ deck distribution.
Send the audience and context to a fresh read-only reviewer (small/high). Route them to
`story-rank.md` §Rubric and §Flags for scoring and image review;
inspect both final themes and flagged steps together.
Return coverage and `clean` or findings apart from scores; recheck fixes.
No images or delegation? Ask the coordinator for a reviewer or report blocked.
Save `{id,scores,why,fix}` and rerun finish
with `--scores "$SCORES_FILE"` (below 70 or boringness above 1 fails). No staging. Only the coordinator
stores scores. Return ignored files separately; never commit scratch. Report `rank-total`,
`node-check`, `story-check` (explicitly **no rank gate**), `evidence` (zero panels = skip), `voice`,
`walk`, `smoke`, `overflow`, `diagnose`, `shoot-light`, `shoot-dark` and host checks separately
as pass, skip with reason, or fail. Return outputs as the brief specifies.
