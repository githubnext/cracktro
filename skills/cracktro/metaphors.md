# Living metaphors

Cracktro is an engine for scientific and educational adventures, not a slide
maker. Every band is an adventure and every deck a journey. Whenever possible,
explain an abstract mechanism through a **recognizable miniature world governed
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

### Use an image as the setting, not the model

An image can introduce a world before the audience knows its rules. Return to
the same viewpoint for the experiment so people can find what changed. Plan
the [image](images.md) and the live layer together:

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

The [metaphor catalog](metaphors/catalog.md) lists 44 miniature worlds in 14
mechanism families: flow, queuing, scheduling, allocation, feedback,
competition, emergence, optimization, uncertainty, failure, adaptation,
governance, information and conservation. It is organized by mechanism, not by
domain, because the same canal locks explain CI stages, cell signalling and
customs checkpoints.

Each entry records the environment, the concepts it can explain, entities and
relationships, state variables, transition rules, levers, observables,
discoveries, engine mappings, the recommended visual, assumptions and where the
analogy breaks. Each entry also carries a declarative **recipe** for an existing
`CracktroSim` engine: a config, a step count, one intervention, the observables
and a prediction that the recipe tests confirm. Search the catalog rather than
reading it, from the skill directory:

```sh
node metaphors/catalog.mjs search overload waiting --signal queue  # terms + filters
node metaphors/catalog.mjs search --mechanism cascade
node metaphors/catalog.mjs search --engine agents --family emergence
node metaphors/catalog.mjs show village-flu                        # full JSON entry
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
4. **Candidates.** Propose at least three candidate metaphors for each important
   mechanism. Catalog ids or `custom:<kebab-name>` for a new world.
5. **Score** each 0–3 on:
   - **fidelity**: the entities, constraints and causal structure match the
     mechanism, not just its surface (3: the same rule produces the same
     qualitative regime change; 0: only the vocabulary matches).
   - **clarity**: the audience can see the cause beside the effect.
   - **familiarity**: the audience already has intuitions about the world.
   - **feasibility**: an existing engine runs it (3: a catalog recipe;
     2: a config change on a mapped engine; 1: a new model; 0: not executable).
   Write where each analogy breaks.
6. **Select** the strongest candidate. It needs fidelity and feasibility of at
   least 2. If a lower-scoring candidate wins (for example, it reuses the deck's
   motif), say why.
7. **Engine.** Choose the existing engine from the recipe or a mapped
   alternative; explain an unmapped choice.
8. **Experiment.** Define the prediction the audience commits to, the
   intervention they or the presenter make, and the observable consequence.
   Confirm the consequence before writing the slide. Run a stock recipe with
   `node metaphors/run.mjs <id> --seed <seed> --json`; if adapting it, rerun
   the mapped engine with the actual proposed slide configuration. Match the
   seed and run length across the two cases and change only the named lever.
9. **Narrative.** Place the simulation in the band route: which slides
   introduce the world, ask for the prediction, intervene, reveal and transfer
   back to the real system.

If no candidate clears the bar, record a **still** with the reason and the
prediction or agency the audience loses. Proofs read line by line, a
historical narrative or a sourced measurement often belong here. Recording a
still after an honest search is better than a decorative simulation.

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

In [default deck phase 4](default-deck.md#scout-metaphor-simulations), the Metaphor
scout owns this pass after the Story architect has drafted the arc. Read the
audience, evidence-backed theses, band questions and planned slide IDs. Run the
[metaphor pass](#metaphor-pass) across substantive bands and check the inspiration
interlude for a thesis-wide simulation. Search by mechanism and observable even
if the pitch already suggests a world. Start with runnable catalog recipes;
search the [simulator model catalog](simulator-catalog.md#model-catalog) for an
existing model when a recipe does not fit. Drop options whose runs fail to show
the claimed effect, or correct the prediction before recommending them.

For each selected simulation, return the recipe or model, the reproducible
configuration and seed, baseline and intervention results, where the analogy
breaks, and the roles of the planned slides (introduce, predict, intervene, reveal,
transfer; one slide can serve several roles). Results explain the model, not
measured repository behavior. Validate the private pass with `check-pass`,
check band and slide IDs against the draft, and return it through the
[child handoff](child-sessions-handoff.md#isolated-child-handoff). Stop before
editing slides or the arc. Propose story changes separately, including worlds
to register in `deck.json` as motifs when used across several slides.

## Progressive reuse

Prefer one world reused across several slides, each revealing one more
mechanism, over a parade of unrelated miniatures. Every catalog entry lists a
`progression`. For example, the supermarket first runs round-robin lanes and
asks which one fails, then switches to shortest-queue choice, then slows the
slow cashier further and compares the tails. Keep the same
layout, colors and labels between slides so the audience tracks what changed.
Introduce a second world only when the mechanism changes family.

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
