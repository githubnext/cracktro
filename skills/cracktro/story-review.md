# Story stage 8: editorial review

`storytelling.md` stage 8, and every refresh that reran stages 3–7. Run in a fresh context that did not create the concept (Editor role).

- Inputs: the dossier, deck and visualization inventories (`story/check.mjs --inventory`, plus `--tours FILE` when the deck has tours), `deck.json`, the slide's `slides.md` Visualization field, and a `.stage` capture of every step (`SKILL.md` Preview loop).
- Also read the layout's `audience` summary and Audience section (or their delivered brief).
- For cited slides, check claims against the cited passages; optionally run the [ALCE-inspired review](bibliography.md#optional-citation-review).
- Inspect every supplied step directly from accessible files; report missing captures as blocked.
- Output: the dossier `review` object and concrete text change requests, not images.
- `review.stage`: `plan` before production (score `visual` on planned motion, at most 2); `slide` once reviewed on captures. A producer may persist the plan-stage dossier in `refresh/<slug>.md`; the phase-8 Editor updates that same Story block to `slide`. Ordinary checks allow `plan`; `story/check.mjs --publish` requires `slide`.
- `review.reviewer`: `editor` for a fresh context, `self` otherwise (the checker warns on persisted self-reviews).
- Without a `deck.json`, score `coherence` against `band.role` and say so in `notes`.

## Rubric

Score each 0–3 in `review.scores`; justify low scores in `review.notes`. Any 0 blocks publication; `honesty` and `grounding` need at least 2. The checker enforces these.

| Key | Criterion | 3 means |
|---|---|---|
| `intent` | Intent fidelity | The story is about the workflow's original purpose and its success criteria |
| `mechanism` | Mechanism clarity | A newcomer can say what triggers it, what it does and what it writes |
| `grounding` | Empirical grounding | Every factual assertion traces to a ledger id with source and window |
| `significance` | Narrative significance | There is a thesis worth hearing, not a list of facts |
| `metaphor` | Metaphorical coherence | The metaphor clarifies the mechanism and outcomes; no false mapping |
| `delight` | Delight | Name the striking image that makes the point stick. Even a quiet beat needs a distinctive composition, not a reusable template |
| `visual` | Visual semantics | Every animation and encoding carries information and suits the analytical intent (`data-stories.md`, `visual-language.md`) |
| `originality` | Originality | Distinct from the rest of the deck and visualization inventories, or a recorded deliberate continuity |
| `honesty` | Intellectual honesty | Failures, limits, uncertainty and contradicting evidence are on the slide or in its notes |
| `coherence` | Deck coherence | It advances its band arc and supports the wider thesis |

## Tests

- **Legible boxes**: inspect every step in light and dark. Text containers have opaque surfaces; no text box is dimmed with `opacity`; SVG labels crossing chart marks have a surface or halo.
- **Audience fit**: can the layout's primary readers explain takeaway, mechanism and evidence at their recorded level? Check tone, prerequisites, jargon, code/chart complexity, pacing, relevance. Request concrete changes; never remove sources, uncertainty or caveats to simplify.
- **Skin fit**: does the single deck-level skin reinforce the story and suit its topic and known presentation setting? Check that it frames rather than changes the evidence or slide meaning.
- **Metaphor removal**: strip the metaphor. If the remaining story is not interesting and ledger-supported, the metaphor hides a weak thesis: return to stage 3.
- **Metaphor substitution**: if the metaphor fits an unrelated workflow unchanged, return to stage 6. When a sibling workflow shares the mechanism (same issue format, labels), the metaphor must hinge on what differs or become a deliberate band motif in `deck.json`.
- **Simulation**: a planned model's lever drives a visible model result, not a scripted animation; assumptions and simulated results stay distinct from observed evidence.
- **Causality**: every "because", "led to", "prevented" or "saved" about the real workflow has an `impact` entry with `attribution`; otherwise rewrite as "after" or remove. The checker catches common causal verbs; read for implied causality too ("so", "as", "since", "once").
- **Level check**: no activity presented as an outcome, no outcome as impact.
- **Representativeness**: a single artifact (metonymy) is labelled latest, typical or exceptional, with the selection rule in the notes.
- **Silent read**: with sound off and no interaction, the stepped slide alone states the thesis.

Data slides (dossier has `visualization`) add, per `visual-language.md` §9:

- **Encoding**: the primary comparison uses the channel the intent needs (position or length before area, angle or colour). Flag truncated bars, radius-scaled areas, dual axes, 3D, a mean without spread, an unlabelled synthetic number; missing baseline, target, n, period or source; animation without a role (keep context, direct attention, encode data) or without a readable end state.
- **Diversity**: is the primary technique repeated next door in the band, or dominating the deck or a tour, without `continuity:`? Would another concept in `concepts[]` communicate as well? Never request novelty that weakens accuracy. The Visualization field must match the captures and the selected concept's `visual`.
- **Data delivery** (new or reworked measured slides): check the [snapshot or live decision](data-refresh.md#choose-snapshot-or-live-at-design-time). For live slides require evidence of snapshot alone and snapshot plus live at the same reveal step; live provenance is distinct; the snapshot stays visible and unchanged; failures leave a complete bundled view; exports use only the snapshot; the pinned headline and narration still hold.

Record verdicts or missing evidence (including Audience fit, Simulation and Data delivery) in `review.notes`. Record `review.tests` as `{ removal, substitution, causality }` strings (what you checked and the verdict), plus `diversity` and `encoding` for data slides.

## Deck pass

After all slides, read the inventory and `deck.json` in order. Run the [three-level review](adventure.md#review-the-route-not-a-highlight-reel) and request the smallest fix for each:

- repeated metaphor worlds; three structure + layout repeats in a row
- a band without progression, a clear theme, question or payoff (`story-craft.md` §6)
- motifs recurring without new meaning; a deck arc that only ever succeeds
- no product band after the hook (`story-craft.md` §6 Deck arc)
- no solo hook slide right after the title, or one that needs a click, explains instead of grabbing, or overclaims the evidence ([The hook slide](story-craft.md#the-hook-slide))

Then read the visualization inventory at four levels: slide (encoding), neighbours within each band (repetition pairs and runs; a band header breaks them), tours (distinct primary techniques per tour) and deck (technique and narrative-pattern frequencies, composition and animation spread). Flag checker-warned monotony, Visualization fields that contradict the slide and coverage gaps; report how many slides were unclassified. Deliberate repetition with `continuity:` is not a defect.
