# Story stage 5: design for delight

Load from `storytelling.md` stage 5, after the thesis and beats exist. Output: `concepts[]` (at least three)
and the selected `metaphor`; for data slides also `visualization` (Data slides below). Delight is unexpected
understanding, not decorative animation.

## Simulation fit

Screen each metaphor before scoring. Ask what the audience could change or advance, and what consequence
they should be able to predict. If an evolving process (queues, retries, feedback, thresholds) or a computed
what-if would explain a beat better than a fixed reveal, include a simulation-backed concept and compare it
with a simpler alternative. Use slide steps for fixed beats, baked data for known results and CSS for
decorative motion.

For that concept, record the starting state, one meaningful lever, the observable consequence and the
model's assumptions in `concepts[].mechanics`. Search the [model catalog](simulator-catalog.md#model-catalog) by
cause and observable; configure a matching worker before considering a new model. For example, in a factory
metaphor for CI and review, ask where work will queue if CI capacity doubles. Change capacity and show
both queue lengths from the pipeline model rather than scripting where the jobs pile up.

If that concept wins, build the simulation in stage 6 using the [simulation slide guide](simulation/SKILL.md).
Map the lever and observable to the workflow in `metaphor.mapping[]` and record the prediction and reveal
as `interaction` or `revelation` in `metaphor.mechanics[]`. The normal slide steps must show the consequence
without requiring audience input.
Say whether the model is faithful or illustrative, and keep model outputs distinct from measured evidence:
showing a possible mechanism does not establish that it caused the observed outcome.

## Eleven-star exploration

Adapted from Airbnb's eleven-star experience exercise (Chesky 2017, `story-craft.md` References): imagine
past feasibility, then work backward to what the runtime can do.

| `stars` | Concept | Ask |
|---|---|---|
| 5 | Clear, informative, evidence-backed slide | Would an assertion-evidence slide with one chart already tell the thesis? |
| 7 | An unexpected metaphor that makes the mechanism intuitive and memorable | What world already behaves like this workflow? |
| 9 | An interactive or animated experience in which the audience discovers the story | What could the audience do, uncover or predict? |
| 11 | Unconstrained: ignore slides altogether | If this were an exhibit, a game or a performance, what would it be? |

Write at least three concepts with distinct metaphor worlds (the 5-star one may be `"none"`), covering at
least three star levels. Then work backward from the 9 and 11 to features `runtime.js` and `deck.js` already
support (canvas, SVG flows, steps, `evidence`, explorer patterns, micro-simulators, sound, `ink`); keep the
selected concept within them. No new runtime dependency.

If a concept depends on reader input, use [interaction design](interaction-design.md) to choose the action
and its visible consequence before scoring it against the noninteractive alternatives.

Each concept: `{ stars, name, metaphor, mechanics, scores, selected }`. Score 0–3 on:

| Score key | Question |
|---|---|
| `intent` | Does it keep the workflow's purpose at the centre? |
| `mapping` | Is every metaphorical element true of the mechanism and outcome? |
| `evidence` | Do the ledger's numbers live inside the concept, not beside it? |
| `surprise` | Will the audience remember the moment of understanding? |
| `comprehension` | Can a newcomer follow it without the metaphor explained? |
| `originality` | Is it distinct from every other slide in the deck inventory? |
| `feasibility` | Can it be built with existing runtime features at 60 fps (`perf.md`)? |

Select exactly one (`selected: true`), usually the highest total without any 0; say in `rationale` why it beat
the runner-up.

## Data slides: visualization concepts

A substantive data slide (measured or illustrative numbers carry the thesis) also explores how to draw them.
Load `visual-language.md`; follow the layout's `visualization` preference (§6 there). Steps, recorded in the
dossier's `visualization` object and each concept's `visual` block (`storytelling.md` Dossier):

For measured data, first [choose snapshot or live delivery](data-refresh.md#choose-snapshot-or-live-at-design-time).
Record the choice in the refresh plan, not the dossier. For a live concept, sketch the complete bundled
view first, then show where the optional live region fits alongside it. Reject any design whose meaning,
labels, or reveal sequence breaks as live values change.

1. **Evidence and takeaway.** `takeaway`: the sentence the audience should leave with, true to the ledger;
   `audience`: who reads it and what they already know.
2. **Intent and data.** `intent[]`: analytical intents, primary first (`visual-language.md` §1); `data`: n, type
   (counts, durations, categories, series), range, period, uncertainty, measured or illustrative.
3. **Visual narrative.** `patterns[]`: how the visual states unfold (§2), chosen to serve `narrative.patterns`.
4. **Three materially different concepts.** At least three `concepts[]` carry `visual: { techniques[],
   composition, animation, scores }` with different technique sets or compositions (§3–4): for example unit
   chart vs slope chart vs data comic, not one bar chart in three palettes. Colour, styling, font or easing
   changes are not different concepts; the checker counts distinct technique + composition signatures.
5. **Inventory and neighbours.** Read the visualization inventory (`story/check.mjs --visuals`, `--tours` when
   tours exist) and the Visualization fields of the other slides in the same band (bands are separate; never
   neighbours across a band header); record what you saw in `inventory`
   ("3 of 41 slides classified; band neighbours use heatmap and line-chart"). Unclassified slides prove nothing.
6. **Evaluate.** Score each concept's `visual.scores` 0–3:

   | Key | Question |
   |---|---|
   | `perception` | Does the primary comparison use a high-ranked channel (position, length) for the intent? |
   | `accuracy` | Are scales, baselines, areas and uncertainty honest (`data-stories.md` §5)? |
   | `memorability` | Is there one meaningful, data-tied image the audience will recall? |
   | `accessibility` | Colour-blind safe, labelled, readable at a glance, a static end state? |
   | `originality` | Does it differ from its band neighbours, tours and frequent inventory techniques (unless continuity is the point)? |
   | `performance` | Can the runtime draw it in SVG or canvas at 60 fps with no new dependency (`perf.md`)? Large networks use the bundled graph library (`graph.md`), not a new one. |

7. **Select and record.** The selected concept has no 0 and `accuracy` ≥ 2; break ties as the layout's
   preference says (`visual-language.md` §6); its `rationale` names the runner-up and why it lost. Repetition is a soft penalty: choose a familiar technique when it is clearly the
   most accurate, or when repeating it supports a comparison or band continuity (record that as `continuity:`
   in the slide's Visualization field). Never pick a novel encoding that misleads. Set `metaphor.world` to
   the selected concept's `metaphor` verbatim; use `"none"` for a plain assertion-evidence slide.

After production (stage 6) write the shipped encoding into the slide's `#### Visualization` field in
`slides.md`; it is authoritative for what the slide shows, so do not copy it into the dossier.

## Metaphor through mechanics

`metaphor`: `{ world, mapping[], mechanics[] }`.

- `world` repeats the selected concept's `metaphor` verbatim (`"none"` for a plain assertion-evidence slide).
- `mapping[]`: at least three `{ source, target }` pairs from workflow elements (trigger, agent, safe output,
  human gate, failure, outcome measure) to elements of the world. A mapping that would claim something the
  ledger does not show is removed.
- `mechanics[]`: at least two of `composition`, `typography`, `animation`, `transition`, `visualization`,
  `interaction`, `revelation`, `pacing`, `evidence`, `audio`, naming how the metaphor changes slide behaviour,
  for example "revelation: each step digs one layer deeper in time" or "visualization: bars are sediment
  strata, thickness = merged PRs per week". A metaphor that only changes the title or illustration fails.
- Pre-run the metaphor removal and substitution tests (`story-review.md` Tests); drop a concept that fails
  either. The editor reruns them and records the verdicts.

## Illustrative directions (not templates)

These show the kind of mapping wanted; never reuse them as a catalog. Derive yours from the workflow's own
intent and evidence.

- Technical-debt remediation as archaeology: strata are historical decisions; each step excavates a layer and
  shows the artifact removed or repaired.
- Flaky-test investigation as a detective story: clues, competing suspects, and the verified culprit.
- Documentation maintenance as a living garden: growth, pruning, neglected beds, measured coverage.
- Security auditing as a lighthouse: observed threats, blind spots and remaining exposure, never invented
  prevented incidents.
- Dependency maintenance as air traffic control: concurrent updates, constraints, conflicts, landings.
- Accessibility improvement as removing barriers: real violations, each lifted by its fix.
