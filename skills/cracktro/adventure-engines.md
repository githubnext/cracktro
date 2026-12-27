---
keywords: adventure, engine selection, scientific evidence, learner actions, simulation
---

# Choosing an engine for a scientific adventure

Name the learner's **decision**, lever, distinguishing observation and
prediction for a new case. Use a table if sufficient; otherwise find the
model that implements the choice before designing the scene.

Check `OPTIONAL_ENGINE` in [scaffold.mjs](scaffold.mjs) for `--with` names,
files and dependencies; verify the consuming deck's scripts and assets.
Author the tasks and visuals yourself; engines don't generate them.
The [metaphor catalog](metaphors/catalog.md) maps familiar worlds to these engines with
runnable recipes; search it by mechanism or engine during the [metaphor pass](metaphors.md#metaphor-pass).

## What produces the evidence?

| Question | Use | Don't substitute |
|---|---|---|
| What was observed? | A sourced snapshot or a sanitized recording with capture window, units and omissions | A plausible simulation or a scripted walkthrough |
| What happens under these rules? | A worker with explicit initial conditions, intervention and stopping rule | An animation clock or a recording presented as a new run |
| How does this calculation or procedure work? | A worked example with reversible steps, intermediate values and an explanation | A code display presented as execution |
| Did the learner understand? | An independent case, answer and rationale scored against a declared rubric | A successful run, applause, vote share, points or time spent |

### Computed worlds

The names below are `CracktroSim` factories in [engine/sim.js](engine/sim.js)
unless marked otherwise. Each returns worker options, not a visualization.
Use `graph.sim` or the lower-level `CracktroSim.attach` for slide lifetime,
`ready` for controls and `onFrame` for drawing. Share accepted observations
through [graph signals](animation-graph.md#choose-the-source).
See [slide wiring](simulator-slides.md) and the [model catalog](simulator-catalog.md)
for playback and copy-only examples.

| Concept and source | Change or advance → show the observable | What to ask; when to switch |
|---|---|---|
| Discrete events · [pipeline](engine/pipeline.js), [serial example](starter/deck/feature-simulation.js) | `SetWorkers` on Preparation → plot both `stages[].queued` lines and the change in `completed` over a fixed interval. | Where did the waiting move? Keep busy jobs out of queue counts. For a single stochastic queue, copy [work-queue.js](sim/work-queue.js) instead. |
| Fork, join and retry · [pipeline({ graph })](starter/deck/workflow.js) | Change retry probability, follow a job through both checks → mark `retries`, `meanLatency` and `completed` at the same model time. | Why can work rise without more shipments? A graph tour alone only shows possible routes. For a protocol timeout, copy [handshake.js](sim/handshake.js) and step after `DropNext`. |
| Rule-based agents · [agents](engine/agents.js), [runner example](starter/deck/agents.js) | Change shared capacity from 3 to 8 → compare waiting counts by type and `resources[0].consumed` at equal ticks. | Who benefits from more runners? Rules and chances are authored, not live AI decisions. For sampled individuals without interactions, use `population`. |
| Delayed feedback · [dynamics](engine/dynamics.js), [maintenance example](starter/deck/dynamics.js) | Reserve 0% or 25% for maintenance → compare debt and delivered stock at weeks 5 and 25, alongside the current delivery rate. | Can a lower rate now improve the later total? Match time units and intervals. Use `pipeline` if job order matters. |
| Motion · [physics2d.js](engine/physics2d.js) **model URL**, [lab wiring](sim/examples/deck.js), [gravity](sim/examples/deck/gravity.js) | Double sideways speed → draw both paths, report `CracktroPhysics2D.clearance` and compare first floor contact. | Which component controls landing time? Hold initial height and vertical speed equal, exclude drag and mutual collisions. Use a worked equation for an idealized result, not a numerical proof. |
| Field transport · [pde1d](engine/pde1d.js), [pulse](starter/deck/pde1d.js) | Overlay `fields[0].values` on a common axis; mark peak cell and `integral` under closed boundaries. | Does a lower peak imply loss? The starter changes **both** diffusion and velocity. Hold diffusion fixed to isolate advection. Use `dynamics` if location is irrelevant. |

### Sampling and uncertainty

Check [the statistical catalog](sim/catalog.md) for supported inputs, limits
and assumptions. `--with statistics` selects all six workers. The example
links show actual configurations and metric readers, not empirical findings.

| Model and example | Prediction → comparison | Interpretation and alternative |
|---|---|---|
| [population](engine/population.js) · [survey](sim/statistics/population.js) | Will more volunteers fix the bias? Compare random, biased and stratified draws against `populationMean`; show cohort counts and `bias.estimate`. | Separate composition from noise. Selection weights aren't analysis weights. For a fixed census, show the table. |
| [monteCarlo](engine/monte-carlo.js) · [finish dates](starter/deck/experiments.js) | Halve review duration → show mean, estimated P90 and `deltaMean` after the same trial count. Pair corresponding input slots within one worker. | Which deadline covers the tail? State the assumed distributions. Quantiles use a bounded reservoir. The separate [π example](sim/monte-carlo.js) is not the seeded experiment factory. |
| [inference](engine/inference.js) · [paired tasks](sim/statistics/inference.js) | Keep task pairs and seed fixed; change `comparisons` from 1 to 5 → mark `pValue` against each `cutoff` and show the estimated time difference. | Did the effect change or the decision rule? Pair only matched units. For probability of a hypothesis given assumptions, consider `bayes`, not a p-value. |
| [bayes](engine/bayes.js) · [checks](sim/statistics/bayes.js) | Start at 1% vs 50% risk, reveal the same failed check → label `posterior.estimate` and `predictive.estimate` separately. | Is defect risk the chance the next check fails? Repeated checks here assume conditional independence. Use a frequency table for just one update. |
| [regression](engine/regression.js) · [builds](sim/statistics/regression.js) | Toggle ridge on a shared split → compare training and validation `rmse`. | Which model generalizes? Keep a final test set untouched if tuning. Use a scatterplot for description only. |
| [causal](engine/causal.js) · [review assignment](sim/statistics/causal.js) | Compare pooled and difficulty-specific associations with simulated intervention outcomes. Reveal the assignment rule. | Why might the sign flip? The model supplies the counterfactuals. Without defensible identification assumptions, report an association. |
| [variational](engine/variational.js) · [guide](sim/variational.md), `--with variational` | Will more samples or a control variate steady the gradient? Run `score` and `score-cv` on shared draws → compare `variance` and the ELBO `average` at the same step; paint `draws` over `Density` contours. | Is a narrow q a confident posterior? Mean-field reverse KL underestimates correlated spread. Label `reparam` as later work. For exact conjugate updates, use `bayes`. |

For a follow-on experiment, pass a completed snapshot's `state` to
`CracktroSim.statistics.dataFrom(state, target)` for supported transfers;
check the resulting columns and unit of observation. `powerFrom` uses a
paired Monte Carlo pilot for a power design, not a real-world effect estimate.
Don't silently treat repeated draws as additional independent individuals.

## How will the learner inspect it?

| Visual aim | Available surface and action | Boundary or simpler alternative |
|---|---|---|
| Find a dependency or hub | [CracktroGraph.slide](engine/graph.js) with a [tour](graph-tours.md): predict the next dependency, then step from `neighbors` to `path`; set `directed: true` for direction. | `tourSync` uses Dijkstra on **drawn length**, not latency. MSAGL `rank` uses bidirectional PageRank; the JS fallback uses degree. Use a fixed diagram for one known connection. |
| Explain an algorithm or code change | [CracktroKinetic](engine/kinetic.js) `codeToTrace` links lines to authored events; ask for the next frontier or accumulator before revealing it. `beforeToAfter` contrasts revisions. | `layered`, `mds` and `force` are graph layouts, not algorithm traces. For a weighted search, supply checked intermediate states, not the tour's route. Use `CracktroDeck.ansi` for a static excerpt. |
| Inspect recorded execution | [CracktroUASExplorer.slide({ sources })](engine/uas-explorer.js) uses [uas.js](engine/uas.js). Seek one cursor across [sessions, inference and mcp](engine/uas-modules.js); inspect the call preceding a stall. | The [starter JSONL source](starter/deck/feature-uas-explorer.js) is synthetic. Sanitize real captures before publication. Missing events are unknown; overlap isn't a dependency. For a changed policy, label a separate model run. See [trace modes](trace-exploration.md). |
| Predict recovery after a disturbance | [CracktroDynamics](dynamics.md) (`--with phase`): compare two nearby starts under the same law and link a time cursor to their state-space paths. | Use a time plot alone for “when?”. Trace data cannot supply an unseen vector field, basins or counterfactuals. For aggregate stock and flow use `CracktroSim.dynamics`. |
| Derive a surprising value | [CracktroDeck.math and explain](engine/runtime.js) render native MathML and worked steps. Ask which input changed, then substitute values with units. | Rendering isn't symbolic solving or validation. Provide a spoken or plain-text derivation. |
| Read a difference or trend | [CracktroPlot.linear](engine/plot.js) gives `position`, `reference`, `ticks`; author marks on shared scales as in the [bar example](starter/deck/feature-data-story.js). [CracktroMeasurements.create](engine/measurements.js) supplies labels and a Reading table from metrics. | A scale isn't a chart generator. Use a table for exact comparisons or [CracktroTreemap](engine/treemap.js) for weighted hierarchy, not chronology. |

## Who acts, and what is built in?

- **Solo puzzle (authored).** Give a fixed staffing budget and a target queue.
  Ask for a feasible allocation and a reason. Enumerate legal choices against
  the model first; accept all solutions, show a counterexample to an invalid
  strategy and offer a reset. [CracktroDeck.stepper](mechanics-steps.md) can
  reveal a hint and solution; [CracktroScenes.create](engine/scenes.js) times
  cues. Neither supplies a puzzle solver, grading policy or learner model.
- **Scenario (authored).** Offer two decisions, each with a visible consequence
  and a return to the same starting conditions. For a fixed branch use
  `CracktroDeck.deck().go(id, { restart: true })` after initialization
  ([navigation contract](engine/runtime.d.ts)); plain backward navigation can
  reveal the final step. For computed variants, the [starter simLab](starter/sim-lab.js)
  accepts `scenarios` and `metrics`; it is a kit helper, not a global scenario
  API. Check every branch, including re-entry and the no-input path.
- **Audience prediction (built in).** [CracktroQuiz.vote](engine/quiz.js)
  collects an unscored choice (2–6 options); `slide` checks one correct index
  (2–4 options); `leaderboard` displays points. [Room activities](room/activity.mjs)
  own live rounds under `serve.mjs --room`. Without a room, use local reveal,
  not shared counts or scoring. Ask for reasoning separately; a vote doesn't
  automatically set a model parameter. See [running a round](room-activities.md).
- **Multiplayer (pinned integration).** [CracktroRepotown.slide](engine/repotown.js)
  can put participants in a shared repository town. Ask teams to locate the
  check blocking a PR and cite its status. Use [built-in IDs](engine/repotown/modules/games.js)
  `town`, `stroll`, `greet`, `build`, not custom game files. [Phone play](repotown.md#shared-rooms-and-participants)
  needs the live room. [CracktroRoom.pipe](engine/room.js) relays opaque
  frames, not game rules or state reconciliation. For offline use, step
  through [authored snapshots](starter/deck/feature-city.js).

Keep participant input data-only. Run reviewed model files, never learner
code. Provide keyboard controls, a reduced-motion endpoint, a Reading
equivalent and a normal next-step route to the result. On worker failure,
show the error and offer a labeled worked example, not fabricated live values.
Use [activity recipes](learning/recipes.md) for hints and [assessment](learning/assessment.md)
for a fresh, unassisted transfer task.

## Bounded eleven-star comparison: where did the backlog go?

**Misconception:** doubling preparation staff doubles finished work.
Use the [starter's illustrative rates](starter/deck/feature-simulation.js):
3 arrivals/hour, 1.25 jobs/hour per preparer, one reviewer at 2.5 jobs/hour.
Hold arrivals and review fixed. Compare two and four preparers, not a
mid-run staffing change with inherited backlog.

| [Stars](story-delight.md#eleven-star-exploration) | Experience | What it buys or costs |
|---|---|---|
| 5 | Two rows: waiting by stage and completions over the same window. | Cheapest accurate baseline; the learner may read off the answer. |
| 7 | A two-gate canal. Reveal boats waiting upstream, then downstream. | Makes conservation visible. One boat must remain one job; scripted movement cannot test another policy. |
| 9 **selected** | Dispatch desk. Commit a queue prediction, switch staffing, reveal both queue histories and interval completions, then explain the mismatch. | One existing worker type tests the misconception. No phone or new engine required. |
| 11 | A live freight terminal where every visitor routes a parcel and can rewind the whole room to try another policy. | Shared reversible world state, fair role assignment and synchronized human replay aren't supplied by room pipes. Keep the collective prediction, drop the distributed world. |

First version: one slide, optional vote → two preset runs → fresh case.
Run `pipeline` separately to matched model times, **not** equal event counts
or `sync: true` (fixed-step only). Save baseline snapshots.
Reproduce [starter regression test](starter/deck/feature-simulation.test.mjs)
before feedback: `HOUR = 3`, seek 144 and 288 (hours 48 and 96), subtract
earlier `completed` from later. Expect 120 each run; at hour 96 positive
queue shifts preparation → review. Model check, not learning evidence.

**Proposed tests, not findings.** Compare 9 against 5 with the same rates,
explanation, time allowance and a new case with different rates. Assign
learners at random, or whole rooms if they discuss; analyze at the assignment
unit. Predeclare sample size, exclusions and these decision thresholds:

1. **Transfer:** the share correctly naming the bottleneck **and** justifying
   the throughput limit without hints rises by at least 10 percentage points.
2. **Interaction cost:** the share unable to reach the comparison unaided
   within 90 seconds increases by no more than 5 percentage points. Record
   technical failures separately and retain them in the assigned denominator.

Report counts, uncertainty and missing answers by condition. If evidence is
inconclusive, keep the simpler baseline rather than claim a gain. For design
screening, [story/experiment.mjs](story/experiment.mjs) provides `playtest`,
`compare` and budgeted `optimize` with a caller-supplied host. Simulated
reader sessions can expose confusing controls; they cannot establish human
learning effects.
