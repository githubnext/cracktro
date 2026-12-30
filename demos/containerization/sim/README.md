# Terminal simulator

`terminal.js` is a **synthetic, uncalibrated illustration**, not a model of an
actual port or historical productivity. Load it as a CracktroSim worker. Cargo
units are abstract and comparable between modes; no real-world units, costs, or
causal claims are implied.

Configuration (all fields optional):

| Field | Default | Range | Meaning |
|---|---:|---:|---|
| `mode` | `container` | `container`, `breakbulk` | Handling method |
| `demand` | 4 | 0–24 | Average vessels per 24 simulated hours |
| `gateDemand` | 18 | 0–48 | Average export trucks per 24 simulated hours |
| `cranes` | 2 | integer 1–8 | Simultaneously active vessel cranes |
| `berths` | 2 | integer 1–8 | Simultaneously berthed vessels |
| `yardCapacity` | 30 | integer 1–200 | Cargo units including reserved intake slots |
| `railShare` | 0.3 | 0–1 | Probability each import unit takes rail |
| `outboundCapacity` | 12 | integer 1–24 | Maximum outbound crane loads started by each vessel |
| `yardPriority` | `ARRIVAL_ORDER` | `ARRIVAL_ORDER`, `EXPORTS_FIRST`, `TRANSSHIPMENT_FIRST` | Which eligible export/transshipment cargo is selected first for outbound vessel loading |
| `horizon` | 72 | 1–168 | Simulated hours |

Vessel and gate interarrival intervals are independently seeded and uniformly
jittered by ±25% around their respective `24/demand` hours. Vessels carry 12–24
units uniformly, each independently assigned 25% transshipment or otherwise
import. Every gate arrival is one truck carrying one export unit. The worker
generates the entire vessel and gate traces, classes and route draws before
operations. Same seed, demand, gate demand and horizon give identical traces
across modes and capacity choices; changing rail share uses the same underlying
route draws but changes assigned import routes. Traces are bounded by the rates
and horizon.

## Reader inputs

The model file exposes CracktroSim `Input` descriptors; a host must attach controls
to them. The terminal operations slide supplies native accessible controls.
At initialization, published input values reflect the supplied configuration,
not the descriptor's generic defaults. Inputs are journaled for deterministic
rewind and replay.

* `cranes`, `berths`, and `yardCapacity` use the configuration ranges above.
  Increases take effect immediately. Decreases stop new allocations above the
  requested limit immediately but never interrupt in-flight work, evict berthed
  vessels, or discard cargo. `cranes`, `berths`, and `yardCapacity` in state
  are effective limits, temporarily raised to cover existing obligations;
  `requestedCranes`, `requestedBerths`, and `requestedYardCapacity` show the
  targets. The effective limits fall as obligations drain.
* `craneOutage` immediately prevents new crane lifts. Existing lifts finish;
  effective `cranes` drains to zero. Ending the outage immediately permits
  dispatch up to the requested crane count.
* `outboundCapacity` changes the per-vessel limit on outbound loads that may
  be started. Lowering it never interrupts a load already in progress; raising
  it permits more loads only while the vessel remains berthed. The original
  limit of 12 is the no-intervention default.
* `yardPriority` is a selection rule for the next eligible export or
  transshipment unit picked for an outbound crane load. `ARRIVAL_ORDER`
  preserves first-in order, `EXPORTS_FIRST` prefers exports, and
  `TRANSSHIPMENT_FIRST` prefers transshipment. Ties remain in arrival order.
  This does not model spatial storage, stack access, or cargo positions.
* `railShare` changes the assignment of imports on **future unload completions**,
  including lifts already started. Cargo already in the yard retains its
  assigned route. `arrivals.railCargo` on the seeded plan remains its initial
  planned count; an added vessel records its planned share when scheduled.
  Neither changes the original seeded exogenous trace.
* `gateBurst` is a one-shot trigger adding 1–10 export trucks immediately at the
  current logical time. Up to 100 burst trucks are allowed per run; requests
  exceeding that limit or made at/after the horizon fail without mutation.
  `burstArrivals` records one timestamp per added truck. `gateArrivals` remains
  the original seeded schedule. A burst does not consume random draws.
* `vesselBurst` schedules 1–3 additional inbound vessels at quarter-hour
  intervals after the current logical time. Each carries exactly 9 import and
  3 transshipment units, with deterministic route values; no random draw is
  consumed. At most 12 added vessels are allowed per run, and the complete
  burst is rejected if its schedule reaches the horizon. `vesselBurstArrivals`
  records scheduled times. The seeded `arrivals` trace is unchanged in the
  no-intervention baseline; added vessels appear in that published plan only
  after a burst is requested.

Settings apply and dispatch at the input's logical time, independently of
animation. An input before the horizon can start work whose completion is at or
beyond the horizon; as with all other work, that completion is not processed.
Reset restores the config and seeded traces; a new intervention after rewinding
forks the journal. `peakYardReserved` is a historical high-water mark, so after
a capacity decrease it can exceed both the current target and effective limit.

Vessels wait for a berth and unload imports and transshipment into the shared
yard. Gate trucks queue outside; a single gate server admits one export in 0.3
hours. A crane or gate server reserves a yard slot before admitting cargo. Yard
slots remain occupied during outbound loading and ground departures. Imports
leave through one truck server (0.5 hours/unit) or one rail server (0.8
hours/unit). Exports and transshipment need an outbound crane lift onto a
berthed vessel; transshipment cannot load onto its own inbound vessel. A vessel
can load at most 12 outbound units and departs after all inbound cargo and
started loads complete. The per-vessel limit is configurable up to 24 and
defaults to 12. It does not wait for future cargo. Completed outbound
lifts count as departure from the modeled terminal, even if the vessel is still
berthed. One crane takes 0.25 hours per lift (container) or 1 hour (breakbulk).
Available outbound loads have priority over inbound lifts; vessels, gate trucks
are otherwise chosen in arrival order. The selected yard priority only changes
which eligible export/transshipment unit is picked; it makes no claim about
physical storage positions. Scarce yard space can stall the system, including
indefinitely until the bounded horizon.

There are no specific destinations, vessel compatibility or schedules, export
trucks leaving after unloading, vehicle transit, train batching, failures,
shifting, empty containers, or costs. Events at or after the horizon do not
complete. This intentionally simple dispatch policy is not operational advice.

`arrivals` and `gateArrivals` are complete planned traces; the `*Arrived`
counts include only events processed by the current time. `gateWaiting`
includes any truck currently being served. At every event:

```
importArrived = importOnVessels + importYard + importDeparted
exportArrived = gateWaiting + exportYard + exportDeparted
transshipmentArrived = transshipmentOnVessels + transshipmentYard + transshipmentDeparted
arrived = onVessels + gateWaiting + yard + departed
handled = yard + departed
yardReserved = yard + unloadingCranes + gateBusy <= yardCapacity
```

`handled` counts first entry to the yard, including gate admissions;
`transshipmentSecondLifts` counts completed outbound transshipment lifts.
`departed` comprises ground import departures and outbound vessel lifts.
`peakYardReserved` is the high-water mark, including reservations.

`laborHours` integrates active crane crews (4 people for container, 12 for
breakbulk), one person per active ground departure server and one at the gate;
it excludes idle staff. `handlingMoves` counts completed crane lifts (1 for
container, 5 for breakbulk), gate admissions and ground departures (1 or 2
respectively). `meanTurnaround` averages hours from arrival to release of the
berth **only for completed vessels**, and is zero if none completed.
`bottleneck` names the largest accumulated pressure duration, or `none`: queued
vessels, unavailable cranes with eligible work waiting, yard full blocking intake,
imports waiting for ground departure, or trucks waiting for gate service.
Durations may overlap; they are diagnostics, not causal attribution. Published
state uses logical time, not animation frames.
