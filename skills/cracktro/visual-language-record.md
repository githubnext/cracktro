---
keywords: visualization preference, creative direction, slide field order, Reading, Visualization, review
---

# Visualization preference, record, field and review

Use [visualization pattern language](visual-language.md) layers, evidence tags
and §1–§5 ids for the dossier `visualization` record, `#### Visualization`
slide field, inventory and review.

## 6. Visualization preference

Set `visualization` in `.github/cracktro.md` front matter (`setup-layout.md` §5).
Omission defaults to `editorial`; unlisted values fail the build (`build/layout.js`).
Enforce `data-stories.md` honesty and accessibility rules in every mode.

| Mode | Emphasis | Concept range at stage 6 | Repetition warning | Dominance warning |
|---|---|---|---|---|
| `analytical` | quantitative precision and readability | conventional techniques favoured; one concept may be the plain precise chart | 3 adjacent slides with the same primary technique | one primary technique on more than 50% of slides |
| `editorial` (default) | clarity, memorability, storytelling and variety together | at least one concept beyond the §1 first options | 2 adjacent slides | more than 34% |
| `experimental` | original visual metaphors, bespoke SVG, data comics, cinematic transitions | at least one `custom:` technique, `data-comic` or `panels` concept | 2 adjacent slides | more than 25% |

- Dominance is judged only with at least 6 non-header slides that record a primary technique.
- Adjacent means within a band: a band header or unclassified slide breaks a run; repeats never chain across
  bands. `continuity:` on the later slide silences the repetition warning.
- Tours warn when 4 or more of their slides with a primary technique use fewer than half as many distinct
  primary techniques. Tour adjacency follows the tour's list; an unknown slide id breaks a run.
- All of these are soft warnings that never fail a check.
- Every content slide should carry `Visualization` metadata with at least `slide-type` and `composition`
  (classified or partial). Without metadata the default inventory also warns on three adjacent unclassified
  slides, so repeated text card grids cannot hide behind the opt-in `--visuals` check.
- Tie-breaks on §7 scores: `analytical` by `perception` then `accuracy`; `editorial` by total; `experimental` by
  `originality` and `memorability`, provided `accuracy` ≥ 2.

## 7. Creative direction record

Record the [spatial decision](cracktro3d-storytelling.md#record-the-decision)
alongside `visualization`. If `scene3D` wins, the selected visual and slide must
share a standard [3D technique](cracktro3d-recipes.md) and `staged-transition`.

At stage 6 (`story-delight.md` "Data slides: visualization concepts") a substantive data slide's dossier adds
`visualization` and gives each concept a `visual`. `story/check.mjs` validates them and only warns on a measured
dossier without `visualization`, so older dossiers pass until reworked.

```json
"visualization": {
  "takeaway": "Most PRs from this workflow merge within a day; a long tail waits on review.",
  "audience": "maintainers deciding whether to automate review",
  "data": "merge times for 180 PRs over 90 days; one measure, heavy tail",
  "intent": ["distribution", "comparison"],
  "patterns": ["anomaly", "contextualization"],
  "engines": { "considered": ["plot"], "reason": "Plot beeswarm retains each PR; use ECDF instead if coincident times crowd the swarm." },
  "inventory": "beeswarm unused in the deck; neighbours use bar-chart and timeline"
},
"concepts": [
  { "...": "...", "visual": { "techniques": ["beeswarm"], "composition": "single", "animation": "progressive-reveal",
    "scores": { "perception": 3, "accuracy": 3, "memorability": 2, "accessibility": 2, "originality": 2, "performance": 3 } } }
]
```

- `intent` uses §1 ids, `patterns` §2, `visual.techniques` §3 or `custom:<name>`, `composition` and `animation` §4.
- `engines.considered` lists distinct [catalog IDs](visualization-engines.md), not script names.
  `reason` explains the analytical fit or rejection. Considering an engine does not
  install it or count as a different concept. Keep this decision out of the slide field.
- At least three concepts carry `visual`, with at least three distinct signatures (sorted techniques plus
  composition). Animation, colour or skin alone do not make a concept different.
- Scores 0–3: `perception` (§1 channel fit), `accuracy` (no distortion, context present), `memorability`,
  `accessibility` (`data-stories.md` §7), `originality` (vs the inventory and neighbours), `performance`
  (`perf.md`). The selected concept has no 0 and `accuracy` ≥ 2.
- `inventory` records what you read in the visualization inventory: techniques the deck and neighbours already
  use, and any intended `continuity:`.
- The dossier keeps alternatives and rationale; the shipped encoding lives only in the slide's
  `#### Visualization` field (§8). The checker warns when the selected `visual` disagrees with it.
- `review.tests.diversity` and `review.tests.encoding` are required when `visualization` is present (§9).

## 8. Slide field and inventory

The optional `#### Visualization` field records what the slide draws. When
present, fields follow this order: Captions → Steps → Reading → Learning →
Visualization → Bibliography → Evidence → Rank.

```markdown
#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: accumulation
techniques: unit-chart, small-multiples
composition: sequential
animation: progressive-reveal
devices: annotation, direct-labels
continuity: shares the unit grid with the previous slide so the counts compare
```

- `slide-type` is one of `data`, `diagram`, `concept`, `guide`, `code`, `header`, `title`, `definition`. Other keys are comma
  lists, primary first. `techniques`, `composition` and `animation` also accept `custom:<kebab-name>`.
- Completeness: `header`, `title` and `definition` need only `slide-type`; `diagram`, `concept`, `guide` and `code` also need
  `techniques`, `composition` and `animation`; `data` also needs `analytical-intent` and `narrative-pattern`.
  Missing required keys → `partial`; no field → `unclassified`.
- Unknown keys or ids fail the parse with a line number. The field is agent-only: it adds a `[viz: …]` tag to
  the agent-guide slide index and is never published in JSON-LD, captions or the deck.
- Write it when you add or change a data slide (stage 7). Never guess metadata for slides you did not inspect.

```bash
node .github/skills/cracktro/story/check.mjs --visuals                       # visualization inventory of the layout's slides
node .github/skills/cracktro/story/check.mjs --visuals --tours tours.json --mode experimental --json
node .github/skills/cracktro/story/check.mjs --inventory "$TMPDIR/stories"   # dossier inventory plus visualization inventory
```

- `--slides FILE` reads another slides file; `--mode` overrides the layout preference; `--tours FILE` reads
  `{ "<tour>": ["<id>", ...] }`, exported from a running deck's console with
  `copy(JSON.stringify(Object.fromEntries(CracktroDeck.deck().tours().map(t => [t, CracktroDeck.deck().tourSlides(t)]))))`.
- The report lists coverage (classified, partial, unclassified); technique, narrative-pattern, composition,
  animation and device frequencies with example ids; diversity per key; adjacent repetition and runs; tour
  diversity; ids with no example among slides that record that key (with the unknown count); and warnings.
- **Missing metadata is unknown, never absence.** Frequencies and "no example" lists cover classified and
  partial slides only. Search the deck (`slides.md` Summaries, then `deck.js` markers) before claiming a
  technique is new.

## 9. Review tests

Compare [scene fingerprints](art-direction.md) across adjacent substantive slides
and within each band. Record a named continuity reason for deliberate callbacks.
Use the overlays to investigate warnings, not to award an aesthetic score.

`story-review.md` runs these on data slides and records them in `review.tests.encoding` and
`review.tests.diversity`.

Encoding:

- Primary comparison → shared-scale position or length except rough shares/patterns (§1).
- Zero-based bars; scale area, not radius. No dual axes or perspective charts.
  Show spread with mean. Label synthetic numbers (`data-stories.md` §5).
- Include baseline/target, n, period, source. Big numbers → add perspective.
- Require motion role (§4) and readable end state. Cut unnecessary movement.
- Match `#### Visualization` to captures and dossier's selected `visual`.

Diversity:

- Slide: ≥3 materially different concepts (§7). Choose for takeaway.
- Neighbours: repeated primary technique, composition or narrative pattern → require `continuity:`.
- Tours: vary techniques.
- Deck: avoid dominant techniques/patterns (§6 thresholds). Vary encoding per intent.

Repetition is a soft penalty. Keep and record deliberate repetition that supports comparison (a shared scale
across a band) or continuity (a recurring motif). Never request a less accurate encoding for variety.
