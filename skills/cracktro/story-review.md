---
keywords: editorial review, story tests, rubric, deck pass, narrative quality
---

# Story stage 8: editorial review

Use an independent Editor for `storytelling.md` stage 8 and refreshes rerunning stages 3–7.

- Read dossier, inventories (`story/check.mjs --inventory`, add `--tours FILE` for tours),
  `deck.json`, `slides.md` Visualization and layout `audience` summary and Audience section (or supplied brief).
- Cited claims → check passages; optional [ALCE review](bibliography.md#optional-citation-review).
- Inspect every `.stage` step capture directly (`SKILL.md` Preview loop); missing files block review.
- Return dossier `review` and concrete text changes, no images.
- `review.stage`: before production use `plan` (planned motion `visual` ≤2; ordinary checks allow it). After capture review set `slide` in the same `refresh/<slug>.md` Story block if persisted. `story/check.mjs --publish` requires `slide`.
- `review.reviewer`: fresh → `editor`; else `self` (persisting warns).
- Missing `deck.json` → judge `coherence` against `band.role`; disclose in `notes`.

## Rubric

`review.scores`: 0–3 each. Justify lows in `review.notes`. Publication: no 0; `honesty`, `grounding` ≥2.

| Key | Criterion | 3 means |
|---|---|---|
| `intent` | Intent fidelity | Original purpose and success criteria drive story |
| `mechanism` | Mechanism clarity | Newcomer can explain trigger, actions, writes |
| `grounding` | Empirical grounding | Every fact → ledger id, source, window |
| `significance` | Narrative significance | Meaningful thesis, not fact list |
| `metaphor` | Metaphorical coherence | True mapping clarifies mechanism and outcomes |
| `delight` | Delight | Name memorable image. Even quiet scenes need distinctive composition |
| `visual` | Visual semantics | Informative animation and encoding fit analytical intent (`data-stories.md`, `visual-language.md`) |
| `originality` | Originality | Distinct in deck and visualization inventories or documented continuity |
| `honesty` | Intellectual honesty | Failures, limits, uncertainty and counterevidence that change the takeaway visible on slide |
| `coherence` | Deck coherence | Advances band arc and deck thesis |

## Tests

- **Legible boxes**: inspect every step in light and dark. Text containers have opaque surfaces; no text box is dimmed with `opacity`; SVG labels crossing chart marks have a surface or halo.
- **Audience fit**: can intended readers explain takeaway, mechanism and evidence? Check tone, prerequisites, jargon, code/chart complexity, pacing and relevance. Keep sources, uncertainty and caveats.
- **Skin fit**: require one deck skin fitting story, topic and setting without changing evidence or meaning.
- **Metaphor removal**: without it, require a compelling ledger-backed story or return to stage 3.
- **Metaphor substitution**: fits unrelated workflows unchanged → stage 6. For shared mechanisms highlight differences or record a deliberate band motif in `deck.json`.
- **Simulation**: lever → visible model result, not scripted animation. Separate assumptions/results from observations.
- **Causality**: "because", "led to", "prevented", "saved" require `impact` with `attribution`;
  causal comparisons also need [design justification](statistical-validity.md#what-would-have-happened-instead).
  Otherwise use "after" or remove. Check implied causes too ("so", "as", "since", "once").
- **Statistical claims**: check [findings](statistical-validity.md#record-the-decision)
  even for text-only recommendations. Does the headline survive plausible
  alternatives? If not, show the condition or competing results beside it.
  A rubric score cannot override a contradiction or missing support.
- **Level check**: never promote activity to outcome or outcome to impact.
- **Representativeness**: one artifact → label latest/typical/exceptional; selection rule in notes.
- **Silent read**: steps alone convey thesis without sound or interaction.

Data slides (dossier has `visualization`) add, per `visual-language.md` §9:

- **Analytical claims**: compare each step, headline and speaker notes with
  the supported claim in refresh §6. Use the [reviewer prompt](adx/intent-validation.md#reviewer-prompt)
  after reconstruction. Block contradictions, even if the arithmetic passes.
- **Encoding**: fit intent (position/length before area/angle/colour). Flag truncated bars,
  radius-scaled areas, dual axes, 3D, means without spread, unlabelled synthetic numbers,
  missing baseline/target/n/period/source. Require purposeful motion (context, attention, data)
  and readable end state.
- **Engine fit**: check `visualization.engines` against the [catalog](visualization-engines.md).
  In `encoding`, verify a sample result against the inputs, units, missing values,
  numerical limits, identities after a reverse step, keyboard control and the static reading.
  Check that expensive layouts run off the presentation thread.
- **Diversity**: flag same-band adjacent repeats or deck/tour dominance without `continuity:`. Consider equally accurate alternatives from `concepts[]`. Match Visualization to captures and selected `visual`.
- **Data delivery** (new/reworked measured slides): verify [snapshot or live](data-refresh.md#choose-snapshot-or-live-at-design-time).
  Live → require same-step evidence with and without live region. Separate provenance.
  Keep snapshot visible, unchanged; failure leaves complete bundled view. Export snapshot only.
  Headline and narration must hold.

Record verdicts or missing evidence (including Audience fit, Simulation and Data delivery) in `review.notes`. Record `review.tests` as `{ removal, substitution, causality }` strings (what you checked and the verdict), plus `diversity` and `encoding` for data slides.

## Deck pass

After all slides, read the inventory and `deck.json` in order. Run the [three-level review](adventure.md#review-the-route-not-a-highlight-reel) and request the smallest fix for each:

- repeated metaphor worlds; three structure + layout repeats in a row
- a band without progression, a clear theme, question or payoff (`story-craft.md` §6)
- motifs recurring without new meaning; a deck arc that only ever succeeds
- no product band after the hook (`story-craft.md` §6 Deck arc)
- no solo hook slide right after the title, or one that needs a click, explains instead of grabbing, or overclaims the evidence ([The hook slide](story-craft.md#the-hook-slide))

Inspect inventory: slide encoding → in-band repeats (headers reset) → distinct primary techniques
per tour → deck technique/pattern frequencies and composition/animation spread. Flag monotony
warnings, Visualization mismatches and gaps. Count unclassified slides. Allow deliberate `continuity:`.
