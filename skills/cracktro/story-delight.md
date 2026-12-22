# Story stage 6: design for delight

`storytelling.md` stage 6, after the deck skin, thesis and beats exist. Output: `concepts[]` (at least three), the selected `metaphor`, and for data slides `visualization`. Delight is unexpected understanding, not decorative animation.

## Simulation fit

First compare [band-level opportunities](adventure.md). Score surprise and
originality by contribution to the discovery, including deliberate continuity.
Stars measure ambition, not quality. Start at 11 and carry its boldest visual idea
back to a feasible design. A familiar chart can anchor an extraordinary scene.

- Screen each metaphor before scoring: what could the audience change or advance, and what consequence should they predict?
- If an evolving process (queues, retries, feedback, thresholds) or a computed what-if would explain a beat better than a fixed reveal, include a simulation-backed concept and compare it with a simpler alternative. Use slide steps for fixed beats, baked data for known results, CSS for decorative motion.
- Record the starting state, one meaningful lever, the observable consequence and the model's assumptions in `concepts[].mechanics`.
- Search the [metaphor catalog](metaphors/catalog.md) by mechanism and observable for a recognizable world with a runnable recipe ([metaphor pass](metaphors.md#metaphor-pass)).
- Search the [model catalog](simulator-catalog.md#model-catalog) by cause and observable; configure a matching worker before considering a new model. Example: in a factory metaphor for CI and review, double CI capacity and show both queue lengths from the pipeline model instead of scripting where jobs pile up.
- If that concept wins, build the simulation in stage 7 using the [simulation slide guide](simulation/SKILL.md). Map lever and observable in `metaphor.mapping[]`; record prediction and reveal as `interaction` or `revelation` in `metaphor.mechanics[]`.
- Normal slide steps must show the consequence without audience input.
- Say whether the model is faithful or illustrative. Keep model outputs distinct from measured evidence: a possible mechanism does not establish what caused the observed outcome.

## Eleven-star exploration

Airbnb's eleven-star exercise (Chesky 2017, `story-craft.md` References): imagine past feasibility, then work backward.

| `stars` | Concept | Ask |
|---|---|---|
| 5 | Clear, informative, evidence-backed slide | Would an assertion-evidence slide with one chart already tell the thesis? |
| 7 | An unexpected metaphor that makes the mechanism intuitive and memorable | What world already behaves like this workflow? |
| 9 | An interactive or animated experience in which the audience discovers the story | What could the audience do, uncover or predict? |
| 11 | Unconstrained: ignore slides altogether | If this were an exhibit, a game or a performance, what would it be? |

- Write at least three concepts with distinct metaphor worlds (the 5-star one may be `"none"`), covering at least three star levels.
- Work backward from 9 and 11 to features `runtime.js` and `deck.js` already support (canvas, SVG flows, steps, `evidence`, explorer patterns, micro-simulators, sound, `ink`). No new runtime dependency.
- For concepts that depend on reader input, choose the action and visible consequence with [interaction design](interaction-design.md) before scoring.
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

- Reject any concept whose thumbnail could serve another topic by swapping labels.
  Push scale, silhouette, saturated colour or a dramatic change of state until the
  finding is the spectacle. Exaggerate the staging, never the measurements.
  Among accurate, accessible, feasible concepts with no 0, select the most visually
  striking (`selected: true`); name its signature image and runner-up in `rationale`.

## Data slides: visualization concepts

For a substantive data slide (numbers carry the thesis), also explore how to draw them. Load `visual-language.md` and follow the layout's `visualization` preference (§6 there). Record in the dossier's `visualization` object and each concept's `visual` block (`storytelling.md` Dossier).

- For measured data, first [choose snapshot or live delivery](data-refresh.md#choose-snapshot-or-live-at-design-time); record it in the refresh plan, not the dossier. For live, sketch the complete bundled view first, then where the optional live region fits. Reject designs whose meaning, labels or reveal sequence break as live values change.

1. **Evidence and takeaway.** `takeaway`: the sentence the audience leaves with, true to the ledger; `audience`: who reads it and what they already know.
2. **Intent and data.** `intent[]`: analytical intents, primary first (`visual-language.md` §1); `data`: n, type (counts, durations, categories, series), range, period, uncertainty, measured or illustrative.
3. **Visual narrative.** `patterns[]`: how visual states unfold (§2), serving `narrative.patterns`.
4. **Three materially different concepts.** At least three `concepts[]` with `visual: { techniques[], composition, animation, scores }` and different technique sets or compositions (§3–4), e.g. unit chart vs slope chart vs data comic. Colour, styling, font or easing changes are not different concepts; the checker counts distinct technique + composition signatures.
5. **Inventory and neighbours.** Read the visualization inventory (`story/check.mjs --visuals`, `--tours` when tours exist) and the Visualization fields of same-band slides (never across a band header); record what you saw in `inventory` ("3 of 41 slides classified; band neighbours use heatmap and line-chart"). Unclassified slides prove nothing.
6. **Evaluate.** Score `visual.scores` 0–3:

   | Key | Question |
   |---|---|
   | `perception` | Does the primary comparison use a high-ranked channel (position, length) for the intent? |
   | `accuracy` | Are scales, baselines, areas and uncertainty honest (`data-stories.md` §5)? |
   | `memorability` | Is there one meaningful, data-tied image the audience will recall? |
   | `accessibility` | Colour-blind safe, labelled, readable at a glance, a static end state? |
   | `originality` | Does it differ from its band neighbours, tours and frequent inventory techniques (unless continuity is the point)? |
   | `performance` | Can the runtime draw it in SVG or canvas at 60 fps with no new dependency (`perf.md`)? Large networks use the bundled graph library (`graph.md`), not a new one. |

7. **Select and record.** The selected concept has no 0 and `accuracy` ≥ 2; break ties per the layout's preference (`visual-language.md` §6); `rationale` names the runner-up and why it lost. Repetition is a soft penalty: a familiar technique wins when clearly most accurate or when it supports a comparison or band continuity (record `continuity:` in the Visualization field). Never pick a novel encoding that misleads. Set `metaphor.world` to the selected concept's `metaphor` verbatim (`"none"` for plain assertion-evidence).

After stage 7, write the shipped encoding into the slide's `#### Visualization` field in `slides.md`; it is authoritative, so do not copy it into the dossier.

## Metaphor through mechanics

`metaphor`: `{ world, mapping[], mechanics[] }`.

- `world` repeats the selected concept's `metaphor` verbatim (`"none"` for a plain assertion-evidence slide).
- `mapping[]`: at least three `{ source, target }` pairs from workflow elements (trigger, agent, safe output, human gate, failure, outcome measure) to the world. Remove any mapping that claims something the ledger does not show.
- `mechanics[]`: at least two of `composition`, `typography`, `animation`, `transition`, `visualization`, `interaction`, `revelation`, `pacing`, `evidence`, `audio`, naming how the metaphor changes slide behaviour ("revelation: each step digs one layer deeper in time"; "visualization: bars are sediment strata, thickness = merged PRs per week"). A metaphor that only changes the title or illustration fails.
- Pre-run the metaphor removal and substitution tests (`story-review.md` Tests); drop a concept that fails either. The editor reruns them.

## Illustrative directions (not templates)

Never reuse as a catalog; derive yours from the workflow's own intent and evidence.

- Technical-debt remediation as archaeology: each step excavates a stratum (decision) and shows what was removed or repaired.
- Flaky-test investigation as a detective story: clues, suspects, the verified culprit.
- Documentation maintenance as a garden: growth, pruning, neglected beds, measured coverage.
- Security auditing as a lighthouse: observed threats, blind spots, remaining exposure; never invented prevented incidents.
- Dependency maintenance as air traffic control: concurrent updates, constraints, conflicts, landings.
- Accessibility improvement as removing barriers: real violations, each lifted by its fix.
