---
keywords: micro-simulators, CracktroSim, worker models, setup, faithful, illustrative
---

# Micro-simulators

Design the slide first with [simulation/SKILL.md](simulation/SKILL.md).
Run the model in a worker; render and animate published state on the slide.
Leave orchestration, transport, clock and lifecycle to Cracktro.

For [adaptive sound](soundtrack.md) and visuals, use a [graph signal](animation-graph.md#choose-the-source)
from a numeric state field, e.g. `graph: { sim, signals: { load:
{ from: "q.stages.0.queued", input: [0, 5] } } }` with model `q` in `sim.sims`.
For a custom aggregate, expose it through `graph.inputs()` only after
accepting the model frame. Never schedule a sound on a seek request or
infer a result from a running animation.

Sources: `engine/sim.js` (window and worker sides), `engine/sim.proto` (generated contract),
`engine/knobs.js` (control kit), `sim.mjs` (Node test helper), `sim/` (reference models, example
slides). The starter's `feature-simulation` slide uses the pipeline worker.

## Load only what the task needs

| When you need to… | Load |
|---|---|
| Find a recognizable world for a mechanism, with a runnable recipe and where the analogy breaks | [metaphors.md](metaphors.md), then `node metaphors/catalog.mjs search` |
| Place a live simulation over a still image without baking in the outcome | [Image-backed simulation](simulator-slides.md#image-backed-simulation) |
| Pick a built-in model for a teaching point; run the examples; check clock/replay/`sync` support | [simulator-catalog.md](simulator-catalog.md) (Model catalog) |
| Configure `pipeline` (stages, workflow graphs, TLC), `agents`, `dynamics`, `monteCarlo`, or sampling distributions; Engineering lab | [simulator-engineering.md](simulator-engineering.md) |
| Analyze trajectories, stability or regime changes; distinguish recorded observations from model dynamics | [CracktroDynamics](dynamics.md) (`--with phase`), [story recipes](dynamics/recipes.md) |
| Use or compose `population`, `inference`, `bayes`, `regression`, `causal`; Statistics lab | [simulator-statistics.md](simulator-statistics.md), then the method guide in [sim/catalog.md](sim/catalog.md) |
| Simulate heat, diffusion, advection or reaction along a line; road traffic and metering (`pde1d`) | [simulator-pde.md](simulator-pde.md) |
| 2D physics: gravity, collisions, joints, pulleys, the motion lab; pair physics with Lean and MathML; regenerate physics laws | [simulator-physics.md](simulator-physics.md) |
| Write a custom model: schema, reader inputs, clock, capabilities, cancellation; test it; performance limits | [simulator-authoring.md](simulator-authoring.md) |
| Attach simulators to a slide: handle API, synchronized groups, "Show the math", slider-first experiment, lifecycle guarantees | [simulator-slides.md](simulator-slides.md) |
| Knob control kit: knobs, dials, faders, bands, switches, buttons | [simulator-knobs.md](simulator-knobs.md) |
| Protocol, wire format, backpressure, diagnostics and perf markers | [simulator-protocol.md](simulator-protocol.md) |

## Setup

Reference `CracktroSim` or `sim.js` in `index.html`, `deck.js` or `deck/<id>.js`,
or scaffold with `--with sim`. Scaffold copies `sim.js` and `knobs.js` and inserts
`sim.js` after `runtime.js` on new or existing pages. It stays idle until attachment.
Never load worker or model files as page scripts.

## When to use one

- **Use** for evolving processes (queues, retries, sampling, trace replay), computed
  responses to inputs or work that would stall the main thread.
- **Don't** simulate fixed beats (use steps), decoration (CSS or existing animation)
  or known data (bake it in).

## Faithful or illustrative

Label in header comment and speaker notes:

- **Faithful**: import or port real algorithm. Cite `// Source: owner/repo@sha:path/file.ts`.
- **Illustrative**: list simplifications, distributions, rates and omissions. Never claim measurements.

Measured parameters need the same provenance as other data (`data-refresh.md`, `content-rules.md`).

## Architecture

```mermaid
flowchart LR
  subgraph Main thread
    S[Slide enter / leave] --> A[CracktroSim.attach]
    A --> H[Typed handle: commands, latest, subscribe, bind, onFrame]
    H --> D[Diagnostics registry]
  end
  subgraph Worker per simulator
    V[serve: contract checks, deadlines, cancellation] --> M[Host: clock, checkpoints, journal, publication]
    M --> U[Author model: init, step, commands]
  end
  H <-- JSON frames over postMessage --> V
```

- One dedicated worker, run id and state per simulator. Independent clock/lifecycle
  unless shared by [synchronized group](simulator-slides.md#synchronized-groups).
- Worker unavailable → `create` fails `UNAVAILABLE`. Never run model on main thread.
- `model`: separate same-origin `.js` file only. No inline code. Function, cross-origin,
  `blob:`, `data:` or non-`.js` URL → `create` fails `INVALID_ARGUMENT`.
- Start `sim.js` as a module worker. It rechecks the same-origin model URL from
  the worker URL before import. RPC messages cannot select code. CSP: `worker-src 'self'`, no `blob:`.
