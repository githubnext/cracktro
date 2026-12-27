---
keywords: living metaphors, analogy, prediction, intervention, observation, metaphor pass, run.mjs, still exemption
---

# Living metaphors

Where possible, explain abstract mechanisms through a **recognizable miniature world governed
by executable rules**: a supermarket for queueing, a forest for cascades, a
bathtub for stocks and flows.

## Living metaphor or animated illustration

| | Living metaphor | Animated illustration |
|---|---|---|
| Rules | A worker runs explicit transition rules from a stated initial state | A timeline plays a scripted outcome |
| Prediction | The audience commits to an outcome before the run | Nothing to predict: the answer is drawn |
| Intervention | One condition changes (a lever, a toggle, a slide step) and the same rules run again | Nothing to change, or a control that only replays frames |
| Discovery | The consequence is computed, so a surprising regime can appear | Only what the author drew can appear |

Only the first column counts as a simulation for [band liveness](#band-liveness).
Keep decorative motion; just don't present it as a mechanism.

In a [living sketch](sketch-storytelling.md), draw the checkout lanes once.
Let the worker snapshot determine who waits in each lane. Keep a viewer's
dashed prediction distinct from the computed queue and label both. A drawn
guess and a scripted reveal alone are an interaction, not a simulation.

### Use an image as the setting, not the model

Plan the [image](images.md) and live layer together. Reuse the establishing
viewpoint for the experiment:

1. **Setting.** Ask what would stay put under every intervention. A depot,
   chute and empty belt can be one still. Leave clear space for queues,
   controls and the image disclosure. Avoid painted crowds or stockpiles
   that could be mistaken for model state.
2. **Mechanism.** Map entities, locations and constraints explicitly. In
   [Dispatch](images/examples/deck/dispatch.js), one red box on the belt is
   one parcel **waiting**. Sorting happens upstream, loading downstream.
   Parcels being handled and parcels shipped are counted separately. The
   painted warehouse has no say in the rates or capacity.
3. **Experiment.** Ask whether three sorters ship more than one through a
   single bay. Change staffing, rerun the same batch and inspect both queues
   at the same time. Transfer the result to the real system: which downstream
   resource limits output? The picture suggests a place, not measured evidence
   or a physical model of belt travel.

Use a native diagram instead if the artwork obscures the relationships or
implies a constraint the model lacks. A pan, zoom, generated before/after
pair or scripted parade of parcels is still an illustration. Never tag it
`custom:live-simulation` to satisfy liveness. See the
[hybrid implementation](simulator-slides.md#image-backed-simulation).

## Find a metaphor

Search the [metaphor catalog](metaphors/catalog.md) by mechanism, not domain:
canal locks can explain CI stages, cell signalling and customs checkpoints.
Choose among 44 miniature worlds in 14
mechanism families: flow, queuing, scheduling, allocation, feedback,
competition, emergence, optimization, uncertainty, failure, adaptation,
governance, information and conservation.

Check the environment, concepts, entities, relationships, state, rules,
levers, observables, discoveries, engine mappings, recommended visual,
assumptions and analogy limits. Run the entry's `CracktroSim` **recipe**
(config, step count, one intervention, observables and tested prediction).
From the skill directory:

```sh
node metaphors/catalog.mjs search overload waiting --signal queue  # terms + filters
node metaphors/catalog.mjs search --mechanism cascade
node metaphors/catalog.mjs search --engine agents --family emergence
node metaphors/catalog.mjs show village-flu                        # full JSON entry
node metaphors/run.mjs --help                                      # recipe runner usage
node metaphors/run.mjs village-flu                                 # baseline vs intervention
```

Search scores terms against mechanisms, objectives, concepts, signals,
discoveries and the environment. Filters are exact: `--family`, `--mechanism`,
`--engine` (primary or alternative mapping) and `--signal` (observable kind).
Add a metaphor by editing `metaphors/families/<family>.json`, then run
`node metaphors/catalog.mjs` to validate and regenerate `catalog.md`, and
`node --test metaphors` to prove that the intervention moves an observable.
Prefer a recipe on an existing engine over a new worker. Write a model only
after the [model catalog](simulator-catalog.md#model-catalog) has no match.

## Metaphor pass

Run this pass for every substantive band **before designing slides**, as part of
the band [opportunity pass](adventure.md#plan-from-the-question-outward). A band is
substantive when it has three or more non-frozen content slides, or when it
carries a mechanism the thesis depends on.

1. **Processes.** List the abstract processes and hidden dynamics in the band:
   what accumulates, waits, competes, spreads, adapts or decays out of view?
2. **Mechanism.** Name the main mechanism the audience must understand, as
   "X causes Y because Z". Repeat steps 2–9 for another mechanism only if it
   answers a different question the band needs.
3. **Search.** Query the catalog by mechanism, observable and engine.
4. **Candidates.** Propose ≥3 metaphors per important mechanism. Use catalog
   ids or `custom:<kebab-name>` for a new world.
5. **Score** each 0–3 on:
   - **fidelity**: the entities, constraints and causal structure match the
     mechanism, not just its surface (3: the same rule produces the same
     qualitative regime change; 0: only the vocabulary matches).
   - **clarity**: the audience can see the cause beside the effect.
   - **familiarity**: the audience already has intuitions about the world.
   - **feasibility**: an existing engine runs it (3: a catalog recipe;
     2: a config change on a mapped engine; 1: a new model; 0: not executable).
   Write where each analogy breaks.
6. **Select** the strongest candidate with fidelity and feasibility each ≥2.
   Justify any lower-scoring choice (e.g. reusing the deck's motif).
7. **Engine.** Use the recipe engine or a mapped alternative. Justify exceptions.
8. **Experiment.** Specify the audience prediction, audience or presenter
   intervention and observable consequence. Verify before authoring:
   `node metaphors/run.mjs <id> --seed <seed> --json`. For adaptations,
   rerun the mapped engine with the proposed slide config. Match seed and
   duration; change only the named lever.
9. **Narrative.** Assign slides for introduction, prediction, intervention,
   reveal and transfer to the real system.

If none qualify, record a **still**, reason and lost prediction or agency.
Prefer stills to decorative simulations for line-by-line proofs, historical
narratives or sourced measurements.

Keep the pass with the story inventory as `.cracktro-work/metaphors.json` (never
served). Validate it with `node metaphors/catalog.mjs check-pass FILE`:

```json
{
  "version": 1, "deck": "agent-ci", "revision": "3f2a9c1",
  "bands": [{
    "id": "review-queue", "substantive": true,
    "processes": ["pull requests wait for reviewers", "reviewers context-switch"],
    "mechanism": "Near full utilization, a small arrival increase explodes waiting time",
    "candidates": [
      {"metaphor": "supermarket-checkouts", "scores": {"fidelity": 3, "clarity": 3, "familiarity": 3, "feasibility": 3},
       "breaks": "Shoppers pick the shortest lane; reviewers are assigned."},
      {"metaphor": "office-printer", "scores": {"fidelity": 2, "clarity": 2, "familiarity": 3, "feasibility": 3},
       "breaks": "One server hides the effect of adding reviewers."},
      {"metaphor": "custom:airport-security", "scores": {"fidelity": 3, "clarity": 2, "familiarity": 2, "feasibility": 2},
       "breaks": "Needs a new priority-lane rule."}
    ],
    "selected": "supermarket-checkouts", "engine": "pipeline",
    "prediction": "Adding a fourth reviewer cuts the wait by more than a quarter.",
    "intervention": "Reviewers 3 → 4 at the same arrival rate",
    "observable": "Queue length and mean wait beside utilization",
    "slides": ["checkout-world", "checkout-predict", "checkout-reveal", "review-transfer"]
  }, {
    "id": "proof", "substantive": true, "processes": ["induction step"], "mechanism": "The invariant holds for n+1",
    "candidates": [ "…three scored candidates…" ],
    "still": {"reason": "The audience follows the algebra line by line", "loss": "No prediction to test"}
  }]
}
```

Keep the first simulation at the band level; put further simulations in the
band's optional `additional[]` array. Each entry has its own `mechanism`,
`candidates`, `selected`, `engine`, `prediction`, `intervention`, `observable`,
`slides` and, where needed, `why`. A `still` band has no additional simulations.
For a short band that earns a simulation, use the same plan with `substantive: false`.

## Scout metaphors for the story

[Default deck phase 4](default-deck.md#scout-metaphor-simulations): Story
architect drafts arc → Metaphor scout reads audience, evidence-backed theses,
band questions and planned slide IDs. Run [metaphor pass](#metaphor-pass)
per substantive band. Check inspiration interlude for thesis-wide simulation.
Search by mechanism and observable even with proposed world. Runnable
recipes first; no fit → [simulator model catalog](simulator-catalog.md#model-catalog).
Run contradicts prediction → correct prediction or drop option.

Return per simulation: recipe/model, reproducible config and seed,
baseline/intervention results, analogy limits, slide roles (introduce,
predict, intervene, reveal, transfer; allow multiple). Model output ≠
measured repository behavior. Validate private pass via `check-pass`.
Match band/slide IDs to draft. Return via [child handoff](child-sessions-handoff.md#isolated-child-handoff).
Never edit slides or arc here. Separately propose story changes and recurring
worlds for `deck.json` motifs.

## Progressive reuse

Reuse one world; reveal one mechanism per slide via catalog `progression`.
Supermarket: round-robin lanes → predict failing lane → shortest queue →
slow slowest cashier further → compare tails. Preserve layout, colors and
labels. New world only for new mechanism family.

## From recipe to slide

1. Run `node metaphors/run.mjs <id> --json` and keep the seed with the slide.
2. Copy the recipe `config` into `CracktroSim.<engine>(config)` and attach it
   per [simulator-slides.md](simulator-slides.md). Map `intervention.set` paths to
   one reader `input` or to a slide step so normal playback shows the
   consequence without audience input.
3. Draw the environment named in `visual`, not a generic chart: lanes, locks,
   trees, households. Put the observable from `observe` beside the cause.
4. Ask for the prediction before the reveal (on the slide, in a caption or as a
   room vote). Show the baseline and the intervention side by side with
   [`sync: true`](simulator-slides.md#synchronized-groups) when comparing them.
5. State the limitations from `breaks` in the speaker notes and on the transfer
   slide. Recipe output is illustrative model output, never a measurement.

## Existing living metaphors

Reuse these before building new worlds:

- **Starter deck**: [feature-simulation](starter/deck/feature-simulation.js) (moving
  a bottleneck with `pipeline`), [workflow](starter/deck/workflow.js) (an agentic
  software factory), [agents](starter/deck/agents.js) (who gets a CI runner),
  [dynamics](starter/deck/dynamics.js) (when maintenance pays off),
  [experiments](starter/deck/experiments.js) (when the project ships),
  [pde1d](starter/deck/pde1d.js) (how a pulse spreads), [feature-city](starter/deck/feature-city.js)
  and [feature-statistics](starter/deck/feature-statistics.js).
- **Reference models**: [capacity](sim/capacity.js), [handshake](sim/handshake.js),
  [work-queue](sim/work-queue.js), [monte-carlo](sim/monte-carlo.js) and the
  [statistics catalog](sim/catalog.md) labs.
- **Labs**: the [motion lab](simulator-physics.md#try-the-motion-lab), the
  [traffic comparison](simulator-pde.md#traffic-comparison) and the
  [review lab](sim/review/index.html).
- **Components**: [knobs](simulator-knobs.md) for levers, synchronized groups
  for paired runs, `CracktroDeck.explain` for the math, room votes for
  predictions ([room activities](room-activities.md)).

## Band liveness

`rank.mjs liveness` and `rank --summary` add a band gate to the
[deck liveness](story-rank.md#deck-liveness) gate: every band with at least three
non-frozen content slides needs at least one simulation slide (an extracted
running simulator or a `custom:live-simulation` visualization). Pass the
metaphor pass with `--metaphors .cracktro-work/metaphors.json` to exempt the
bands it records as a justified `still`. The verdict lists `bands` and
`inertBands`; it passes only when `inertBands` is empty.
