---
name: cracktro-simulation
description: Design a Cracktro simulation slide that teaches one causal mental model; pick pattern, parameters, defaults, steps and cues, then self-review. Worker mechanics live in simulator.md.
---

# Simulation slides

Goal: the reader leaves with transferable intuition about causality, not an animation.
Check [band fit](../adventure.md) and the [engine map](../adventure-engines.md) before committing to a model.

- Before choosing or writing a model, search the
  [model catalog](../simulator-catalog.md#model-catalog); [simulator.md](../simulator.md) routes
  to the other simulator guides. Worked example:
  [moving a bottleneck](../starter/deck/feature-simulation.js).
- Engineering ([lab](../simulator-engineering.md#engineering-lab)): workflow routing `pipeline`, individual
  decisions `agents`, aggregate feedback `dynamics`, repeated sampling `monteCarlo`.
- Statistics ([lab](../simulator-statistics.md#statistics-lab), [generated statistical catalog](../sim/catalog.md)):
  who enters a sample `population`, repeated-study uncertainty `inference`, posterior belief `bayes`,
  prediction `regression`, effect of changing a mechanism `causal`.
- Adapt the configuration, not the worker lifecycle. Compare only matched steps or paired trials.
- Keep seed and configuration with `state.report`; compose engines from completed snapshots via
  `CracktroSim.statistics.dataFrom` / `splitFrom` / `powerFrom`. Keep calculations out of the view
  (see the [review lab](../sim/review/index.html) and its [study](../sim/review/review.js)).
- Pick the world before the widget: run the [metaphor pass](../metaphors.md#metaphor-pass) and start
  from a catalog recipe (`node metaphors/run.mjs <id>`) so the slide shows a living metaphor, not an
  animated illustration.

## Decide first

- Simulate only an evolving process or a result computed from reader inputs. Fixed beats: slide
  steps. Decoration: CSS. Known data: bake in.
- Write "Reader learns X causes Y because Z." No sentence: no simulation.
- One simulation, one mental model. A second idea gets a second slide.

## Rules

- Show mechanism, not only outcome. Start simple; add one mechanism per step (`steps`, `at(n, …)`).
- Make invisible state visible (queue, capacity, in-flight, budget, rate); put the cause metric beside the effect metric.
- Expose only parameters that serve the objective. No decorative controls.
- Open in the interesting regime (near threshold, already failing).
- Give the reader one real lever: declare `input`/`inputs` (slider, toggle, choice, trigger), wire with `control`/`widget`; use the same lever as the slide steps.
- Input → visible consequence within ~1 s; tune sim `speed`.
- Loop predict → manipulate → observe → explain. Ask for the prediction on the slide or in a caption before the reveal.
- Guide with affordances, constraints, cues, feedback: bounded ranges, labelled lever, highlight what changed.
- Show the counterintuitive case and trade-offs. No rigged conclusion.
- Keep explanation beside its visual; direct labels over legends. Remove irrelevant detail.
- Math for high-school algebra or rusty first-year graduate readers:
  - Descriptive variable names over Greek letters; define each variable and unit in plain language beside the formula; use inline code spans for variables in prose.
  - Order result-first: answer and meaning → given values and assumptions → general formula → substitution → simplification → interpretation and limits. Interleave each paragraph with its formula step (`CracktroDeck.explain({ steps })`); never all equations in one block and prose after.
- Prove every formula and threshold claim, including the `step` rule behind it, in a companion Lean 4 file per [lean.md](../lean.md). Lean never ships in the browser runtime.
- Randomness → fixed `seed`; same story every rehearsal. Reset/Pause/Step/Seek are built in.
- State model assumptions; cite sources for faithful behavior and measured rates. Conceptual simulations need no synthetic label; label visualizations derived from synthetic data `SYNTHETIC`.
- Reuse Cracktro (`CracktroSim.attach`, `bind`, `onFrame`, slide steps, deck CSS). No new framework, library or render engine.
- Side-by-side fixed-step comparisons: use [`sync: true` and `clock.onFrame`](../simulator-slides.md#synchronized-groups), not independently delivered snapshots.
- Never encode state by red/green alone; pair hue with a label or icon.

## Factorio as a design reference

Borrow only the principle from Factorio's live tutorial and main-menu simulations (Wube Software,
Friday Facts 361, 362): a working system can demonstrate a mechanism better than a static picture.

- Separate things moving through a system from the rules that control them (train stops make
  reservations and capacity visible before the bottleneck, FFF 361).
- Explain the invariant behind an optimization before its outcome (belt spacing, FFF 176). Its
  performance figures are that example's results, not general benchmarks.
- Model the talk's actual subject from original work; never imply a model reproduces Factorio.
- Written reference only: do not reuse or extract its code, assets, screenshots, sounds, music,
  blueprints, maps, scene layouts or UI.

## Ideation patterns

Pick one and name it in notes. For the reader's part (what to move, inspect, compare, replay), see
[interaction design](../interaction-design.md).

| Pattern | Shape |
|---|---|
| What-if | Change a parameter, observe the outcome |
| Comparison | Same workload, different strategies |
| Emergence | Simple agent rules → collective behavior |
| Saturation | Raise load until a bottleneck appears |
| Feedback loop | Reinforcing or balancing effect |
| Failure cascade | Inject failure, watch propagation |
| Threshold | Find the tipping point |
| Delay | Stale information → overshoot, oscillation |
| Counterfactual | Replay history with a different decision |
| Progressive construction | One mechanism per step |
| Resource competition | Agents compete for a constrained resource |
| Prediction challenge | Commit to a guess, then run |

## Build loop

1. Sentence + pattern + faithful/illustrative.
2. Reuse a catalog model; only if none fits, [author a worker](../simulator-authoring.md#authoring-a-model). Public state = only what the slide draws.
3. Steps: default regime → lever change → surprising consequence.
4. Bind state to existing DOM/SVG; label units.
5. Captions: host asks for the prediction, builder explains the mechanism. Keep caveat words ("illustrative").
6. Define formula variables in plain language and check the Lean proofs.
7. Test the model in Node (`sim.mjs`), then in the browser at every step. Confirm leaving the slide stops the worker.

## Self-review

Fix any "no" before shipping:

- Can you state the reader's intuition in one sentence?
- Can the reader discover something unexpected?
- Does every control serve the objective?
- Is the causal mechanism observable on screen?
- Is this the simplest version?
- Does the mental model transfer to another system?

## References

- Podolefsky, Moore & Perkins (2013) — [Implicit Scaffolding in Interactive Simulations](https://arxiv.org/abs/1306.6544). Guide with affordances, constraints, cues, feedback, not instructions.
- Podolefsky, Perkins & Adams (2010) — [Factors Promoting Engaged Exploration with Computer Simulations](https://doi.org/10.1103/PhysRevSTPER.6.020117). Bounded open play; immediate visible response.
- De Jong & Van Joolingen (1998) — [Scientific Discovery Learning with Computer Simulations](https://doi.org/10.3102/00346543068002179). Scaffold hypothesis → experiment → conclusion; prompt predictions.
- Bret Victor (2011) — [Explorable Explanations](https://worrydream.com/ExplorableExplanations/). Make claims executable.
- Nicky Case (2014) — [Explorable Explanations: Design Patterns](https://blog.ncase.me/explorable-explanations/). Story first, then play.
- Richard Mayer (2017) — [Using Multimedia for E-Learning](https://doi.org/10.1111/jcal.12197). Coherence, signaling, spatial contiguity, segmenting.
- John Sterman (2000) — *Business Dynamics*. Stocks, flows, delays, feedback; show the stock, not only the flow.
- Uri Wilensky — [NetLogo Models Library](https://ccl.northwestern.edu/netlogo/models/). Minimal agent rules that still show the effect.
- [PhET Interactive Simulations](https://phet.colorado.edu/). Few levers, direct manipulation, invisible quantities made visible.
- [Explorable Explanations Collection](https://explorabl.es/). Inspiration.
