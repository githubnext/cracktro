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
   Attach Show evidence to the relevant node (`refresh/evidence.md`). Mark synthetic material
   **ILLUSTRATIVE** visibly and in dialogue; in the slide list Notes is `illustrative` or omitted.
3. State a finding in a unique heading, never prefixed by the band's title. Plan 2–5 beats, each
   an assertion, supporting evidence ids and a visual. Answer the incoming question, build to
   one Peak, release into the next question. No interaction or audio required to get the point.
4. Explore at least three different concepts across three of 5/7/9/11 stars (clear to ambitious).
   Vary the mechanic, not the paint. On data slides compare three different technique sets or
   compositions against the inventory and neighbours. Fit the task: aligned lengths for comparison,
   time in order for change, countable units for shares. Label directly; never rely on colour alone.
   Explain why the winner beats the runner-up. For detail pick **one** `slide-patterns.md`
   archetype or `data-stories.md` §8 recipe, not a tour of the catalogues.

## Dossier and slide list

Update the delivered dossier, not a new research pass. For exact enums, score keys and a filled,
valid **synthetic** example, use `node "$SKILL_DIR/story/check.mjs" --print-schema` once if needed.
Its `dossier` lists allowed values, `visualization` the canonical slide-list vocabulary. Filter
to the missing key when possible. Never copy sample facts, verdicts or scores.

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

- Follow the local kit; build DOM/SVG nodes, never markup strings or inline scripts. Scope CSS
  and SVG ids. For connectors see `arrows.md` §Prefer markers. Use theme tokens, one accent and
  muted context. Dark-band colours auto-remap
  in light mode; explicit `.light` rules and `light-dark()` values do not. Check both schemes.
- `enter(dir)` resets all state (forward step 0, backward last). `onNext`/`onPrev` return true
  only for consumed presses. `steps()` returns `[done,total]`, counting presses, not elements;
  `done < total` exactly while Next consumes. Supply `describe(step,total,direction)` or `#### Steps`
  for changes not conveyed by new text. Use `stepNav: true` when focused controls keep the arrows.
- Use `tick(t)` or `CracktroDeck.now()`, not wall time. Cap cycles with `CracktroDeck.animationLoops()`;
  hold the last frame. Provide synchronous deterministic `still()` for export, especially with
  `tick`. With `CracktroDeck.reducedMotion()`, `.motion-off` and `prefers-reduced-motion`, drop
  animation, not steps: paint each step instantly. See `mechanics.md` §Navigation and steps or
  §Transitions and slide lifecycle only for gaps.

## Render and verify

Run from the host root with the brief's paths. Use a private scratch directory as `TMPDIR`.
After each JS edit run `node --check "$JS_FILE"`.
Regenerate captions locally for preview using the host command. For recorded voice, check disk
space before generation (`voice.md` §Disk space); check sync, explicitly rebuild changed clips
with the trusted host environment (`tts/voice.mjs build --slides "$SLIDE_ID"`), check again
(`node "$SKILL_DIR/tts/voice.mjs" check`). Include the clip and index together. Report skips,
including exit 2, and blockers; don't install a voice stack for preview.

```bash
node "$SKILL_DIR/build/cli.mjs" --lint --deck "$DECK_DIR" --slides "$SLIDES_FILE"
node "$SKILL_DIR/story/check.mjs" --deck "$DECK_DIR" --slides "$SLIDES_FILE" --no-rank "$STORY_FILE"
node "$SKILL_DIR/refresh/evidence.mjs"
node "$SKILL_DIR/serve.mjs" --port 0
```

Start the server asynchronously; use its printed deck URL as `PREVIEW_URL`. Check console and
network failures. Walk all steps, including back, and confirm the id. Keep logs and all step
captures on disk per revision. Report counts, exit codes, failing ids, first cause and paths.
Do not open screenshots; inspect one targeted crop only to resolve an ambiguous finding.

```bash
node "$SKILL_DIR/verify/walk.mjs" "$PREVIEW_URL" "$SLIDE_ID"
node "$SKILL_DIR/verify/smoke.mjs" "$PREVIEW_URL"
node "$SKILL_DIR/verify/overflow.mjs" "$PREVIEW_URL" "$SLIDE_ID" --json "$TMPDIR/overflow.json"
node "$SKILL_DIR/verify/diagnose.mjs" "$PREVIEW_URL" scan "$SLIDE_ID" --errors
node "$SKILL_DIR/verify/shoot.mjs" "$PREVIEW_URL" "$SLIDE_ID" --theme light --out "$TMPDIR/shoot-light"
node "$SKILL_DIR/verify/shoot.mjs" "$PREVIEW_URL" "$SLIDE_ID" --theme dark --out "$TMPDIR/shoot-dark"
```

For full-motion review run `node "$SKILL_DIR/story/rank.mjs" signals --url "$PREVIEW_URL" --out "$TMPDIR/records.json"`.
Read only this id's record. Stop the server after review; never commit scratch files.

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
