# Simulator protocol and diagnostics

Load to work on the simulator wire contract, backpressure, or to debug a running simulator.

## Protocol

Strict gRPC service `cracktro.sim.v1.Simulator`, generated to `engine/sim.proto` (`node -e` with
`CracktroSim.toProto` regenerates it; a test fails on drift).

- Unary: `Initialize`, `Start`, `Pause`, `Resume`, `Reset`, `Step`, `Seek`, `SetSpeed`, `Cancel`,
  `Dispose`, `Inspect`, `Input`. Server-streaming: `WatchState`.
- `Initialize` returns the model's `inputType` and `inputs` (`InputDescriptor`: name, label, kind
  `RANGE`/`TOGGLE`/`CHOICE`/`TRIGGER`, min, max, step, default, unit, help, choices, control).
  `Input` carries values as `google.protobuf.Any` and returns what was `applied`; models without an
  input answer `UNIMPLEMENTED`.
- Each model's domain methods form a second service (its `service` name), described as `.proto`
  text in `InitializeResponse.descriptor`.
- Every `StateSnapshot` carries `instanceId`, `runId`, monotonic `sequence`, `position` (logical
  `time`, `step`), `status`, complete `state` as `google.protobuf.Any`, plus `coalesced`,
  `dropped`, `computeMs`.

### Wire format

Local `postMessage`; **every frame is JSON text**:

```json
{"cs":1,"k":"call","id":7,"m":"/cracktro.sim.v1.Simulator/Seek","t":2000,"p":{"step":"40"}}
```

| Kind `k` | Direction | Fields |
|---|---|---|
| `call` | client → worker | `id` correlation, `m` full method path, `t` deadline in ms, `p` request |
| `msg` | worker → client | `id`, `p` response or stream message |
| `end` | worker → client | `id`, `s` status code and message (OK ends a stream) |
| `cancel` | client → worker | `id` |
| `ack` | client → worker | `id`, `n` stream credits |
| `load` | client → worker | First frame: `file`, the same-origin model URL the worker imports |
| `fatal`, `ready` | worker → client | Worker-level failure; bootstrap complete |

- Proto3 JSON mapping: lowerCamel names, 64-bit integers as decimal strings, enums by name, `bytes`
  as base64, non-finite doubles as `"NaN"`/`"Infinity"`, `Any` as
  `{"@type": "type.googleapis.com/pkg.Type", ...}`. No binary encoding, structured-clone objects or
  transferables.
- Not wire-compatible with gRPC: no HTTP/2, headers, trailers, metadata or compression; deadlines
  are relative ms; flow control is credit-based `ack` frames. Status codes and names are gRPC's
  (`INVALID_ARGUMENT`, `DEADLINE_EXCEEDED`, `CANCELLED`, `FAILED_PRECONDITION`, `UNAVAILABLE`,
  `INTERNAL`, …) and surface as `SimError` with `code`, `codeName`, `method`.

### Backpressure

`WatchState` is credit-based: the client grants a `window` of credits and re-grants only after its
consumer has run. Without credit the worker keeps only the newest snapshot (`coalesce`, default)
and counts the rest in `coalesced`. `delivery: {mode: "queue", maxQueue}` keeps up to `maxQueue`
client-side and counts overflow in `dropped`. `maxRateHz` caps the rate. Memory is bounded in both
modes.

## Diagnostics

`CracktroSim.diagnostics()` lists every live instance: locator `<slideId>/<name>@step=N`, status,
position, RPC counts and durations, compute time, snapshot sizes and rate, coalesced/dropped
counts, termination events. `verify/diagnose.mjs` snapshots include it under `simulators` (see
`diagnose.md`).

- `CracktroSim.find("slide/name")` returns a handle; `CracktroSim.goto("slide/name@step=40")`
  navigates and seeks.
- `CracktroSim.instrument(true)` (or debug logger namespaces `cracktro:sim:rpc` /
  `cracktro:sim:snap`) enables the per-call log and snapshot size tracking (off by default).
- While instrumented, User Timing measures `cracktro-sim <slide/name> <Method>` (per RPC) and
  `cracktro-sim <slide/name> frame` are recorded. A simulator created while instrumented (or with
  `marks: true`) also measures `cracktro-sim <service> init`, `slice` (detail: steps, time) and
  `input` in the worker. View in DevTools Performance → Timings, or
  `performance.getEntriesByType("measure")`.
- `record: true` with `recordLimit: N` keeps a bounded worker log of commands and snapshots,
  returned by `inspect()`, for debugging nondeterministic runs.
