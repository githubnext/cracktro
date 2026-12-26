---
name: cracktro-simulation
description: Design a Cracktro simulation slide that teaches one causal mental model; pick pattern, parameters, defaults, steps and cues, then self-review. Worker mechanics live in simulator.md.
metadata:
    keywords: simulation design, causal model, teaching, ideation, interactive systems, state space
---

# Simulation slides

Check [band fit](../adventure.md) and [engine map](../adventure-engines.md).

- Search [model catalog](../simulator-catalog.md#model-catalog) first.
  [Other guides](../simulator.md) ·
  [moving a bottleneck](../starter/deck/feature-simulation.js).
- Engineering ([lab](../simulator-engineering.md#engineering-lab)): workflow routing `pipeline`, individual
  decisions `agents`, aggregate feedback `dynamics`, repeated sampling `monteCarlo`.
- Stability, recurrence or changing regimes → [phase analysis](../dynamics.md)
  (`--with phase`). Try a [recipe](../dynamics/recipes.md) against an aligned
  time plot. Use a reviewed law for interventions; a recorded path alone
  cannot answer what would have happened elsewhere.
- Statistics ([lab](../simulator-statistics.md#statistics-lab), [generated statistical catalog](../sim/catalog.md)):
  sample entry `population`, repeated-study uncertainty `inference`, posterior `bayes`,
  prediction `regression`, intervention effect `causal`.
- Adapt config, not worker lifecycle. Compare matched steps/paired trials only.
- Save seed/config with `state.report`. Completed snapshots → `CracktroSim.statistics.dataFrom` /
  `splitFrom` / `powerFrom`. No view calculations ([review lab](../sim/review/index.html),
  [study](../sim/review/review.js)).
- Before controls → [metaphor pass](../metaphors.md#metaphor-pass), catalog recipe (`node metaphors/run.mjs <id>`).

## Decide first

- Evolving process/result computed from reader input → simulate. Fixed beats → steps.
  Decoration → CSS. Known data → bake in.
- One model per slide: "Reader learns X causes Y because Z."

## Rules

- Start near threshold/failure. One mechanism per step (`steps`, `at(n, …)`).
- Show hidden state (queue, capacity, rate), adjacent cause/effect metrics and direct labels.
- Share one lever (slider, toggle, choice, trigger) with steps: `input`/`inputs`
  → `control`/`widget`. Label, bound ranges, tune `speed` for visible effect within ~1 s.
- Predict → manipulate → observe → explain. Prompt on slide/caption before reveal.
  Surface surprises/trade-offs. Never rig results. Explain beside visuals.
- Math for high-school algebra or rusty first-year graduate readers:
  - Prefer descriptive names to Greek letters. Define variables and units plainly beside formulas; use code spans in prose.
  - Answer and meaning → givens and assumptions → formula → substitution → simplification → interpretation and limits. Interleave prose per formula step (`CracktroDeck.explain({ steps })`).
- Prove every formula, threshold claim and underlying `step` rule in companion Lean 4 file ([lean.md](../lean.md)). Never ship Lean in browser.
- Randomness → fixed `seed`. Built-in Reset/Pause/Step/Seek.
- State assumptions; cite faithful behavior and measured rates. Synthetic data visualization → `SYNTHETIC`; conceptual simulation → no label required.
- Reuse `graph.sim` and [graph signals](../animation-graph.md#choose-the-source)
  or low-level `CracktroSim.attach`, `bind`, `onFrame`. Keep slide steps and
  deck CSS. No new framework, library or render engine.
- Side-by-side fixed steps → [`sync: true` and `clock.onFrame`](../simulator-slides.md#synchronized-groups), never independent snapshots.
- Pair hue with label/icon. Never red/green alone.

## Factorio as a design reference

Tutorial/menu simulations: written reference only (Wube Software, Friday Facts 361, 362).

- Separate moving entities from rules (train stops expose reservations and capacity before bottleneck, FFF 361).
- Explain optimization invariant before outcome (belt spacing, FFF 176). Never generalize example benchmarks.
- Model actual talk subject with original work. Never imply Factorio reproduction.
- Never reuse/extract code, assets, screenshots, sounds, music,
  blueprints, maps, scene layouts or UI.

## Ideation patterns

Name one pattern in notes. Plan [reader actions](../interaction-design.md).

| Pattern | Shape |
|---|---|
| What-if | Change parameter → observe outcome |
| Comparison | Same workload, different strategies |
| Emergence | Simple agent rules → collective behavior |
| Saturation | Raise load → expose bottleneck |
| Feedback loop | Reinforcing or balancing effect |
| Failure cascade | Inject failure, watch propagation |
| Threshold | Find tipping point |
| Delay | Stale information → overshoot, oscillation |
| Counterfactual | Replay alternate decision |
| Progressive construction | One mechanism per step |
| Resource competition | Agents compete for scarce resource |
| Prediction challenge | Commit guess → run |

## Build loop

1. Sentence + pattern + faithful/illustrative.
2. Reuse catalog model. None fits → [author worker](../simulator-authoring.md#authoring-a-model). Expose drawn state only.
3. Steps: default regime → lever change → surprising consequence.
4. Bind state to existing DOM/SVG; label units.
5. Captions: host prompts prediction; builder explains mechanism. Keep caveats ("illustrative").
6. Define variables plainly. Check Lean proofs.
7. Test Node (`sim.mjs`) → every browser step → confirm slide exit stops worker.

## Self-review

Require simplest visible mechanism, purposeful controls, discoverable surprise,
one-sentence intuition transferable across systems.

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
