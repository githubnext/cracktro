---
keywords: story craft, narrative structure, literary techniques, storytelling, discovery
---

# Story craft: narrative discovery, literary techniques and presentation research

Stages 3–4 and composition: fit techniques to evidence and audience. Never force or name devices on slides.

Check supplied `strategies` [addons](addons.md) against ledger prerequisites before choosing beats.
Sniff once for standalone work. Use only existing dossier fields and supported patterns.

## 1. Discover the story (stage 3)

Match `intent` to `evidence[]` → `narrative.patterns`, strongest first:

| Pattern | Evidence that supports it | Do not claim it when |
|---|---|---|
| `transformation` | a before/after on the intent's own measure | only activity changed |
| `accumulation` | many small outcomes summed over a window | the sum counts touches, not distinct things |
| `discovery` | a finding nobody had recorded before (issue, report, alert) | the finding was already tracked |
| `struggle` | recurring failure clusters, rejected PRs, expired tasks | one transient failure |
| `breakthrough` | a dated change after which the trajectory differs | the change and the shift are unrelated in time |
| `prevention` | a blocked or caught case that is observable (rejected unsafe output, failing check before merge) | it would require counting incidents that did not happen |
| `evolution` | intent, prompt, outputs or template changed and results followed | changes are cosmetic |
| `irony` | outcome differs from what the intent expected | the expectation is yours, not the workflow's |
| `trade-off` | an improvement with a measured cost (AIC, noise, review load) | the cost is assumed |
| `unfinished` | the intent is not yet met and the data shows the gap | you need a happy ending |

- Story patterns now; visual sequence at stage 6 (`visual-language.md` §2).
- Never invent tension, success or causality. Time correlation → "after". "Because" requires `impact` with `attribution`.
- **Thesis** (`narrative.thesis`): one sentence ≤220 characters. State the strongest ledger-backed insight a maintainer could learn.
- **Limits** (`narrative.limits[]`): show failures, uncertainty, counterevidence. Never empty.

## 2. Narrative structure (stage 4, `narrative.structure`)

| Id | Technique | Use when |
|---|---|---|
| `aristotelian` | Plot: events joined by because/therefore, not "and then" (Aristotle, Poetics) | causal links are in the ledger |
| `reversal` | Peripeteia: the trajectory turns against expectation | a dated turning point exists |
| `recognition` | Anagnorisis: a reveal changes what the audience thought was happening | a hidden variable explains the outcome |
| `tension` | Gap between the workflow's ambition and observed reality (Duarte) | outcome falls short or overshoots intent |
| `labov` | Orientation, complicating action, evaluation, result, coda (Labov and Waletzky) | one concrete episode carries the story |
| `in-medias-res` | Open on the most striking outcome, then reveal its origin | one outcome is vivid and verified |
| `nonlinear` | Reconstruct the sequence from its consequences | effects are visible before causes |
| `parallel` | Two workflows, periods, strategies or cohorts side by side | a fair comparison exists |

### Comparing results

State the question. Align measure, units, cohort, denominator, window and baseline. Label remaining
differences, sample sizes and available uncertainty; distinguish absolute from relative change.
For unlike cases explain limits or narrow the claim, never rank. Before/after needs attribution
to support causality.

Keep labels and baseline stable:

- Inspect differences: share a scale. `CracktroDeck.compare(el, { sides, extra })` steps focus
  across 2–4 visible states; `extra` reserves trailing beats for the deck.
- Follow one changing object: stage `reveal` or `layer`/`data-phase` transitions.

## 3. Devices (`narrative.techniques`)

| Id | Device | Guardrail |
|---|---|---|
| `extended-metaphor` | One coherent metaphorical world maps mechanism and outcomes (`story-delight.md`) | every mapping is true of the mechanism |
| `personification` | Processes get roles or habits | no unsupported agency, intent or emotion |
| `juxtaposition` | Contrasting evidence side by side | same units, same window |
| `foreshadowing` | An early clue pays off later in the slide or band | the payoff is shown |
| `motif` | A recurring visual or phrase across slides (`deck.json` `motifs`) | it carries meaning each time |
| `callback` | Revisit an earlier idea with new understanding | the audience saw the original |
| `defamiliarization` | A familiar process from an unexpected angle | it clarifies, not obscures |
| `irony` | Show the gap between expectation and result | the expectation is documented |
| `metonymy` | One artifact (a PR, an issue) stands for the process | label it "representative" or "latest"; say how it was chosen |
| `specificity` | Concrete episodes, files and consequences over abstractions | public, no people |

## 4. Presentation and visual storytelling research

- **Assertion-evidence** (Alley): `narrative.beats[]` → full-sentence claim, visual proof, ledger ids.
  Headline = thesis or first beat. Kicker = searchable feature (`data-stories.md` "Kicker names the feature").
  No topic labels ("Results"), text walls or metric dumps.
- **What is / what could be** (Duarte, Resonate): alternate reality and goal.
  Problem → ambition → achieved outcome. Ground every point and ending.
- **Narrative visualization** (Segel and Heer): choose genre (annotated chart, timeline, small
  multiples, before/after, drill-down). Martini glass: presenter steps alone tell story; final step →
  optional `interaction` (Show evidence, hover, explorer, timeline scrubbing).
- **History and team:** `aw.history` milestones, `aw.activity` synced daily series, `aw.crew`
  role/engine clusters per `slide-patterns.md` "Stepped timeline and crew clusters".
  Compressed gaps ≠ linear scale. Concurrent trend ≠ cause. Never imply unmeasured ownership,
  contributions or headcount via groups or weights.
- `layout`: `"<archetype>: detail"` from `slide-patterns.md` Archetypes, `Concept manifesto`,
  `Guide board` or `custom: <structure name>`. Bare `custom` fails. Check repeated structure/layout
  pairs and in-band layouts including custom names.
- Chart recipes, encoding and uncertainty: `data-stories.md`. Archetypes and step engines: `slide-patterns.md`.

## 5. Beats

- `narrative.beats[]`: 2–5 `{ assertion, evidence: [ids], visual }` in step order. True at reveal.
- Final beat → significance and intent (Labov's coda). `slides.md` Captions narrate beats, not just metaphor.
- Evolving mechanism/what-if → `visual`: audience lever and prediction. Defer metaphor/model
  to stage 6 ([Simulation fit](story-delight.md#simulation-fit)).

## 6. Band and deck composition

Plan [adventure](adventure.md) before scenes; repeat after integration.
Stage 7: check band answer and deck progress. Escalation optional.

- **Band theme** (`deck.json` `bands[].arc`): name one theme in a two- or three-word header. Record the shared dramatic question and the last slide's answer.
- **Band size**: split when the question changes; merge redundant detours. No fixed count.
  - Header-less solo slides (title, hook, inspiration interlude, standalone finale) are punctuation, not bands: mark them `solo: true` in `deck.json`.
  - List every main-line slide in `bands[].slides`, dossier or not.
- **Band shape**: choose from the intended discovery and record each slide's role in `band.role`. Optional dramatic examples, not size or peak requirements:

  | Slides | Shape | Roles in order |
  |---|---|---|
  | 3 | Setup, turn, payoff (Aristotle's whole; rule of three) | Establisher, Peak, Release |
  | 4 | Kishōtenketsu: introduction, development, twist, reconciliation (no conflict needed) | Establisher, build, Peak (the twist), Release |
  | 5 | Freytag: exposition, rising action, climax, falling action, resolution | Establisher, build, Peak, build, Release |
  | 6–7 | Escalation: each build adds one new idea; a midpoint reversal raises the stakes before the Peak | Establisher, builds, reversal, Peak, Release |

- **Band arc** (`deck.json` `bands[].arc`): pipeline, contrast, pair or escalation.
  Record `bands[].transitions` (held comparison or spoken question). Open fresh; recall relevant insight.
- **Deck arc** (`deck.json` `thesis`): the repository's adoption of agentic engineering (Actions-only: how the repo verifies and ships, `github-actions.md` §5).
  - Title → solo [hook](#the-hook-slide) → mandatory product band: product, users, headline
    features in action (`default-deck-arc.md` deck skeleton step 3).
  - Vary demand; distinguish measured "what is" from hypothetical "what could be".
  - Close with an honest `unfinished` coda and a callback to the opening.
- **Motifs** (`deck.json` `motifs`): two or three recurring elements showing progress or a new view.

### The hook slide

Draft last, after thesis and arc. Place immediately after the title, before the product band.

- Solo, header-less group (`group: "hook"`, `solo: true` in `deck.json`). No preceding agenda or kicker stack.
- One headline (about ten words or fewer) and dominant visual. Legible on arrival without motion, click, step or scroll.
- Open with genuine tension. Defer the explanation to later bands; call back in the finale.
- Cite measured claims from the ledger. Reject overclaims, undelivered promises, unrelated shock and unfamiliar workflow names, jargon or acronyms.
- Draft ≥3 hooks (number, question, contrast or live moment). Choose one a newcomer can repeat after seven seconds. Caption in `slides.md` with the presenter's line.

### Band entry and exit surveys

Evidence could change decision → silent prediction after header; revisit before close.
Follow [Survey design](survey-design.md) for timing, wording, room-free delivery,
worked pair and [references](survey-design.md#references).

<!-- instruction-prefix-end -->

## References

Agent-facing; slides follow the `content-rules.md` URL allowlist.

- Aristotle. *Poetics*. https://classics.mit.edu/Aristotle/poetics.1.1.html (`aristotelian`, `reversal`, `recognition`: plot as a causal chain; causal links must come from the ledger)
- Labov, W. and Waletzky, J. (1967). *Narrative Analysis: Oral Versions of Personal Experience*. https://doi.org/10.1017/9781009208932.008 (`labov`, beat order, coda)
- Duarte, N. (2010). *Resonate*. https://www.resonatebook.com/chapter-2/ (`tension`, what is / what could be, deck pacing)
- Segel, E. and Heer, J. (2010). Narrative Visualization: Telling Stories with Data. *IEEE TVCG*. https://doi.org/10.1109/TVCG.2010.179 · https://idl.uw.edu/papers/narrative (genres, martini glass, `interaction`)
- Alley, M. (2013). *The Craft of Scientific Presentations*. https://doi.org/10.1007/978-1-4419-8279-7 (assertion-evidence beats)
- McKee, R. (1997). *Story*. ReganBooks. (band as a sequence of two to five scenes culminating in greater impact)
- Gulino, P. J. (2004). *Screenwriting: The Sequence Approach*. Continuum. (band theme: a mini-movie with its own dramatic question)
- Freytag, G. (1863). *Die Technik des Dramas*. (five-slide shape)
- Miller, G. A. (1956). The Magical Number Seven, Plus or Minus Two. *Psychological Review* 63(2). https://doi.org/10.1037/h0043158 (upper bound of seven)
- Cowan, N. (2001). The magical number 4 in short-term memory. *Behavioral and Brain Sciences* 24(1). https://doi.org/10.1017/S0140525X01003922 (four-or-five sweet spot)
- Minto, B. (2009). *The Pyramid Principle* (3rd ed.). Pearson. (groups of three to five under one governing thought)
- Chesky, B. (2017). Do Things That Don't Scale. *Masters of Scale*. https://mastersofscale.com/brian-chesky/ (eleven-star exercise in `story-delight.md`)
