# One slide: producer card

For a new slide or remake, use the brief's reviewed release, layout, audience, host rules and
assigned files. Stop and report missing inputs, conflicting ownership or a different base.

## Read once, edit locally

- Start with the assigned `### ... {#id}` Summary, then its JS block, local CSS and dossier.
  Use the brief's one-based inclusive `view_range` coordinates. Check the id before editing;
  `node "$SKILL_DIR/story/rank.mjs" locate "$SLIDE_ID"` refreshes shifted ranges. Never dump a
  whole deck, runtime, diff, rank extract or tool spill file.
- After compaction resume from the id, decisions, changed anchors and outstanding checks. Reopen
  only the affected range. For gaps use `rg -n '^#'` on one relevant guide, then read just that
  section. Never preload linked guides, checker source or example files.
- Preserve id, band, order, structural slides and frozen content. Use small anchored editor
  patches, not scripted text replacement. Keep helpers local; report shared changes needed.
  Never stage generated captions, edit Rank fields, run `store`, push or open a PR.

## Make one point

1. Address the supplied audience, not the product's assumed users. Keep what is true. Check each
   claim against the delivered evidence and data plan; flag gaps, never invent measurements.
   Everything shipped, even notes and source, is public. Respect host visibility, asset, licensing
   and people rules (`content-rules.md` §Reusable rules); no private details or real identities
   in mascot mode. Use role icons for serious topics.
2. For workflow slides, keep intent and evidence ahead of the thesis. Distinguish mechanism,
   activity, outcome and impact. Give measured values a source, population, window, snapshot,
   baseline, limits and reproducible refresh plan. Causal claims need attributed impact evidence.
   Attach Show evidence to the relevant node (`refresh/evidence.md`). Label a visualization
   **SYNTHETIC** only when it is derived from synthetic data; leave conceptual material unlabelled.
   In the slide list, Notes is `illustrative` only when notes disclose that synthetic data, otherwise omit it.
3. State a finding in a unique heading, never prefixed by the band's title. Plan 2–5 beats, each
   an assertion, supporting evidence ids and a visual. Answer the incoming question, build to
   one Peak, release into the next question. No interaction or audio required to get the point.
4. Explore at least three different concepts across three of 5/7/9/11 stars (clear to ambitious).
   Before choosing a measured slide's concept, record its
   [snapshot or live delivery decision](data-refresh.md#choose-snapshot-or-live-at-design-time)
   in the assigned refresh plan.
   Vary the mechanic, not the paint. On data slides compare three different technique sets or
   compositions against the inventory and neighbours. Fit the task: aligned lengths for comparison,
   time in order for change, countable units for shares. Label directly; never rely on colour alone.
   Explain why the winner beats the runner-up. For detail pick **one** `slide-patterns.md`
   archetype or `data-stories.md` §8 recipe, not a tour of the catalogues.

## Dossier and slide list

Update the delivered dossier, not a new research pass. Use `node "$SKILL_DIR/story/dossier.mjs"`
(`vocab`, `init`, `slide-md "$STORY_FILE"`) or `node "$SKILL_DIR/story/check.mjs" --print-schema`
once for enums, valid starter JSON or a canonical `slides.md` skeleton. Never copy sample facts,
verdicts or scores.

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
  answers with mechanism, example or trade-off. Respond to the previous turn, name the Peak,
  keep caveats, no names or recitation, about 30 words per turn at most.

## Runtime contract

- For a live design, render the complete bundled snapshot first. Opt in with `Slide.liveData` to add
  a separately labelled region after validation, without touching the snapshot or reveal state. Ship the
  reviewed read-only miner with the change, and register it in the authenticated local preview launcher
  outside the served root. If the launcher is shared, return the required query registration to the coordinator.
- Follow the local kit; build DOM/SVG nodes, never markup strings or inline scripts. In
  `deck/<id>.js`, pass `scope: true` on `CracktroDeck.slide` to scope CSS/`@keyframes` and use
  `{ uid, url }` for unique SVG `<defs>` ids. See `arrows.md` §Prefer markers. Use theme tokens,
  one accent and muted context. Dark-band colours auto-remap in light mode; explicit `.light`
  rules and `light-dark()` do not. Check both schemes.
- Prefer `...reveal(el, total, { onStep, describe })` or `...stepper(total, onStep, { describe })`
  so `enter(dir)` (0 forward, `total` back), `onNext`, `onPrev`, `steps()` and `still()` stay in
  sync. `steps()` counts consumable presses (`done < total` while Next consumes). Supply
  `describe` or `#### Steps` for non-text changes; `stepNav: true` when controls keep arrows.
- Use `tick(t)` or `CracktroDeck.now()`, not wall time. Cap cycles with `CracktroDeck.animationLoops()`;
  hold the last frame. Provide deterministic `still()` and suppress step transitions under `.still`
  and `prefers-reduced-motion: reduce`. With `CracktroDeck.reducedMotion()`, `.motion-off` and
  `prefers-reduced-motion`, drop animation, not steps.

## Render and verify

Run from the host root with the brief's paths and a private `TMPDIR`. Run `node --check "$JS_FILE"`
after each JS edit, and regenerate captions locally for preview. For recorded voice, check disk
space (`voice.md` §Disk space), rebuild changed clips (`tts/voice.mjs build --slides "$SLIDE_ID"`),
and run `node "$SKILL_DIR/tts/voice.mjs" check`. Report skips (including exit 2) and blockers;
don't install a voice stack for preview.

```bash
node "$SKILL_DIR/story/check.mjs" --deck "$DECK_DIR" --slides "$SLIDES_FILE" --no-rank "$STORY_FILE"
node "$SKILL_DIR/refresh/evidence.mjs"
node "$SKILL_DIR/verify/slide.mjs" "$SLIDE_ID" --deck "$DECK_DIR" --slides "$SLIDES_FILE" \
  --out "$TMPDIR/shots" --diagnose --signals "$TMPDIR/records.json" --json "$TMPDIR/verify.json"
```

`verify/slide.mjs` starts an ephemeral preview when no URL is given and reuses one browser across
scoped lint, stepped `smoke.mjs`, light/dark `overflow.mjs`, `diagnose.mjs scan --errors`,
light/dark `shoot.mjs` captures and full-motion `rank.mjs signals --ids "$SLIDE_ID"`. Keep logs
and step captures on disk per revision; report counts, exit codes, failing ids, first cause and
paths. Do not open screenshots; inspect one crop only for an ambiguous finding. Use standalone
`walk.mjs`, `diagnose.mjs explain`, `overflow.mjs` or `shoot.mjs` against a running preview only
for isolated debugging. Never commit scratch files.

For a live slide, also use the private authenticated preview to verify the in-place redraw at a
noninitial step. Confirm the bundled rendering remains valid without authentication or when the
query fails, and that exports use bundled values. Return both-state evidence, not the private link.

## Rank and return

Score 0–3: 3 meets the target, 2 decent, 1 weak, 0 absent or wrong. **80/100** needs more than
all 2s. `thesis` (2) finding true when shown; `arc` (2) purposeful ordered steps; `focus` (1.5)
one message, about four new things per step; `encoding` (2) truthful visual carrying meaning;
`evidence` (1.5) verifiable or visibly illustrative, null only without a claim; `voice` (1)
dialogue adds perspective; `memorability` (1) a distinctive moment of insight.

Flags prompt inspection, never deductions: `topic-title` label, `static` no build, `text-heavy`
over 170 words, `bullet-list` list dominates, `unlabelled-numbers` missing provenance,
`illustrative-label-hidden` caveat missing on stage, `captions-read-slide` high overlap,
`unclassified-visual` missing field, `unverified-final` inspect the ended animation before judging.

Give one fresh read-only subagent in this checkout (`cracktro-review` if registered, otherwise
default) only `story-rank.md` §Rubric and §Flags, audience, compact band context, anchors,
full-motion record and exact paths. Have it inspect both final themes and flagged steps together,
return text only (coverage plus `clean`, `blocked` with reason or `{slide,step,theme,defect,suggestedFix}`
findings, separate from scores) and recheck fixes. No image access or delegation? Request a reviewer through
the coordinator; if unavailable, report blocked. Save its `{id,scores,why,fix}` array and run
`node "$SKILL_DIR/story/rank.mjs" total "$SLIDE_ID" --scores "$SCORES_FILE"`.
Revise sub-80 work. Only the coordinator stores scores from the merged deck. Report `rank-total`,
`node-check`, `story-check` (explicitly **no rank gate**), `evidence` (zero panels = skip), `voice`,
`walk`, `smoke`, `overflow`, `diagnose`, `shoot-light`, `shoot-dark` and host checks separately
as pass, skip with reason, or fail. Return outputs as the brief specifies.
