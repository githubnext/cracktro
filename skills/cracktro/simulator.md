# Micro-simulators

A micro-simulator is a small model running in its own Web Worker and publishing state to a slide.
Cracktro owns orchestration, communication, clock, state delivery and lifecycle; the author owns
the model; the slide owns rendering and animation. Design the slide first with
[simulation/SKILL.md](simulation/SKILL.md).

For [adaptive sound](soundtrack.md) and visuals, use an [experience signal](experience.md)
from a numeric state field. For a custom aggregate, publish it in
`ambientInputs()` only after accepting the model frame. Never schedule a
sound on a seek request or infer a result from a running animation.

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
| Use or compose `population`, `inference`, `bayes`, `regression`, `causal`; Statistics lab | [simulator-statistics.md](simulator-statistics.md), then the method guide in [sim/catalog.md](sim/catalog.md) |
| Simulate heat, diffusion, advection or reaction along a line; road traffic and metering (`pde1d`) | [simulator-pde.md](simulator-pde.md) |
| 2D physics: gravity, collisions, joints, pulleys, the motion lab; pair physics with Lean and MathML; regenerate physics laws | [simulator-physics.md](simulator-physics.md) |
| Write a custom model: schema, reader inputs, clock, capabilities, cancellation; test it; performance limits | [simulator-authoring.md](simulator-authoring.md) |
| Attach simulators to a slide: handle API, synchronized groups, "Show the math", slider-first experiment, lifecycle guarantees | [simulator-slides.md](simulator-slides.md) |
| Knob control kit: knobs, dials, faders, bands, switches, buttons | [simulator-knobs.md](simulator-knobs.md) |
| Protocol, wire format, backpressure, diagnostics and perf markers | [simulator-protocol.md](simulator-protocol.md) |

## Setup

The scaffold copies `sim.js` (and `knobs.js`) when `index.html`, `deck.js` or `deck/<id>.js`
references `CracktroSim` or `sim.js`, or with `--with sim`; a new `index.html` loads it right after
`runtime.js`. The scaffold also adds the `sim.js` tag after `runtime.js` on an existing page when
needed. It stays idle until a slide attaches a simulator. Load only `sim.js` on the page: never load
worker or model files as page scripts.

## When to use one

- **Use** for a *process* the audience watches evolve (queueing, protocol exchanges, retries,
  scheduling, sampling, replaying a recorded trace), computed responses to reader inputs, or
  computation heavy enough to stall the main thread.
- **Don't** for a fixed sequence of beats (slide steps), decorative motion (CSS or existing
  animation) or data known ahead of time (bake it into the slide).

## Faithful or illustrative

State which, in a header comment and in the speaker notes:

- **Faithful**: implements the real algorithm. Prefer importing or porting the project's code
  (scheduler, parser, state machine); cite `// Source: owner/repo@sha:path/file.ts`.
- **Illustrative**: simplified to show a behaviour. Say so, list assumptions (distributions, rates,
  ignored effects), never present its numbers as measurements.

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

- Every simulator gets its own dedicated worker with an independent clock and lifecycle. A
  [synchronized group](simulator-slides.md#synchronized-groups) shares clock and lifecycle but keeps
  each worker, run id and state separate.
- Nothing runs on the main thread, not even as a fallback: if a Worker cannot be created, `create`
  fails with `UNAVAILABLE`.
- A model is always its own file, never code inside a slide. `model` is the URL of a same-origin
  `.js` file; `create` refuses a function, or a cross-origin, `blob:`, `data:` or non-`.js` URL,
  with `INVALID_ARGUMENT`.
- The worker is `sim.js` itself, started with `new Worker(<sim.js URL>)`. Its first frame names the
  model file, which it checks again and loads with `importScripts`. Nothing is built from strings,
  so a deck can serve a Content-Security-Policy of `worker-src 'self'` with no `blob:`.
