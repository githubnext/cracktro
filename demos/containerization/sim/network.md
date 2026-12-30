# Fictional port network

This standalone worker is an illustrative, entirely synthetic global-network
analogy. Its nodes, capacities, demand, closure and delays are invented; they
are neither historical nor calibrated, and cannot forecast real trade.

## Experiment

Create separate `CracktroSim.create` instances using the reviewed
`network.js` model, the same seed, and these configurations:

| Config | Scenario |
| --- | --- |
| `{ noDisruption: true }` | Baseline without closure |
| `{}` | Hub closure, no alternate |
| `{ redundancy: true }` | Same closure, alternate routing enabled |

Use the existing Node worker harness for an offline experiment:

```js
import { CracktroSim, nodeWorker } from "../../../skills/cracktro/sim.mjs";
const sim = CracktroSim.create({
  name: "ports",
  worker: nodeWorker(new URL("../sim/network.js", import.meta.url)),
  seed: 41,
  config: { redundancy: true },
});
try {
  await sim.ready;
  await sim.step(20);
  // Subscribe to snapshots for the accepted state at the target step.
} finally {
  await sim.close();
}
```

The snippet's paths are relative to a file in `demos/containerization/tests/`.
Browser integrations must use the engine worker and a same-origin model URL.
No scripts or URLs are accepted from participant input.

## Rules and units

One tick is an arbitrary time unit; each container is one synthetic unit.
The directed graph has origin ports A and B, main transshipment hub H,
alternate hub R, and destination ports X and Y. Routes A→H and B→H each
have capacity 8; H→X and H→Y each have capacity 8. Alternate routes A→R,
B→R, R→X and R→Y each have capacity 4. Per-tick handling capacities are
A=8, B=8, H=12, R=6, X=8 and Y=8. Handling means a departure at a
non-destination or a delivery at a destination, not both arrival and
departure. No route or port may exceed its capacity in a tick.

Each tick each of A→X, A→Y, B→X and B→Y generates independently 1, 2 or 3
containers uniformly. Exactly four seeded random draws are made each tick,
regardless of the intervention; equal seeds therefore yield identical
exogenous OD demand at every tick, not just the same total at the end.
An output `demand` entry records cumulative generation per OD.

New demand enters its origin queue before service. Batches retain their
destination and birth tick; old queued batches precede incoming ones. Ports
are processed A, B, H, R, X, Y, with A's incoming batches ordered before B's.
Each movement takes one tick: arrivals cannot be handled until the following
tick. Processing can split a batch at a capacity boundary and bypass a batch
whose route is full, so this is not strict FIFO service. Destination handling
completes delivery; containers remain in port queues until then.

With the default disruption, H is closed for ticks indexed 8–19 inclusive
(published steps 9–20); no container may enter or leave it. With redundancy,
origins send traffic to R instead during closure, subject to alternate
capacities; otherwise it waits at origin. Previously entered hub traffic
waits there, and after reopening new traffic again uses H. Both hubs can
drain after reopening. Run up to 120 ticks; the next step completes the model.

## Reading the snapshots

- `generated = delivered + backlog`; `backlog` includes all undelivered
  stock at every port, including containers that just traversed a route.
- `throughput` is deliveries in the last tick; `delivered` is cumulative.
  `ports` report current stock, last-tick handling, capacity and closure;
  `routes` report last-tick movements and capacity.
- `hubTransfers` and `alternateTransfers` count cumulative entries into H
  and R. Their shares use total entries as denominator (zero if none);
  `rerouteShare` is the alternate share, not the share of all demand delivered.
- `meanDeliveryTime` is mean birth-to-completion time among delivered
  containers only, in ticks. It excludes still-waiting containers; use it
  alongside backlog and throughput. `totalDeliveryTime` is its numerator.
- Compare upstream backlog during closure and its decline after reopening to
  see propagation and recovery. Results depend on the seed and fixed horizon;
  a single paired run is illustrative, not a statistical guarantee.

The model omits geography, sailing times beyond one tick per hop, vessel
schedules, costs, equipment, inventories outside the network, feedback on
demand, real-world port relationships and capacity uncertainty. It does not
represent global shipping quantitatively.
