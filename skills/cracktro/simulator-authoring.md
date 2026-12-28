---
keywords: simulator authoring, model file, worker, testing, performance
---

# Authoring a simulator model

Check the [model catalog](simulator-catalog.md#model-catalog) before writing
a worker. Follow the [architecture rules](simulator.md#architecture).

## Authoring a model

First check the [band opportunity map](adventure-engines.md): identify the discriminating observation and simpler alternative.

For a [phase view](dynamics.md), expose named state variables, units and model
time. Keep run identity, seed and intervention times with accepted snapshots;
don't reconstruct a field from screen coordinates or playback frames. Check
the [reference models](dynamics/models.md) before writing new equations.

Call `CracktroSim.simulator(def)` once in a classic worker script (host-injected
`CracktroSim`, no imports). Save beside the slide or under `assets/`. Resolve
from the slide script **at file load**, not in `build` or `enter`:
`new URL("../assets/sim/queue.js", import.meta.url).href`. Start from
[a working worker](sim/work-queue.js); this is a schema sketch, not its scheduling rules:

```js
/* global CracktroSim */
// Illustrative M/M/1 queue. Assumptions: Poisson arrivals, exponential service.
CracktroSim.simulator({
  service: "talk.sim.v1.Queue",          // fully qualified gRPC service name
  model: "discrete-event",               // fixed-step | discrete-event | event-driven | monte-carlo
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {                               // proto3 messages: field: [number, type, label?]
    Config: { rate: [1, "double"], trace: [2, "string"] },
    State: { queued: [1, "uint32"], served: [2, "uint32"], history: [3, "uint32", "repeated"] },
    InjectRequest: { count: [1, "uint32"] },
    InjectResponse: { queued: [1, "uint32"] },
  },
  enums: { Phase: ["PHASE_UNSPECIFIED", "IDLE", "BUSY"] },  // optional
  config: "Config",
  state: "State",

  async init(config, ctx) { /* acquire data, build internal state */ return internal; },
  peek(internal, ctx) { return nextEventTime; },            // discrete-event only; null = nothing scheduled
  step(internal, ctx) { /* advance one step */ return newTime; },
  publicState(internal, at) { return { queued, served, history }; },
  checkpoint: internal => structuredClone(internal),         // required when checkpointing
  restore: data => structuredClone(data),
  dispose(internal) { /* close handles, abort fetches */ },

  commands: {
    Inject: {
      request: "InjectRequest", response: "InjectResponse",
      handle(internal, req, ctx) { /* mutate */ return { queued }; },
      // when: ["RUNNING", "PAUSED"],  // statuses that accept it (default: any live status)
      // readonly: true,               // a pure query: not journaled for replay
    },
  },

  dt: 1, speed: 1, sliceMs: 8, publishHz: 30, checkpointEvery: 64, maxCheckpoints: 32,
});
```

- Field types: `double`, `float`, `int32`, `uint32`, `int64`, `uint64`, `bool`, `string`,
  `bytes`, a message name, an enum name, or `google.protobuf.Any`. Labels `repeated` or
  `optional`; no maps (use a repeated message). Unknown fields and wrong types are rejected both
  ways with `INVALID_ARGUMENT`.
- Models are `.js` ES modules loaded in dedicated module workers. Register with `CracktroSim.simulator()` at module scope.

### Reader inputs

Declare one `input` message. The client renders controls from `inputs` and uses the `Input` RPC.

```js
types: { Input: { agents: [1, "uint32"], burst: [2, "uint32"] } },
input: "Input",
inputs: {
  agents: { label: "Agents", min: 1, max: 8, default: 1 },                   // number → RANGE slider
  burst: { label: "Send 10 issues", trigger: true, min: 1, max: 50, default: 10 }, // trigger → button
  // bool → TOGGLE checkbox; enum → CHOICE select. Optional: step, unit, help,
  // control (presentation hint for the knob kit, see "Knob control kit").
},
onInput(internal, values, ctx) { /* apply only the fields present */ },
```

- One `inputs` entry per `optional` field (number, `bool`, enum). Send changes only.
  Numbers: `min < max`; bounds violation → `OUT_OF_RANGE`.
- Non-`trigger` → `default` after every `init` (including `Reset`/replay); publish in
  snapshot `inputs`. Triggers one-shot, never stored.
- Journal inputs like commands for backward seek. `onInput` return object merges
  into published `inputs`. See [knob kit](simulator-knobs.md).

### Internal versus public state

Return internal buffers, events and indexes from `init`. Publish only
`publicState(internal, at)` matching `State`. Keep snapshots to a few KB
(complete, never patches). Throttle with `publishHz` or `maxRateHz`.

### Acquiring data

Worker `init`: `fetch()` trace/JSONL, parse, index. Pass URLs or short text via `config`.
Call `ctx.token.throwIfCancelled()` between chunks to cancel on leave.
Throw → structured Initialize error.

### The clock

Logical time is independent of wall-clock time and frame rate; `ctx.time` and `ctx.step` are the
current position. `model` selects how `Start` advances it:

| Model | Next time | Typical use |
|---|---|---|
| `fixed-step` | `time + dt` | Physics, tick-based systems |
| `discrete-event` | `peek()` (next scheduled event); the clock jumps to it | Queues, schedulers, trace replay |
| `event-driven` | Only on `Step` or commands; `Start` does not free-run past `peek()` | Protocol state machines driven by the presenter |
| `monte-carlo` | `time + dt`; one step is one batch of samples | Estimators, sampling |

- `step` returns the new time (never backwards), `undefined` (default) or `false` (run
  `COMPLETED`).
- At `speed` 1, one logical unit = one wall second. `SetSpeed` accepts any positive value including
  `Infinity` (as fast as the slice budget allows); `capabilities.maxSpeed` caps it.
- `Step(count)` and `Seek({time} | {step})` work while paused and return the position reached.
  `Seek` also returns `exact`, `reproducible` and a `reason` (e.g. event-driven model with nothing
  scheduled, run completed first, forward-only model asked to go back).

### Capabilities

Declare only what the model supports; nothing is required.

| Capability | Meaning | Host behaviour |
|---|---|---|
| `deterministic` | Same seed + same commands give the same states | Seek reports `reproducible: true` |
| `checkpointing` | `checkpoint`/`restore` provided | Checkpoint every `checkpointEvery` steps, keeping at most `maxCheckpoints` |
| `backwardSeek` | Seeking to an earlier position is allowed | Restore the nearest earlier checkpoint (or re-init) and roll forward |
| `replay` | Commands are journaled with their positions | Mutating commands are re-applied at the same positions when rolling forward |

- Deterministic → `ctx.random()` only. Otherwise leave `deterministic` off; seeks may diverge.
- No checkpoints → rewind replays from start. Each checkpoint costs one `structuredClone` of internal state.

### Cancelable computation

The host runs steps in `sliceMs` (8 ms) slices and yields between them so `Pause`, `Cancel`,
`Dispose` and deadlines get through. Long steps must yield:

```js
async step(s, ctx) {
  for (let i = 0; i < s.batch; i++) {
    sample(s, ctx.random);
    if ((i & 0xffff) === 0 && ctx.shouldYield()) await ctx.yield(); // throws if cancelled
  }
}
```

`ctx.token` is the cancellation token for the run and current call (`cancelled`, `reason`,
`onCancel(fn)`, `throwIfCancelled()`). A step that never yields delays control messages until it
returns; on slide leave its worker is terminated after `closeTimeout` (default 250 ms).

## Testing

Test in Node with the same worker protocol (from the skill directory, ES module):

```js
import assert from "node:assert/strict";
import { CracktroSim, nodeWorker } from "./sim.mjs";
const sim = CracktroSim.create({ name: "q", worker: nodeWorker("sim/work-queue.js"), seed: 7 });
try {
  await sim.ready;
  await sim.commands.Inject({ count: 8 });
  assert.equal((await sim.step(10)).position.step, 10);
} finally {
  await sim.close();
}
```

Cover the domain RPCs, a seek (and its `reason` when inexact), identical state after a backward
seek for deterministic models, and prompt `close()` during a long step. References:
`engine/sim.test.mjs` (contract, clock, cancellation, deadline, backpressure, cleanup);
`engine/sim.browser.test.mjs` (slide lifecycle in Chrome, main-thread responsiveness with three
heavy simulators; prerequisites in `perf.md`).

Run only reviewed model files in the Node harness. A `worker_threads` worker is not a
security boundary, and Node's permission flags do not apply to browser workers.
See [script isolation](script-isolation.md) for the host controls needed when testing deck code.

## Performance and limitations

Limit each slide to a handful of simulators; each uses a separate OS thread.
