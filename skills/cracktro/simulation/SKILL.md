---
name: cracktro-simulation
description: Design a Cracktro simulation slide that teaches one causal mental model; pick pattern, parameters, defaults, steps and cues, then self-review. Worker mechanics live in simulator.md.
---

# Simulation slides

Goal: reader leaves with transferable intuition. Teach causality, not animation.
For every new or changed simulation, read [simulator.md](../simulator.md)
and search its [model catalog](../simulator.md#model-catalog) before choosing
or writing a model. Worked example: [moving a bottleneck](../starter/deck/feature-simulation.js).
Use the [engineering lab](../simulator.md#engineering-lab) to distinguish workflow
routing (`pipeline`), individual decisions (`agents`), aggregate feedback
(`dynamics`) and repeated sampling (`monteCarlo`). Adapt the configuration, not
the worker lifecycle. Compare only matched steps or paired trials.
For statistical experiments, use the [statistics lab](../simulator.md#statistics-lab):
distinguish who enters a sample (`population`), repeated-study uncertainty
(`inference`), posterior belief (`bayes`), prediction (`regression`) and the
effect of changing a mechanism (`causal`).

Use the [generated statistical catalog](../sim/catalog.md) for all six
factories, runnable configurations, composition edges, budgets and assumptions.
Run `node "$SKILL_DIR/scaffold.mjs" --dir talk --with statistics` for all six,
or select the catalog's module names, e.g. `--with monte-carlo,inference`.
On an existing page, check that `sim.js` loads after `runtime.js` and before
the slides. Never load worker files as page scripts. Pass the factory result
and a fixed `seed` to `CracktroSim.attach`; use `onFrame` to render results.
Pass completed snapshots to `CracktroSim.statistics.dataFrom` for observations,
`splitFrom` for fixed regression holdouts, or `powerFrom` for a paired Monte
Carlo pilot. Keep the seed and configuration with `state.report`. The
[review lab](../sim/review/index.html) compares observational and randomized
assignment on the same developers. Adapt its [study](../sim/review/review.js)
without putting calculations in the view.

## Decide first

- Simulate when the point is an evolving process or a result computed from reader inputs.
  Fixed beats: slide steps. Decoration: CSS. Known data: bake in.
- Write one sentence: "Reader learns X causes Y because Z." No sentence: no simulation.
- One simulation. One mental model. Second idea: second slide.

## Rules

- Show mechanism, not only outcome.
- Start simple. Add one mechanism per step (`steps`, `at(n, …)`).
- Make invisible state visible: queue, capacity, in-flight, budget, rate. Put cause metric beside effect metric.
- Expose meaningful parameters only. Every lever serves the objective. No decorative controls.
- Choose insightful defaults: open in the interesting regime (near threshold, already failing).
- Give reader one real lever: declare `input`/`inputs` (slider, toggle, choice, trigger button), wire with `control`/`widget`. Same lever as slide steps.
- Change input → consequence visible within ~1 s. Tune sim `speed`.
- Loop: predict → manipulate → observe → explain. Ask the prediction on slide or in a caption before the reveal.
- Guide via affordances, constraints, cues, feedback: bounded ranges, labelled lever, highlight what changed.
- Show the counterintuitive case. Show trade-offs. No rigged conclusion.
- Keep explanation beside its visual. Direct labels over legends.
- Keep math friendly to a reader with high-school algebra or rusty first-year
  graduate math. Prefer descriptive variable names over Greek letters; define
  every variable and its units in plain language beside the formula. Use
  Markdown inline code spans when referring to variables in prose. Explain what
  the result means before introducing notation, and never rely on readers
  remembering a symbol.
- Order a math explanation result-first, as in a step-by-step solver: state the
  answer and what it means, name the given values and assumptions, show the
  general formula, substitute the current values, simplify, then interpret the
  result and its limits. Interleave each explanatory paragraph with the formula
  step it describes; do not put all equations in one block and all prose after.
- For each mathematical formula or threshold claim, formalize the assumptions,
  definitions, and claim in a companion Lean 4 file; prove the relevant
  algebraic result or implication, including the model's `step` rule behind
  any threshold, and check it with `lean <file>` (`../lean.md`). Never use
  `sorry`, `admit`, or an unproved axiom. Keep Lean out of the browser runtime.
  A Lean proof only establishes the encoded statement: state model assumptions
  plainly, and do not present a proof of an algebraic identity as proof that a
  stochastic model matches reality. If Lean or a required library is
  unavailable, say the claim remains unverified instead of implying it was
  proved.
- Remove irrelevant detail.
- Randomness matters → fixed `seed`. Same story every rehearsal.
- Reset, replay, pause, step when useful: built in (`Reset`, `Pause`, `Step`, `Seek`).
- State model assumptions and cite sources for faithful behavior and measured rates. Conceptual simulations need no synthetic label; label visualizations derived from synthetic data `SYNTHETIC`.
- Reuse Cracktro: `CracktroSim.attach`, `bind`, `onFrame`, slide steps, deck CSS. No new framework, library or render engine.
- For side-by-side fixed-step comparisons, use [`sync: true` and `clock.onFrame`](../simulator.md#synchronized-groups) rather than comparing independently delivered snapshots.
- Never encode states by red/green alone. Pair hue with label or icon.

## Factorio as a design reference

Factorio is a reference for explanatory techniques, not reusable content. Its
live tutorial simulations and main-menu scenes (Wube Software, Friday Facts
nos. 361 and 362) show how a working system can demonstrate a mechanism better
than a static illustration. Borrow that principle only: model the actual subject
of the talk and make the cause and consequence legible.

- Separate things moving through a system from the rules that control them.
  Factorio's train-stop example makes reservations and station capacity
  visible before trains create a bottleneck (Friday Facts no. 361).
- Explain the invariant behind an optimization before showing its outcome.
  Factorio's belt optimization describes when item spacing stays unchanged,
  then how that permits less work per tick (Friday Facts no. 176).
  Treat its reported performance figures as that example's results, not
  general benchmarks.
- Keep any model faithful to cited behavior or explain its limits; do not imply a conceptual model reproduces Factorio.
  Build the model and its data from original work; don't imply an illustrative
  model reproduces Factorio.
- Use Factorio only as a written reference. Do not reuse or extract its code,
  game assets, screenshots, sounds, music, blueprints, maps, scene layouts or
  UI. Create original visuals, copy and models that fit the talk's subject.

## Ideation patterns

Pick one. Name it in notes.

For the reader's part in that model (what to move, inspect, compare or replay), consult
[interaction design](../interaction-design.md). The patterns below describe the process, not its controls.

- **What-if**: change parameter, observe outcome.
- **Comparison**: same workload, different strategies.
- **Emergence**: simple agent rules → complex collective behavior.
- **Saturation**: raise load until bottleneck appears.
- **Feedback loop**: reinforcing or balancing effect.
- **Failure cascade**: inject failure, watch propagation.
- **Threshold**: find tipping point.
- **Delay**: stale information → overshoot, oscillation.
- **Counterfactual**: replay history, different decision.
- **Progressive construction**: one mechanism per step.
- **Resource competition**: agents compete for constrained resource.
- **Prediction challenge**: commit to guess, then run.

## Build loop

1. Sentence + pattern + illustrative/faithful.
2. Reuse a catalog model. Only if none fits, [author a worker](../simulator.md#authoring-a-model). Public state = only what slide draws.
3. Steps: default regime → lever change → surprising consequence.
4. Bind state to existing DOM/SVG. Label units.
5. Captions: host asks for prediction, builder explains mechanism. Keep caveat words ("illustrative").
6. If the slide uses formulas, define variables and units in plain language; prove its key mathematical claims in a companion Lean 4 file and check the proof. Do not make Lean a runtime dependency.
7. Test model in Node (`sim.mjs`), then browser at every step. Confirm leaving slide stops worker.

## Self-review

Any "no": fix before shipping.

- What intuition does reader acquire? One sentence.
- Can reader discover something unexpected?
- Does every control serve the learning objective?
- Is the causal mechanism observable on screen?
- Can the simulation be simpler?
- Does the mental model transfer to another system?

## References

- Podolefsky, Moore & Perkins (2013) — [Implicit Scaffolding in Interactive Simulations](https://arxiv.org/abs/1306.6544). Guide with affordances, constraints, cues, feedback, not instructions.
- Podolefsky, Perkins & Adams (2010) — [Factors Promoting Engaged Exploration with Computer Simulations](https://doi.org/10.1103/PhysRevSTPER.6.020117). Bounded open play; immediate visible response to input.
- De Jong & Van Joolingen (1998) — [Scientific Discovery Learning with Computer Simulations](https://doi.org/10.3102/00346543068002179). Scaffold hypothesis → experiment → conclusion; prompt predictions.
- Bret Victor (2011) — [Explorable Explanations](https://worrydream.com/ExplorableExplanations/). Make claims executable; reader tests the argument.
- Nicky Case (2014) — [Explorable Explanations: Design Patterns](https://blog.ncase.me/explorable-explanations/). Story first, then play with the system.
- Richard Mayer (2017) — [Using Multimedia for E-Learning](https://doi.org/10.1111/jcal.12197). Cut extraneous load: coherence, signaling, spatial contiguity, segmenting.
- John Sterman (2000) — *Business Dynamics*. Stocks, flows, delays, feedback loops; show the stock, not only the flow.
- Uri Wilensky — [NetLogo Models Library](https://ccl.northwestern.edu/netlogo/models/). Simple agent rules → emergence; minimal model that still shows the effect.
- [PhET Interactive Simulations](https://phet.colorado.edu/). Reference implementations: few levers, direct manipulation, invisible quantities made visible.
- [Explorable Explanations Collection](https://explorabl.es/). Design inspiration.
