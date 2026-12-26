---
keywords: delight, eleven-star, simulation fit, visualization concepts, story design
---

# Story stage 6: design for delight

After skin, thesis and beats (`storytelling.md` stage 6): record ≥3 `concepts[]`, selected `metaphor` and data-slide `visualization`.

## Simulation fit

Compare [band-level opportunities](adventure.md). Score surprise and originality by discovery,
including deliberate continuity. Stars indicate ambition only. Start at 11; retain the boldest feasible idea.

- Before scoring each metaphor: what can audience change or advance? What should they predict?
- Evolving process (queues, retries, feedback, thresholds) or computed what-if beats fixed reveal →
  include a simulation-backed concept vs simpler alternative. Fixed beats → steps; known results →
  baked data; decoration → CSS.
- `concepts[].mechanics`: initial state, one meaningful lever, observable consequence, assumptions.
- Mechanism + observable → [metaphor catalog](metaphors/catalog.md), recognizable world with
  runnable recipe ([metaphor pass](metaphors.md#metaphor-pass)).
- Cause + observable → [model catalog](simulator-catalog.md#model-catalog). Configure matching worker before new model.
- Evolving state, feedback, accumulation, delayed effects, nonlinear responses
  or competing equilibria → compare a [dynamical systems recipe](dynamics/recipes.md)
  with a time plot. In `concepts[].mechanics`, name the state, supported
  intervention, predicted response and observation that would falsify it.
  With observations alone, change the view or window, not the underlying law.
- Wins → build the simulation in stage 7 per [guide](simulation/SKILL.md).
  Lever/observable → `metaphor.mapping[]`; prediction/reveal → `interaction` or `revelation`
  in `metaphor.mechanics[]`. Show consequence via steps without audience input.
- Declare faithful or illustrative. Separate simulated outputs from measurements. Possible mechanism ≠ cause.

## Eleven-star exploration

Airbnb's eleven-star exercise (Chesky 2017, `story-craft.md` References): imagine past feasibility, then work backward.

| `stars` | Concept | Ask |
|---|---|---|
| 5 | Clear, informative, evidence-backed slide | Would an assertion-evidence slide with one chart already tell the thesis? |
| 7 | An unexpected metaphor that makes the mechanism intuitive and memorable | What world already behaves like this workflow? |
| 9 | An interactive or animated experience in which the audience discovers the story | What could the audience do, uncover or predict? |
| 11 | Unconstrained: ignore slides altogether | If this were an exhibit, a game or a performance, what would it be? |

- ≥3 concepts, ≥3 star levels, distinct worlds (5-star may use `"none"`).
- Work backward from 9 and 11 to existing `runtime.js`/`deck.js` features (canvas, SVG flows,
  steps, `evidence`, explorers, micro-simulators, sound, `ink`). No new runtime dependency.
- Reader input → [choose action and visible consequence](interaction-design.md) before scoring.
- Each concept: `{ stars, name, metaphor, mechanics, scores, selected }`. Score 0–3:

| Score key | Question |
|---|---|
| `intent` | Does it keep the workflow's purpose at the centre? |
| `mapping` | Is every metaphorical element true of the mechanism and outcome? |
| `evidence` | Do the ledger's numbers live inside the concept, not beside it? |
| `surprise` | Will the audience remember the moment of understanding? |
| `comprehension` | Can a newcomer follow it without the metaphor explained? |
| `originality` | Is it distinct from every other slide in the deck inventory? |
| `feasibility` | Can it be built with existing runtime features at 60 fps (`perf.md`)? |

- Interchangeable thumbnail → reject. Exaggerate staging (scale, silhouette, colour,
  state change), never measurements. Select most striking accurate, accessible, feasible
  no-zero concept (`selected: true`). `rationale`: signature image and runner-up.

## Data slides: visualization concepts

When numbers carry the thesis, follow layout `visualization` (`visual-language.md` §6).
Fill dossier `visualization` and each concept's `visual` (`storytelling.md` Dossier).

- Measured → [choose snapshot or live](data-refresh.md#choose-snapshot-or-live-at-design-time)
  in refresh plan, not dossier. Live → sketch complete bundled view before optional live region.
  Changing values must preserve meaning, labels and reveal order.

1. **Evidence and takeaway.** `takeaway`: the sentence the audience leaves with, true to the ledger; `audience`: who reads it and what they already know.
2. **Intent and data.** `intent[]`: analytical intents, primary first (`visual-language.md` §1); `data`: n, type (counts, durations, categories, series), range, period, uncertainty, measured or illustrative.
3. **Visual narrative.** `patterns[]`: how visual states unfold (§2), serving `narrative.patterns`.
4. **Three materially different concepts.** ≥3 `concepts[]` with `visual: { techniques[], composition, animation, scores }`. Vary technique sets or compositions (§3–4), not styling or easing.
   Screen the [engine catalog](visualization-engines.md) against the question and available data.
   In `visualization.engines`, list relevant IDs in `considered` and explain in `reason` which
   computation helps or why a simpler encoding wins. Compare against a direct reading.
   Reuse layout and statistics before writing deck-specific algorithms.
5. **Inventory and neighbours.** Record `story/check.mjs --visuals` findings (`--tours` for tours) and same-band Visualization fields in `inventory`. Stop at band headers. Unclassified means unknown.
6. **Evaluate.** Score `visual.scores` 0–3:

   | Key | Question |
   |---|---|
   | `perception` | Does the primary comparison use a high-ranked channel (position, length) for the intent? |
   | `accuracy` | Are scales, baselines, areas and uncertainty honest (`data-stories.md` §5)? |
   | `memorability` | Is there one meaningful, data-tied image the audience will recall? |
   | `accessibility` | Colour-blind safe, labelled, readable at a glance, a static end state? |
   | `originality` | Does it differ from its band neighbours, tours and frequent inventory techniques (unless continuity is the point)? |
   | `performance` | Can the runtime draw it in SVG or canvas at 60 fps with no new dependency (`perf.md`)? Large networks use the bundled graph library (`graph.md`), not a new one. |

7. **Select and record.** Require no 0 and `accuracy` ≥2; break ties per layout (`visual-language.md` §6). In `rationale` explain why the named runner-up lost. Allow repetition for accuracy, comparison or band continuity (`continuity:` in Visualization). Never mislead for novelty.

After stage 7 → shipped encoding in canonical `slides.md` `#### Visualization`, never copied into dossier.

## Metaphor through mechanics

`metaphor`: `{ world, mapping[], mechanics[] }`.

- Set `metaphor.world` to the selected `metaphor` verbatim (`"none"` for plain assertion-evidence).
- `mapping[]`: ≥3 ledger-backed `{ source, target }` pairs from workflow (trigger, agent,
  safe output, human gate, failure, outcome measure) to world.
- `mechanics[]`: describe behaviour changes in ≥2 of `composition`, `typography`, `animation`, `transition`, `visualization`, `interaction`, `revelation`, `pacing`, `evidence`, `audio`. Title or illustration alone fails.
- Run removal and substitution tests (`story-review.md` Tests). Either fails → reject. Editor reruns.

## Illustrative directions (not templates)

Derive from intent and evidence; never reuse as catalog.

- Technical-debt remediation as archaeology: each step excavates a stratum (decision) and shows what was removed or repaired.
- Flaky-test investigation as a detective story: clues, suspects, the verified culprit.
- Documentation maintenance as a garden: growth, pruning, neglected beds, measured coverage.
- Security auditing as a lighthouse: observed threats, blind spots, remaining exposure; never invented prevented incidents.
- Dependency maintenance as air traffic control: concurrent updates, constraints, conflicts, landings.
- Accessibility improvement as removing barriers: real violations, each lifted by its fix.
