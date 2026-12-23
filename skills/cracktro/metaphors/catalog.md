---
keywords: metaphor catalog, mechanisms, observable, teaching objectives, engine, families
---

# Visual metaphor catalog

Generated from `metaphors/families/*.json`; regenerate from the skill directory with
`node metaphors/catalog.mjs`. 44 metaphors in 14 mechanism families.
Use it during the [metaphor pass](../metaphors.md#metaphor-pass). Search instead of reading the whole file:

```sh
node metaphors/catalog.mjs search bottleneck --signal queue
node metaphors/catalog.mjs search --engine dynamics --family feedback
node metaphors/catalog.mjs show canal-locks
node metaphors/run.mjs canal-locks
```

Every recipe is a declarative config for an existing engine. `run.mjs` runs the baseline and the
intervention with seed 42 and prints the observables, so check the prediction before building a slide.
Numbers are illustrative model output, never measurements.

## Index by mechanism

| Mechanism | Metaphors |
|---|---|
| accumulation | [language-learner](#language-learner), [bathtub](#bathtub) |
| acknowledgment | [registered-post](#registered-post) |
| advection | [river-dye-release](#river-dye-release) |
| allocation | [car-wash-crew](#car-wash-crew) |
| averaging | [galton-board](#galton-board) |
| balancing | [car-wash-crew](#car-wash-crew) |
| balancing loop | [predator-prey-island](#predator-prey-island) |
| base rate | [smoke-alarm](#smoke-alarm) |
| Bayesian learning | [rookie-free-throws](#rookie-free-throws) |
| Bayesian update | [smoke-alarm](#smoke-alarm) |
| best of n | [metal-detector-sweep](#metal-detector-sweep) |
| blocking | [relay-baton-handoff](#relay-baton-handoff) |
| bottleneck | [canal-locks](#canal-locks), [car-wash-crew](#car-wash-crew) |
| boundary flux | [warm-metal-rod](#warm-metal-rod) |
| buffer | [water-tower-outage](#water-tower-outage) |
| cascade | [forest-fire](#forest-fire) |
| causal effect | [hospital-league-table](#hospital-league-table) |
| central limit | [galton-board](#galton-board) |
| confounding | [hospital-league-table](#hospital-league-table) |
| congestion | [highway-on-ramps](#highway-on-ramps) |
| conservation | [warm-metal-rod](#warm-metal-rod) |
| contagion | [forest-fire](#forest-fire), [village-flu](#village-flu) |
| contention | [office-printer](#office-printer), [parking-garage](#parking-garage) |
| cooperation | [snow-shoveling-street](#snow-shoveling-street) |
| critical path | [construction-critical-path](#construction-critical-path) |
| debt | [workshop-tool-maintenance](#workshop-tool-maintenance) |
| decay | [language-learner](#language-learner) |
| defense in depth | [two-key-vault](#two-key-vault) |
| degradation | [whisper-chain](#whisper-chain) |
| delay | [shower-temperature](#shower-temperature), [warehouse-reorder](#warehouse-reorder) |
| delayed payoff | [workshop-tool-maintenance](#workshop-tool-maintenance) |
| depletion | [water-reservoir-rationing](#water-reservoir-rationing) |
| diffusion | [village-rumor](#village-rumor), [warm-metal-rod](#warm-metal-rod) |
| diminishing returns | [metal-detector-sweep](#metal-detector-sweep) |
| dispersion | [river-dye-release](#river-dye-release) |
| emergence | [schelling-neighborhoods](#schelling-neighborhoods) |
| equilibrium | [language-learner](#language-learner), [bathtub](#bathtub) |
| error trade-off | [courtroom-verdict](#courtroom-verdict) |
| evidence accumulation | [rookie-free-throws](#rookie-free-throws) |
| false positives | [smoke-alarm](#smoke-alarm) |
| flow control | [highway-on-ramps](#highway-on-ramps) |
| fork-join | [kitchen-pass](#kitchen-pass) |
| generalization | [tailors-fitting](#tailors-fitting) |
| handoff | [relay-baton-handoff](#relay-baton-handoff) |
| herd immunity | [village-flu](#village-flu) |
| imitation | [snow-shoveling-street](#snow-shoveling-street) |
| independent checks | [two-key-vault](#two-key-vault) |
| investment | [workshop-tool-maintenance](#workshop-tool-maintenance) |
| joint probability | [two-key-vault](#two-key-vault) |
| latency | [assembly-line](#assembly-line), [kitchen-pass](#kitchen-pass) |
| learning curve | [blacksmith-apprentices](#blacksmith-apprentices) |
| load balancing | [supermarket-checkouts](#supermarket-checkouts) |
| local preference | [schelling-neighborhoods](#schelling-neighborhoods) |
| mentorship bottleneck | [blacksmith-apprentices](#blacksmith-apprentices) |
| negative feedback | [shower-temperature](#shower-temperature) |
| noise accumulation | [whisper-chain](#whisper-chain) |
| nonlinear waiting | [coffee-shop-rush](#coffee-shop-rush) |
| nonlinearity | [breaking-wave](#breaking-wave) |
| nonresponse | [street-corner-poll](#street-corner-poll) |
| oscillation | [shower-temperature](#shower-temperature), [predator-prey-island](#predator-prey-island) |
| outage | [water-tower-outage](#water-tower-outage) |
| overfitting | [tailors-fitting](#tailors-fitting) |
| overharvesting | [fishing-fleet](#fishing-fleet) |
| overshoot | [warehouse-reorder](#warehouse-reorder) |
| overuse | [village-commons](#village-commons) |
| panic contagion | [bank-run](#bank-run) |
| parallelism | [construction-critical-path](#construction-critical-path) |
| peak | [village-flu](#village-flu) |
| percentiles | [morning-commute](#morning-commute) |
| percolation | [forest-fire](#forest-fire) |
| prior strength | [rookie-free-throws](#rookie-free-throws) |
| queue | [canal-locks](#canal-locks), [supermarket-checkouts](#supermarket-checkouts), [coffee-shop-rush](#coffee-shop-rush), [office-printer](#office-printer) |
| random search | [metal-detector-sweep](#metal-detector-sweep) |
| rationing | [water-reservoir-rationing](#water-reservoir-rationing) |
| recovery | [water-tower-outage](#water-tower-outage) |
| refractory period | [standing-ovation](#standing-ovation) |
| regularization | [tailors-fitting](#tailors-fitting) |
| reinforcing loop | [predator-prey-island](#predator-prey-island) |
| reliability | [registered-post](#registered-post) |
| renewable resource | [fishing-fleet](#fishing-fleet) |
| reserve depletion | [bank-run](#bank-run) |
| retry | [registered-post](#registered-post) |
| rework | [assembly-line](#assembly-line) |
| routing | [supermarket-checkouts](#supermarket-checkouts) |
| sampling design | [street-corner-poll](#street-corner-poll) |
| sampling distribution | [galton-board](#galton-board) |
| saturation | [village-rumor](#village-rumor) |
| scarcity | [parking-garage](#parking-garage) |
| schedule risk | [construction-critical-path](#construction-critical-path) |
| segregation | [schelling-neighborhoods](#schelling-neighborhoods) |
| selection bias | [street-corner-poll](#street-corner-poll) |
| self-fulfilling expectation | [bank-run](#bank-run) |
| self-steepening | [breaking-wave](#breaking-wave) |
| serial reliability | [whisper-chain](#whisper-chain) |
| shared resource | [office-printer](#office-printer), [village-commons](#village-commons) |
| shared stock | [water-reservoir-rationing](#water-reservoir-rationing) |
| shock formation | [breaking-wave](#breaking-wave) |
| Simpson's paradox | [hospital-league-table](#hospital-league-table) |
| skill accumulation | [blacksmith-apprentices](#blacksmith-apprentices) |
| social contagion | [standing-ovation](#standing-ovation) |
| social norm | [snow-shoveling-street](#snow-shoveling-street) |
| statistical power | [courtroom-verdict](#courtroom-verdict) |
| stifling | [village-rumor](#village-rumor) |
| stock and flow | [bathtub](#bathtub) |
| sum of uncertain durations | [morning-commute](#morning-commute) |
| supply line | [warehouse-reorder](#warehouse-reorder) |
| sustainable yield | [fishing-fleet](#fishing-fleet) |
| synchronization | [kitchen-pass](#kitchen-pass), [relay-baton-handoff](#relay-baton-handoff) |
| tail risk | [morning-commute](#morning-commute) |
| threshold | [standing-ovation](#standing-ovation), [courtroom-verdict](#courtroom-verdict) |
| throughput | [canal-locks](#canal-locks), [highway-on-ramps](#highway-on-ramps), [assembly-line](#assembly-line) |
| tragedy of the commons | [village-commons](#village-commons) |
| transport delay | [river-dye-release](#river-dye-release) |
| turnover | [parking-garage](#parking-garage) |
| utilization | [coffee-shop-rush](#coffee-shop-rush) |

## Index by observable

| Signal | Metaphors |
|---|---|
| backlog | [warehouse-reorder](#warehouse-reorder) |
| bias | [street-corner-poll](#street-corner-poll), [hospital-league-table](#hospital-league-table) |
| effect | [hospital-league-table](#hospital-league-table) |
| error | [tailors-fitting](#tailors-fitting), [street-corner-poll](#street-corner-poll), [courtroom-verdict](#courtroom-verdict), [whisper-chain](#whisper-chain) |
| estimate | [metal-detector-sweep](#metal-detector-sweep), [morning-commute](#morning-commute), [smoke-alarm](#smoke-alarm), [rookie-free-throws](#rookie-free-throws), [two-key-vault](#two-key-vault) |
| latency | [assembly-line](#assembly-line), [supermarket-checkouts](#supermarket-checkouts), [coffee-shop-rush](#coffee-shop-rush), [kitchen-pass](#kitchen-pass), [construction-critical-path](#construction-critical-path), [relay-baton-handoff](#relay-baton-handoff), [registered-post](#registered-post) |
| oscillation | [shower-temperature](#shower-temperature), [warehouse-reorder](#warehouse-reorder), [predator-prey-island](#predator-prey-island) |
| peak | [standing-ovation](#standing-ovation), [breaking-wave](#breaking-wave), [village-flu](#village-flu) |
| queue | [canal-locks](#canal-locks), [highway-on-ramps](#highway-on-ramps), [assembly-line](#assembly-line), [supermarket-checkouts](#supermarket-checkouts), [coffee-shop-rush](#coffee-shop-rush), [office-printer](#office-printer), [kitchen-pass](#kitchen-pass), [parking-garage](#parking-garage), [car-wash-crew](#car-wash-crew) |
| rate | [highway-on-ramps](#highway-on-ramps), [workshop-tool-maintenance](#workshop-tool-maintenance), [snow-shoveling-street](#snow-shoveling-street), [fishing-fleet](#fishing-fleet), [schelling-neighborhoods](#schelling-neighborhoods), [blacksmith-apprentices](#blacksmith-apprentices), [language-learner](#language-learner), [courtroom-verdict](#courtroom-verdict), [two-key-vault](#two-key-vault), [whisper-chain](#whisper-chain), [registered-post](#registered-post), [bathtub](#bathtub), [river-dye-release](#river-dye-release) |
| resource | [office-printer](#office-printer), [water-reservoir-rationing](#water-reservoir-rationing), [parking-garage](#parking-garage), [village-commons](#village-commons), [water-tower-outage](#water-tower-outage), [blacksmith-apprentices](#blacksmith-apprentices), [bank-run](#bank-run) |
| share | [water-reservoir-rationing](#water-reservoir-rationing), [village-commons](#village-commons), [snow-shoveling-street](#snow-shoveling-street), [standing-ovation](#standing-ovation), [schelling-neighborhoods](#schelling-neighborhoods), [forest-fire](#forest-fire), [bank-run](#bank-run), [village-rumor](#village-rumor) |
| spread | [construction-critical-path](#construction-critical-path), [breaking-wave](#breaking-wave), [morning-commute](#morning-commute), [galton-board](#galton-board), [forest-fire](#forest-fire), [village-rumor](#village-rumor), [warm-metal-rod](#warm-metal-rod), [river-dye-release](#river-dye-release) |
| stock | [water-reservoir-rationing](#water-reservoir-rationing), [workshop-tool-maintenance](#workshop-tool-maintenance), [shower-temperature](#shower-temperature), [warehouse-reorder](#warehouse-reorder), [predator-prey-island](#predator-prey-island), [fishing-fleet](#fishing-fleet), [water-tower-outage](#water-tower-outage), [village-flu](#village-flu), [language-learner](#language-learner), [bathtub](#bathtub), [warm-metal-rod](#warm-metal-rod), [river-dye-release](#river-dye-release) |
| tail | [construction-critical-path](#construction-critical-path), [metal-detector-sweep](#metal-detector-sweep), [morning-commute](#morning-commute) |
| throughput | [canal-locks](#canal-locks), [highway-on-ramps](#highway-on-ramps), [assembly-line](#assembly-line), [supermarket-checkouts](#supermarket-checkouts), [relay-baton-handoff](#relay-baton-handoff), [car-wash-crew](#car-wash-crew) |
| uncertainty | [smoke-alarm](#smoke-alarm), [galton-board](#galton-board), [rookie-free-throws](#rookie-free-throws) |
| utilization | [coffee-shop-rush](#coffee-shop-rush) |

## Index by engine

| Engine | Recipe | Alternative |
|---|---|---|
| [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) | [canal-locks](#canal-locks), [assembly-line](#assembly-line), [supermarket-checkouts](#supermarket-checkouts), [coffee-shop-rush](#coffee-shop-rush), [kitchen-pass](#kitchen-pass), [relay-baton-handoff](#relay-baton-handoff), [car-wash-crew](#car-wash-crew), [registered-post](#registered-post) | — |
| [`agents`](../simulator-engineering.md#agent-populations) | [office-printer](#office-printer), [parking-garage](#parking-garage), [village-commons](#village-commons), [snow-shoveling-street](#snow-shoveling-street), [standing-ovation](#standing-ovation), [schelling-neighborhoods](#schelling-neighborhoods), [forest-fire](#forest-fire), [blacksmith-apprentices](#blacksmith-apprentices), [bank-run](#bank-run), [village-rumor](#village-rumor) | [assembly-line](#assembly-line), [supermarket-checkouts](#supermarket-checkouts), [village-flu](#village-flu) |
| [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) | [water-reservoir-rationing](#water-reservoir-rationing), [workshop-tool-maintenance](#workshop-tool-maintenance), [shower-temperature](#shower-temperature), [warehouse-reorder](#warehouse-reorder), [predator-prey-island](#predator-prey-island), [fishing-fleet](#fishing-fleet), [water-tower-outage](#water-tower-outage), [village-flu](#village-flu), [language-learner](#language-learner), [bathtub](#bathtub) | — |
| [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) | [construction-critical-path](#construction-critical-path), [metal-detector-sweep](#metal-detector-sweep), [morning-commute](#morning-commute), [two-key-vault](#two-key-vault), [whisper-chain](#whisper-chain) | — |
| [`pde1d`](../simulator-pde.md#declarative-1d-pdes) | [highway-on-ramps](#highway-on-ramps), [breaking-wave](#breaking-wave), [warm-metal-rod](#warm-metal-rod), [river-dye-release](#river-dye-release) | — |
| [`population`](../sim/population.md) | [street-corner-poll](#street-corner-poll) | — |
| [`inference`](../sim/inference.md) | [galton-board](#galton-board), [courtroom-verdict](#courtroom-verdict) | [morning-commute](#morning-commute) |
| [`bayes`](../sim/bayes.md) | [smoke-alarm](#smoke-alarm), [rookie-free-throws](#rookie-free-throws) | — |
| [`regression`](../sim/regression.md) | [tailors-fitting](#tailors-fitting) | — |
| [`causal`](../sim/causal.md) | [hospital-league-table](#hospital-league-table) | — |
| [`work-queue`](../simulator-catalog.md#model-catalog) | — | [canal-locks](#canal-locks), [coffee-shop-rush](#coffee-shop-rush) |
| [`handshake`](../simulator-catalog.md#model-catalog) | — | [registered-post](#registered-post) |
| [`capacity`](../simulator-slides.md#slider-first-experiment) | — | [coffee-shop-rush](#coffee-shop-rush) |

## Index by teaching objective

| Metaphor | Objectives |
|---|---|
| [canal-locks](#canal-locks) | Find the constraint that sets end-to-end throughput; Show that adding capacity away from the bottleneck changes nothing |
| [highway-on-ramps](#highway-on-ramps) | Show that throughput can fall when a shared channel is overloaded; Explain why admission control raises total throughput |
| [assembly-line](#assembly-line) | Show how rework loops steal capacity; Separate throughput loss from latency growth |
| [supermarket-checkouts](#supermarket-checkouts) | Compare blind round-robin with join-the-shortest-queue; Show how one slow server hurts a naive policy |
| [coffee-shop-rush](#coffee-shop-rush) | Show that waiting explodes as utilization approaches one; Explain why 'only 95% busy' is dangerous |
| [office-printer](#office-printer) | Show contention for a shared resource; Show how a second unit changes waiting nonlinearly |
| [kitchen-pass](#kitchen-pass) | Show that a join waits for the slowest branch; Find which station to speed up |
| [construction-critical-path](#construction-critical-path) | Compare sequential and parallel schedules under uncertainty; Show that parallel finish time is the maximum, not the sum |
| [relay-baton-handoff](#relay-baton-handoff) | Show how limited handoff buffers block upstream work; Show how buffers decouple variable stages |
| [water-reservoir-rationing](#water-reservoir-rationing) | Show how one user's draw shortens supply for everyone; Show proportional rationing when the stock runs dry |
| [parking-garage](#parking-garage) | Show how turnover, not raw capacity, decides waiting; Explain why time limits shorten searches |
| [workshop-tool-maintenance](#workshop-tool-maintenance) | Show the short-term cost and long-term gain of maintenance; Explain technical debt with a physical analogue |
| [shower-temperature](#shower-temperature) | Show that delay turns correction into oscillation; Show that gentler correction tames delayed feedback |
| [warehouse-reorder](#warehouse-reorder) | Show how ignoring in-flight work causes overshoot; Show the bullwhip effect in one link |
| [predator-prey-island](#predator-prey-island) | Show coupled loops producing cycles; Show counterintuitive results of intervening on one species |
| [village-commons](#village-commons) | Show how individually rational additions exhaust a shared good; Show the gap between per-sheep and total outcome |
| [snow-shoveling-street](#snow-shoveling-street) | Show how imitation sustains or collapses cooperation; Show tipping in collective behavior |
| [fishing-fleet](#fishing-fleet) | Show maximum sustainable yield; Show that more effort can catch less in the long run |
| [standing-ovation](#standing-ovation) | Show how a pattern emerges from copying; Show how fatigue limits the wave |
| [schelling-neighborhoods](#schelling-neighborhoods) | Show that mild local preferences produce strong global sorting; Separate individual intent from collective outcome |
| [breaking-wave](#breaking-wave) | Show how state-dependent speed creates sharp fronts; Contrast linear and nonlinear transport |
| [metal-detector-sweep](#metal-detector-sweep) | Show diminishing returns of more random samples; Explain best-of-n selection |
| [tailors-fitting](#tailors-fitting) | Show the gap between training and validation error; Show how restraint (ridge) improves generalization |
| [car-wash-crew](#car-wash-crew) | Find the staffing that balances the line; Show that moving capacity to the bottleneck beats adding capacity elsewhere |
| [morning-commute](#morning-commute) | Show why plans should use percentiles, not averages; Show how one volatile leg widens the tail |
| [smoke-alarm](#smoke-alarm) | Show how the base rate drives the meaning of an alarm; Contrast sensitivity with posterior probability |
| [galton-board](#galton-board) | Show the standard error shrinking with sample size; Separate spread of individuals from spread of averages |
| [street-corner-poll](#street-corner-poll) | Show that more responses do not fix selection bias; Show how equal response rates remove the bias |
| [forest-fire](#forest-fire) | Show how spread probability decides whether failures stay local; Show the threshold between small and runaway cascades |
| [water-tower-outage](#water-tower-outage) | Show how buffers convert outages into delays; Size a buffer for a known outage |
| [village-flu](#village-flu) | Show how lowering contact flattens the peak; Show the total infected depends on R |
| [rookie-free-throws](#rookie-free-throws) | Show how prior strength slows belief updates; Show uncertainty shrinking with evidence |
| [blacksmith-apprentices](#blacksmith-apprentices) | Show that guided practice, not time, builds skill; Show mentorship as a capacity constraint on learning |
| [language-learner](#language-learner) | Show that a stock with proportional decay saturates; Show that lowering decay raises the ceiling |
| [bank-run](#bank-run) | Show how trust collapses through imitation; Show how a guarantee calms the run |
| [courtroom-verdict](#courtroom-verdict) | Show the trade-off between false positives and power; Make α and β tangible |
| [two-key-vault](#two-key-vault) | Show how independent controls multiply protection; Show the independence assumption |
| [hospital-league-table](#hospital-league-table) | Show that raw comparisons can reverse the true effect; Show how randomization removes confounding |
| [whisper-chain](#whisper-chain) | Show how per-hop reliability compounds; Motivate checksums and shorter chains |
| [village-rumor](#village-rumor) | Show why rumors never reach everyone; Show how losing interest limits reach |
| [registered-post](#registered-post) | Show how retries trade latency for delivery; Show retry limits creating failures |
| [bathtub](#bathtub) | Show that a stock integrates inflow minus outflow; Show equilibrium where inflow equals outflow |
| [warm-metal-rod](#warm-metal-rod) | Show that diffusion spreads but conserves heat in a closed system; Show leakage through open boundaries |
| [river-dye-release](#river-dye-release) | Show transport delay and spreading; Show that what leaves the outlet equals what was lost upstream |

## Flow and throughput

Where does work pile up, and what limits the rate that leaves?

| Metaphor | Engine | Teaches |
|---|---|---|
| [canal-locks](#canal-locks) | `pipeline` | Find the constraint that sets end-to-end throughput |
| [highway-on-ramps](#highway-on-ramps) | `pde1d` | Show that throughput can fall when a shared channel is overloaded |
| [assembly-line](#assembly-line) | `pipeline` | Show how rework loops steal capacity |

### Canal locks

Flow and throughput · mechanisms: bottleneck, throughput, queue · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: queue, throughput

Boats climb a hillside canal through three locks in a row. Each lock fills, lifts one boat and drains before the next boat enters.

- **Explains:** Theory of constraints; Serial pipeline throughput; Work in progress; CI stage bottlenecks
- **Teaching objectives:** Find the constraint that sets end-to-end throughput; Show that adding capacity away from the bottleneck changes nothing
- **Entities:** Boats (jobs); Locks (stages); Lock keepers (workers); Waiting basins (queues)
- **Relationships:** Each boat passes every lock in order; A lock serves one boat per keeper at a time; A slow lock starves the locks above it
- **State:** Boats waiting below each lock; Boats in each lock; Boats through the top lock
- **Rules:** A boat arrives every fixed interval at the bottom; A free keeper starts the next waiting boat; A lifted boat moves to the next basin instantly
- **Constraints:** Service time is fixed per lock; Waiting basins are unbounded; Order is first come, first served
- **Levers:** Arrival interval; Lift time per lock; Keepers per lock
- **Observables:** Queue length at each lock; Boats through per hour; Which basin overflows first
- **Discoveries:** Only the slowest lock sets the throughput; Adding a keeper upstream of the bottleneck only moves the queue; Once the bottleneck moves, a new lock becomes the constraint
- **Visual:** Side view of a stepped hillside with three locks; boats queue as stacked hulls in each basin; the active lock animates water rising.
- **Progressive reveal:** (1) Show boats flowing and ask which lock limits the canal (2) Add a keeper to the wrong lock, then to the right one (3) Speed the bottleneck until a different lock becomes the constraint
- **Assumptions:** Identical boats; Deterministic lift times; No breakdowns
- **Where it breaks:** Real locks can lift several small boats together (batching); Software stages can often be parallelized without a physical limit; Unbounded basins hide blocking and back-pressure
- **Alternatives:** [`work-queue`](../simulator-catalog.md#model-catalog): A single lock with a worker slider

**Recipe.** Which lock limits how many boats reach the top? Predict: The middle lock queue keeps growing; a second middle keeper drains it and raises boats through. Intervention: Add a second keeper at the middle lock
`node metaphors/run.mjs canal-locks` compares both runs after 300 steps.

```json
{"engine":"pipeline","config":{"arrivalInterval":1,"stages":[{"name":"Lower lock","serviceTime":0.8},{"name":"Middle lock","serviceTime":1.6},{"name":"Upper lock","serviceTime":0.9}]},"steps":300,"set":{"stages.1.workers":2},"observe":{"Boats waiting at middle lock":"stages.1.queued","Boats through the top":"completed"}}
```

### Highway on-ramps

Flow and throughput · mechanisms: throughput, congestion, flow control · engine: [`pde1d`](../simulator-pde.md#declarative-1d-pdes) · signals: throughput, rate, queue

A motorway with three on-ramps at rush hour. Cars merge in bursts; a ramp meter can hold them on the ramp to keep the main road flowing.

- **Explains:** Fundamental diagram of traffic; Congestion collapse; Rate limiting; Admission control; Back-pressure
- **Teaching objectives:** Show that throughput can fall when a shared channel is overloaded; Explain why admission control raises total throughput
- **Entities:** Cars (density); Road segments (cells); On-ramps; Ramp meters
- **Relationships:** Merging cars raise local density; Speed falls as density rises past a critical value; Meters trade ramp queue for main road speed
- **State:** Density and momentum per road cell; Ramp queues; Mean speed; Throughput at the exit
- **Rules:** Cars move with a density-dependent equilibrium speed; Ramps release bursts of demand; Meters adjust release rate to keep downstream density near a target
- **Constraints:** Total cars are conserved except at inlet, ramps and outlet; Meters cannot release more than a maximum rate
- **Levers:** Ramp metering on or off; Ramp demand; Ramp positions
- **Observables:** Mean speed; Exit throughput; Ramp queues; Stop-and-go waves
- **Discoveries:** Unmetered merges create jams that lower throughput for everyone; Holding cars briefly on the ramp raises total flow; The cost of metering shows up as ramp queues
- **Visual:** Top-down road strip colored by density with ramp queues as short stacked cars; a speedometer and a throughput counter.
- **Progressive reveal:** (1) Show free flow and add ramp bursts until a jam forms (2) Turn on metering and compare speed and throughput (3) Ask who pays: show ramp queues and waiting time
- **Assumptions:** Continuum traffic model; One lane; Illustrative coefficients
- **Where it breaks:** Individual driver behavior and lane changes are absent; Network packets are dropped rather than queued like cars; The meter controller is idealized

**Recipe.** Can holding cars back make everyone arrive sooner? Predict: At rush-hour ramp demand, metering lifts mean speed many times over and raises exit throughput, while a queue builds on the last ramp. Intervention: Turn on ramp meters
`node metaphors/run.mjs highway-on-ramps` compares both runs after 1500 steps.

```json
{"engine":"pde1d","config":{"cells":200,"traffic":{"ramps":[0.22,0.5,0.78],"metered":false,"demand":0.03}},"steps":1500,"set":{"traffic.metered":true},"observe":{"Mean speed":"traffic.speed","Exit throughput":"traffic.throughput","Last ramp queue":"traffic.ramps.2.queue"}}
```

### Assembly line

Flow and throughput · mechanisms: rework, throughput, latency · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: latency, throughput, queue

A bicycle factory line: frames are cut, welded and inspected. Inspectors send bad welds back to the welding station.

- **Explains:** Rework; First-pass yield; Flaky tests and reruns; Hidden factory
- **Teaching objectives:** Show how rework loops steal capacity; Separate throughput loss from latency growth
- **Entities:** Frames (jobs); Cutting, welding and inspection stations; Rework path
- **Relationships:** Failed inspection returns a frame to welding; Rework competes with new frames for the welder; Each retry adds latency
- **State:** Queue at each station; Completed frames; Retries; Mean time through the line
- **Rules:** Frames arrive at random intervals; Each station serves one frame per worker; Inspection fails a frame with a fixed probability and sends it back
- **Constraints:** Retry limit per frame; Station capacity is bounded
- **Levers:** Failure probability; Welders; Arrival rate
- **Observables:** Mean latency; Retries; Throughput; Welding queue
- **Discoveries:** A small failure rate costs far more latency than expected near capacity; Fixing quality can beat adding welders; Rework is invisible in a stage diagram without the back edge
- **Visual:** A horizontal line of stations with a curved red return arrow from inspection to welding; returned frames glow while they travel back.
- **Progressive reveal:** (1) Run a clean line and note the latency (2) Raise the failure rate and watch the welder queue (3) Compare adding a welder with lowering the failure rate
- **Assumptions:** Failures are independent; Rework takes the same time as the first weld
- **Where it breaks:** Real defects often correlate within batches; Software rework may need a different, longer path
- **Alternatives:** [`agents`](../simulator-engineering.md#agent-populations): Individual workers who learn and fail less over time

**Recipe.** What happens to the line when more welds fail inspection? Predict: Latency, retries and the welding queue rise sharply because rework competes with new frames for the welder. Intervention: Raise the weld failure rate from 5% to 30%
`node metaphors/run.mjs assembly-line` compares both runs after 1200 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Cut","arrival":{"kind":"exponential","rate":0.7},"nodes":[{"name":"Cut","service":{"kind":"uniform","min":0.5,"max":1},"next":["Weld"]},{"name":"Weld","service":{"kind":"uniform","min":0.8,"max":1.2},"next":["Inspect"]},{"name":"Inspect","service":{"kind":"constant","value":0.4},"retry":{"to":"Weld","p":0.05,"limit":4}}]}},"steps":1200,"set":{"graph.nodes.2.retry.p":0.3},"observe":{"Mean latency":"meanLatency","Retries":"retries","Waiting at Weld":"stages.1.queued"}}
```

## Queuing and contention

Why does waiting explode before capacity runs out?

| Metaphor | Engine | Teaches |
|---|---|---|
| [supermarket-checkouts](#supermarket-checkouts) | `pipeline` | Compare blind round-robin with join-the-shortest-queue |
| [coffee-shop-rush](#coffee-shop-rush) | `pipeline` | Show that waiting explodes as utilization approaches one |
| [office-printer](#office-printer) | `agents` | Show contention for a shared resource |

### Supermarket checkouts

Queuing and contention · mechanisms: load balancing, queue, routing · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: latency, queue, throughput

Shoppers reach a row of checkout lanes. One cashier is slower. Shoppers either take the next lane in turn or join the shortest line.

- **Explains:** Load balancing; Join the shortest queue; Heterogeneous servers; Tail latency
- **Teaching objectives:** Compare blind round-robin with join-the-shortest-queue; Show how one slow server hurts a naive policy
- **Entities:** Shoppers (requests); Lanes (servers); Cashiers; Dispatcher (routing policy)
- **Relationships:** The dispatcher assigns each shopper to one lane; A slow lane accumulates a line under round-robin
- **State:** Line at each lane; Mean time in store; Throughput
- **Rules:** Shoppers arrive at random; Round-robin cycles lanes; shortest picks the lane with the fewest people; Each cashier serves one shopper at a time
- **Constraints:** No lane switching once queued; Lane capacity bounded
- **Levers:** Routing policy; Slow cashier speed; Arrival rate
- **Observables:** Mean latency; Queue at the slow lane; Throughput
- **Discoveries:** Round-robin sends a fixed share to the slow lane no matter its line; Looking at queue lengths routes around slow servers; Average utilization hides one overloaded lane
- **Visual:** Overhead store front with three lanes, shoppers as dots in lines and a dispatcher arrow that flips between policies.
- **Progressive reveal:** (1) Run round-robin and ask which lane fails (2) Switch to shortest queue (3) Make the slow cashier slower and compare tails
- **Assumptions:** Exponential service at the slow lane; Instant routing decisions
- **Where it breaks:** Real shoppers switch lanes (jockeying); Shortest-queue needs fresh global information that distributed systems lack
- **Alternatives:** [`agents`](../simulator-engineering.md#agent-populations): Shoppers who switch lanes after a wait

**Recipe.** Which policy keeps shoppers moving when one cashier is slow? Predict: Join-the-shortest-queue empties the slow lane's line and cuts mean time in store. Intervention: Route each shopper to the shortest line
`node metaphors/run.mjs supermarket-checkouts` compares both runs after 1500 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Entrance","arrival":{"kind":"exponential","rate":1.6},"nodes":[{"name":"Entrance","workers":4,"service":{"kind":"constant","value":0.01},"routing":"roundRobin","next":["Lane A","Lane B","Lane C"]},{"name":"Lane A","service":{"kind":"exponential","rate":0.45}},{"name":"Lane B","service":{"kind":"uniform","min":1,"max":1.6}},{"name":"Lane C","service":{"kind":"uniform","min":1,"max":1.6}}]}},"steps":1500,"set":{"graph.nodes.0.routing":"shortest"},"observe":{"Mean time in store":"meanLatency","Line at slow lane":"stages.1.queued"}}
```

### Coffee shop rush

Queuing and contention · mechanisms: queue, utilization, nonlinear waiting · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: queue, utilization, latency

One barista at a busy café. Customers walk in at random; each drink takes a variable time.

- **Explains:** Queueing theory; Utilization; Kingman's formula; Variability; Slack capacity
- **Teaching objectives:** Show that waiting explodes as utilization approaches one; Explain why 'only 95% busy' is dangerous
- **Entities:** Customers (arrivals); Barista (server); Line
- **Relationships:** Utilization is arrival rate over service rate; Waiting grows like 1 / (1 − utilization)
- **State:** Customers in line; Mean wait; Barista utilization
- **Rules:** Customers arrive as a Poisson process; Drink times are random; The barista serves the line in order
- **Constraints:** One server; Arrival rate below service rate for stability
- **Levers:** Arrival rate; Mean drink time; Variability of drink time
- **Observables:** Mean wait; Line length; Utilization
- **Discoveries:** Going from 80% to 95% busy multiplies waiting, not adds to it; Variability, not just load, creates lines; Idle time is the price of short waits
- **Visual:** Café counter with a line of cups; a utilization gauge beside a wait-time clock that bends upward.
- **Progressive reveal:** (1) Ask the audience to guess the wait at 80% busy (2) Push arrivals to 95% and compare with the guess (3) Reduce variability (a fixed menu) and see waits fall at the same load
- **Assumptions:** Single server; Exponential arrivals and service
- **Where it breaks:** Real customers balk at long lines; Busy baristas speed up; Steady-state formulas need long horizons
- **Alternatives:** [`work-queue`](../simulator-catalog.md#model-catalog): Arrival and worker sliders on one queue; [`capacity`](../simulator-slides.md#slider-first-experiment): Slider-first latency curve

**Recipe.** If the barista is busy 95% of the time instead of 80%, how much longer is the wait? Predict: Mean wait grows several-fold, much more than the 19% rise in load. Intervention: Raise arrivals so the barista is ~95% busy
`node metaphors/run.mjs coffee-shop-rush` compares both runs after 2000 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Barista","arrival":{"kind":"exponential","rate":0.8},"nodes":[{"name":"Barista","service":{"kind":"exponential","rate":1}}]}},"steps":2000,"set":{"graph.arrival.rate":0.95},"observe":{"Mean wait (min)":"stages.0.meanWait","Utilization":"stages.0.utilization","Line":"stages.0.queued"}}
```

### Office printer

Queuing and contention · mechanisms: contention, shared resource, queue · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: queue, resource

Thirty colleagues share one printer. Every so often someone sends a job and walks over to wait for it.

- **Explains:** Lock contention; Shared CI runners; Mutex; Resource pool
- **Teaching objectives:** Show contention for a shared resource; Show how a second unit changes waiting nonlinearly
- **Entities:** Colleagues (agents); Printer (resource); Waiting colleagues
- **Relationships:** Each print consumes one printer slot per tick; Colleagues wait until a slot is free
- **State:** Colleagues working; Colleagues waiting; Printer slots used
- **Rules:** Each tick, a working colleague sends a job with a small chance; A waiting colleague prints if a slot is free and returns to work
- **Constraints:** Printer capacity per tick; Claim order is shuffled each tick
- **Levers:** Printer capacity; Job chance per tick; Team size
- **Observables:** People waiting; Prints completed
- **Discoveries:** One printer at full use builds a standing crowd; A second printer removes most of the waiting; Contention grows with team size even if each person prints rarely
- **Visual:** Office floor plan with desks; dots walk to a printer corner and cluster while waiting.
- **Progressive reveal:** (1) Start with a small team and a single printer (2) Grow the team until a crowd forms (3) Add a second printer
- **Assumptions:** Each print takes one tick; Colleagues are interchangeable
- **Where it breaks:** Print jobs vary in size; Software locks can deadlock, printers cannot

**Recipe.** How many people stand by the printer, and what does a second printer change? Predict: With one printer a crowd builds; a second one almost empties it. Intervention: Install a second printer
`node metaphors/run.mjs office-printer` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"resources":[{"name":"Printer","capacity":1,"refill":1}],"types":[{"name":"Colleagues","count":30,"state":"Working","rules":[{"from":"Working","to":"Waiting","chance":0.05},{"from":"Waiting","to":"Working","resource":"Printer"}]}]},"steps":60,"set":{"resources.0.capacity":2,"resources.0.refill":2},"observe":{"People waiting":"types.0.states.1.count","Prints completed":"resources.0.consumed"}}
```

## Scheduling and synchronization

Which order, handoff or join sets the finish time?

| Metaphor | Engine | Teaches |
|---|---|---|
| [kitchen-pass](#kitchen-pass) | `pipeline` | Show that a join waits for the slowest branch |
| [construction-critical-path](#construction-critical-path) | `monteCarlo` | Compare sequential and parallel schedules under uncertainty |
| [relay-baton-handoff](#relay-baton-handoff) | `pipeline` | Show how limited handoff buffers block upstream work |

### Kitchen pass

Scheduling and synchronization · mechanisms: fork-join, synchronization, latency · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: latency, queue

A restaurant ticket splits into grill, fryer and salad orders. The plate leaves the pass only when all three parts arrive.

- **Explains:** Fork/join parallelism; Barrier synchronization; Parallel CI jobs; Straggler effect
- **Teaching objectives:** Show that a join waits for the slowest branch; Find which station to speed up
- **Entities:** Tickets (jobs); Stations (parallel branches); Pass (join)
- **Relationships:** Every ticket forks to all stations; The pass waits for the last component
- **State:** Queue at each station; Tickets completed; Mean ticket time
- **Rules:** A ticket forks to grill, fryer and salad; Each station cooks one item per cook; The pass releases the plate when all items arrive
- **Constraints:** No early release of partial plates; Each branch has its own cooks
- **Levers:** Cooks per station; Cook times; Ticket rate
- **Observables:** Mean ticket latency; Grill queue
- **Discoveries:** Speeding up a fast station does nothing; The slowest branch dominates the join; Variance across branches makes joins wait even when means match
- **Visual:** A kitchen floor plan with three stations feeding a pass window; plates assemble piece by piece.
- **Progressive reveal:** (1) Show one ticket splitting and rejoining (2) Load the kitchen and spot the slow grill (3) Add a grill cook and see ticket time fall
- **Assumptions:** Independent station times; Instant plating
- **Where it breaks:** Chefs can help each other across stations; Software joins may time out instead of waiting

**Recipe.** Which station decides how long a table waits? Predict: A second grill cook cuts ticket time sharply; extra fryer or salad cooks would not. Intervention: Add a second grill cook
`node metaphors/run.mjs kitchen-pass` compares both runs after 1500 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Ticket","arrival":{"kind":"exponential","rate":0.45},"nodes":[{"name":"Ticket","service":{"kind":"constant","value":0.05},"routing":"all","join":"Pass","next":["Grill","Fryer","Salad"]},{"name":"Grill","service":{"kind":"uniform","min":1.6,"max":2.4},"next":["Pass"]},{"name":"Fryer","service":{"kind":"uniform","min":0.6,"max":1.2},"next":["Pass"]},{"name":"Salad","service":{"kind":"uniform","min":0.4,"max":0.8},"next":["Pass"]},{"name":"Pass","service":{"kind":"constant","value":0.1}}]}},"steps":1500,"set":{"graph.nodes.1.workers":2},"observe":{"Mean ticket time":"meanLatency","Grill queue":"stages.1.queued"}}
```

### Construction critical path

Scheduling and synchronization · mechanisms: critical path, parallelism, schedule risk · engine: [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) · signals: latency, tail, spread

A house needs foundation, framing and wiring. Each task's duration is uncertain. Crews can work one after another or in parallel.

- **Explains:** Critical path method; Schedule risk; Parallel builds; Percentile forecasting
- **Teaching objectives:** Compare sequential and parallel schedules under uncertainty; Show that parallel finish time is the maximum, not the sum
- **Entities:** Tasks; Crews; Finish date
- **Relationships:** Sequential: finish is the sum of durations; Parallel: finish is the maximum of durations
- **State:** Mean finish time; 90th percentile finish time
- **Rules:** Each trial draws every task duration from its triangular estimate; The schedule combines durations by sum or max
- **Constraints:** Task durations are independent; Unlimited crews when parallel
- **Levers:** Sequential or parallel; Task duration ranges
- **Observables:** Mean finish; P90 finish
- **Discoveries:** Parallel work saves most of the time but the slowest task still sets the date; Planning with means underestimates the risky tail
- **Visual:** A Gantt chart whose bars resample each trial, beside a histogram of finish days with a P90 marker.
- **Progressive reveal:** (1) Plan sequentially and show the finish distribution (2) Run tasks in parallel (3) Widen one task's range and show the tail move
- **Assumptions:** Independent triangular durations; No resource conflicts in parallel
- **Where it breaks:** Real dependencies prevent full parallelism; Shared risks (weather) correlate durations

**Recipe.** How much sooner is the house done if the three crews work in parallel? Predict: The mean finish falls from about 24 to about 10 days, set by the slowest task, and the P90 falls with it. Intervention: Run the three crews in parallel
`node metaphors/run.mjs construction-critical-path` compares both runs after 5 steps.

```json
{"engine":"monteCarlo","config":{"batch":1000,"quantiles":[0.5,0.9],"experiments":[{"name":"Schedule","operation":"sum","inputs":[{"kind":"triangular","min":5,"mode":8,"max":15},{"kind":"triangular","min":4,"mode":6,"max":12},{"kind":"triangular","min":3,"mode":5,"max":14}]}]},"steps":5,"set":{"experiments.0.operation":"max"},"observe":{"Mean finish (days)":"results.0.mean","P90 finish (days)":"results.0.quantiles.1"}}
```

### Relay baton handoff

Scheduling and synchronization · mechanisms: handoff, blocking, synchronization · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: latency, throughput

Four runners pass a baton down a track. Each handoff zone has room for only one waiting runner.

- **Explains:** Bounded buffers; Back-pressure; Kanban WIP limits; Blocking after service
- **Teaching objectives:** Show how limited handoff buffers block upstream work; Show how buffers decouple variable stages
- **Entities:** Batons (jobs); Runners (stages); Handoff zones (buffers)
- **Relationships:** A runner who finishes cannot hand off if the next zone is full; Blocked runners hold their baton
- **State:** Blocked runners; Mean lap time; Batons finished
- **Rules:** Batons start at random; Leg times vary; A full downstream zone blocks the finished runner
- **Constraints:** Zone capacity; One baton per runner
- **Levers:** Zone capacity; Leg time variability
- **Observables:** Mean latency; Blocked count at leg 2
- **Discoveries:** Tight buffers make one slow leg stall the whole team; A modest buffer absorbs variability; WIP limits trade blocking for shorter queues
- **Visual:** An oval track with four colored legs and handoff boxes that fill and flash red when blocked.
- **Progressive reveal:** (1) Run with roomy zones (2) Shrink zones to one and watch blocking (3) Find the smallest buffer that removes most blocking
- **Assumptions:** Independent leg times; Instant handoffs
- **Where it breaks:** A real relay has exactly one baton; Human runners adapt pace

**Recipe.** What does a bigger handoff zone buy a team with variable legs? Predict: Bigger zones turn far fewer batons away and finish more; lap time rises because batons now wait in the zones (Little's law). Intervention: Let each zone hold four batons
`node metaphors/run.mjs relay-baton-handoff` compares both runs after 1500 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Leg 1","arrival":{"kind":"exponential","rate":0.8},"nodes":[{"name":"Leg 1","capacity":1,"service":{"kind":"uniform","min":0.2,"max":1.6},"next":["Leg 2"]},{"name":"Leg 2","capacity":1,"service":{"kind":"uniform","min":0.2,"max":1.6},"next":["Leg 3"]},{"name":"Leg 3","capacity":1,"service":{"kind":"uniform","min":0.2,"max":1.6},"next":["Leg 4"]},{"name":"Leg 4","capacity":1,"service":{"kind":"uniform","min":0.2,"max":1.6}}]}},"steps":1500,"set":{"graph.nodes.0.capacity":4,"graph.nodes.1.capacity":4,"graph.nodes.2.capacity":4,"graph.nodes.3.capacity":4},"observe":{"Batons turned away":"rejected","Batons finished":"completed","Mean lap time":"meanLatency"}}
```

## Resource allocation

Who gets a scarce resource, and what does the split cost later?

| Metaphor | Engine | Teaches |
|---|---|---|
| [water-reservoir-rationing](#water-reservoir-rationing) | `dynamics` | Show how one user's draw shortens supply for everyone |
| [parking-garage](#parking-garage) | `agents` | Show how turnover, not raw capacity, decides waiting |
| [workshop-tool-maintenance](#workshop-tool-maintenance) | `dynamics` | Show the short-term cost and long-term gain of maintenance |

### Water reservoir rationing

Resource allocation · mechanisms: rationing, depletion, shared stock · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, resource, share

A dry-season reservoir feeds farms and a town. Rain trickles in; both users draw water every day.

- **Explains:** Budget allocation; Rate limits and quotas; Capacity planning; Proportional sharing
- **Teaching objectives:** Show how one user's draw shortens supply for everyone; Show proportional rationing when the stock runs dry
- **Entities:** Reservoir (stock); Farms and town (consumers); Rain (inflow)
- **Relationships:** Withdrawals drain the reservoir; When empty, deliveries fall in proportion to demand
- **State:** Reservoir level; Water delivered to farms; Water delivered to town
- **Rules:** Rain adds a constant inflow; Farms and town request fixed daily amounts; An empty reservoir serves requests in proportion
- **Constraints:** Reservoir capacity; Withdrawals cannot exceed the stock
- **Levers:** Farm quota; Town demand; Rainfall
- **Observables:** Reservoir level; Town water delivered
- **Discoveries:** A quota on the largest user protects everyone; Once empty, everyone gets only the inflow; Timing of the quota matters more than its size
- **Visual:** Cutaway reservoir with a falling water line and two pipes whose width shows delivered flow.
- **Progressive reveal:** (1) Run the dry season with no quota (2) Cap the farm draw (3) Discuss who should get priority when the stock runs out
- **Assumptions:** Constant inflow and demand; No evaporation
- **Where it breaks:** Real allocation is political and priority-based, not proportional; Demand responds to price

**Recipe.** How much water does the town get over the dry season, with and without a farm quota? Predict: The farm quota keeps the reservoir from emptying and the town gets its full supply. Intervention: Cap farm irrigation at 1 unit per day
`node metaphors/run.mjs water-reservoir-rationing` compares both runs after 60 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"reservoir","initial":100,"capacity":200},{"name":"farms","initial":0},{"name":"town","initial":0}],"flows":[{"name":"rain","to":"reservoir","rate":{"value":3}},{"name":"irrigation","from":"reservoir","to":"farms","rate":{"value":6}},{"name":"supply","from":"reservoir","to":"town","rate":{"value":2}}]},"steps":60,"set":{"flows.1.rate.value":1},"observe":{"Reservoir level":"stocks.0.value","Water delivered to town":"stocks.2.value","Water delivered to farms":"stocks.1.value"}}
```

### Parking garage

Resource allocation · mechanisms: scarcity, turnover, contention · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: resource, queue

Drivers circle a downtown block looking for one of twenty spaces. Each tick a few spaces open up as other cars leave.

- **Explains:** Connection pools; Lease expiry; Resource turnover; Search cost
- **Teaching objectives:** Show how turnover, not raw capacity, decides waiting; Explain why time limits shorten searches
- **Entities:** Drivers (agents); Spaces (resource); Departures (refill)
- **Relationships:** Each parked car consumes a space; Departures refill free spaces each tick
- **State:** Drivers cruising; Drivers parked; Free spaces
- **Rules:** A cruising driver parks if a space is free; A parked driver leaves with a small chance and later returns
- **Constraints:** Space capacity; Refill per tick (turnover)
- **Levers:** Space turnover per tick; Capacity; Number of drivers
- **Observables:** Drivers cruising; Spaces used
- **Discoveries:** Doubling turnover can do more than adding spaces; Cruising traffic is invisible waste
- **Visual:** A city block with a garage icon showing free spaces and cars circling as moving dots.
- **Progressive reveal:** (1) Show a full garage and cruising cars (2) Raise turnover with time limits (3) Compare with adding more spaces
- **Assumptions:** Turnover is a fixed refill, not tied to individual departures; Drivers are identical
- **Where it breaks:** Engine refill is not linked to which car leaves; Real drivers give up or choose other garages

**Recipe.** Do time limits that double turnover shorten the hunt for a space? Predict: Doubling turnover cuts the number of cruising drivers. Intervention: Double turnover with time limits
`node metaphors/run.mjs parking-garage` compares both runs after 80 steps.

```json
{"engine":"agents","config":{"resources":[{"name":"Spaces","capacity":20,"refill":2}],"types":[{"name":"Drivers","count":60,"state":"Cruising","rules":[{"from":"Cruising","to":"Parked","resource":"Spaces"},{"from":"Parked","to":"Away","chance":0.1},{"from":"Away","to":"Cruising","chance":0.1}]}]},"steps":80,"set":{"resources.0.refill":4},"observe":{"Drivers cruising":"types.0.states.0.count","Drivers parked":"types.0.states.1.count"}}
```

### Workshop tool maintenance

Resource allocation · mechanisms: investment, debt, delayed payoff · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, rate

A furniture workshop builds chairs. Dull tools slow every job; time spent sharpening is time not spent building.

- **Explains:** Technical debt; Refactoring time; Maintenance budgets; Worse before better
- **Teaching objectives:** Show the short-term cost and long-term gain of maintenance; Explain technical debt with a physical analogue
- **Entities:** Craftspeople; Tool wear (debt); Chairs delivered
- **Relationships:** Building wears tools; Worn tools slow building after a delay; Sharpening reduces wear
- **State:** Tool wear; Productivity; Chairs delivered
- **Rules:** Productivity falls as lagged wear rises; Each chair adds wear; A maintenance share repays wear
- **Constraints:** Fixed total time; Lagged effect of wear
- **Levers:** Share of time sharpening
- **Observables:** Chairs delivered; Tool wear
- **Discoveries:** Maintenance loses early and wins later; The crossover depends on the horizon
- **Visual:** A workbench with a wear meter on each tool and a growing pile of chairs; two benches side by side for the two policies.
- **Progressive reveal:** (1) Run five weeks: maintenance looks worse (2) Run twenty-five weeks: maintenance wins (3) Ask where the crossover is
- **Assumptions:** Same model as the starter dynamics slide; Illustrative coefficients
- **Where it breaks:** Software debt is not uniform wear; Some maintenance never pays off

**Recipe.** After 25 weeks, does spending a quarter of the time sharpening deliver more chairs? Predict: Yes: the sharpening workshop falls behind early but delivers more by week 25. Intervention: Spend 25% of time sharpening
`node metaphors/run.mjs workshop-tool-maintenance` compares both runs after 50 steps.

```json
{"engine":"dynamics","config":{"interval":0.5,"stocks":[{"name":"wear","initial":20},{"name":"chairs","initial":0}],"auxiliaries":[{"name":"productivity","equation":{"op":"div","args":[{"value":10},{"op":"add","args":[{"value":1},{"op":"div","args":[{"ref":"wear","lag":2},{"value":30}]}]}]}},{"name":"building","equation":{"op":"mul","args":[{"ref":"productivity"},{"value":1}]}}],"flows":[{"name":"ship","to":"chairs","rate":{"ref":"building"}},{"name":"dull","to":"wear","rate":{"op":"mul","args":[{"ref":"building"},{"value":0.2}]}},{"name":"sharpen","from":"wear","rate":{"op":"mul","args":[{"ref":"productivity"},{"value":0}]}}]},"steps":50,"set":{"auxiliaries.1.equation.args.1.value":0.75,"flows.2.rate.args.1.value":0.375},"observe":{"Chairs delivered":"stocks.1.value","Tool wear":"stocks.0.value"}}
```

## Feedback and delays

Why does a correction overshoot, oscillate or settle?

| Metaphor | Engine | Teaches |
|---|---|---|
| [shower-temperature](#shower-temperature) | `dynamics` | Show that delay turns correction into oscillation |
| [warehouse-reorder](#warehouse-reorder) | `dynamics` | Show how ignoring in-flight work causes overshoot |
| [predator-prey-island](#predator-prey-island) | `dynamics` | Show coupled loops producing cycles |

### Shower temperature

Feedback and delays · mechanisms: delay, oscillation, negative feedback · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: oscillation, stock

A hotel shower with a long pipe: turning the tap changes the water temperature only after a delay, so guests overcorrect.

- **Explains:** Balancing loop; Control delay; Autoscaling flapping; Overcorrection
- **Teaching objectives:** Show that delay turns correction into oscillation; Show that gentler correction tames delayed feedback
- **Entities:** Guest (controller); Tap (actuator); Water temperature (stock); Pipe (delay)
- **Relationships:** The guest adjusts by the gap between felt and wanted temperature; Felt temperature lags the tap
- **State:** Water temperature; Cumulative discomfort
- **Rules:** Heating is proportional to how cold the lagged water feels; Cooling is proportional to how hot it feels; Discomfort accumulates the absolute gap
- **Constraints:** Rates are nonnegative; Fixed target
- **Levers:** Pipe delay; Correction strength
- **Observables:** Temperature; Total discomfort
- **Discoveries:** Same guest, longer pipe: the temperature swings; Patience (weaker correction) beats aggression when feedback is late
- **Visual:** A shower with a long visible pipe and colored water pulses; a thermometer trace that swings around a target line.
- **Progressive reveal:** (1) Short pipe: smooth convergence (2) Long pipe: overshoot and swings (3) Weaker correction with the long pipe
- **Assumptions:** Linear correction; Fixed delay
- **Where it breaks:** Real guests learn the delay; Temperature mixing is not a pure delay

**Recipe.** What happens when the same guest showers with a much longer pipe? Predict: With the long pipe the guest overcorrects: temperature overshoots, swings ever wider and total discomfort is many times higher. Intervention: Lengthen the pipe from 1 to 4 seconds of delay
`node metaphors/run.mjs shower-temperature` compares both runs after 40 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"temperature","initial":20},{"name":"discomfort","initial":0}],"auxiliaries":[{"name":"gap","equation":{"op":"sub","args":[{"value":38},{"ref":"temperature","lag":1}]}}],"flows":[{"name":"heat","to":"temperature","rate":{"op":"max","args":[{"value":0},{"op":"mul","args":[{"ref":"gap"},{"value":0.5}]}]}},{"name":"cool","from":"temperature","rate":{"op":"max","args":[{"value":0},{"op":"mul","args":[{"ref":"gap"},{"value":-0.5}]}]}},{"name":"suffer","to":"discomfort","rate":{"op":"max","args":[{"ref":"gap"},{"op":"mul","args":[{"ref":"gap"},{"value":-1}]}]}}]},"steps":40,"set":{"auxiliaries.0.equation.args.1.lag":4},"observe":{"Temperature":"stocks.0.value","Total discomfort":"stocks.1.value"}}
```

### Warehouse reorder

Feedback and delays · mechanisms: supply line, delay, overshoot · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, oscillation, backlog

A shop manager reorders stock from a warehouse. Deliveries take time; the manager orders based on what is on the shelf, forgetting what is already on the truck.

- **Explains:** Bullwhip effect; Supply line; In-flight requests; Backlog oscillation
- **Teaching objectives:** Show how ignoring in-flight work causes overshoot; Show the bullwhip effect in one link
- **Entities:** Shelf inventory; Orders on the truck; Customers
- **Relationships:** Orders fill the supply line; Deliveries drain the supply line into inventory; Sales drain inventory
- **State:** Inventory; On order; Cumulative overstock
- **Rules:** Order to close the gap between target and shelf; Deliveries arrive at supply line ÷ lead time; Sales are constant
- **Constraints:** Nonnegative orders; Lead time
- **Levers:** Lead time; Order aggressiveness
- **Observables:** Inventory; Units on order; Cumulative overstock above target
- **Discoveries:** Longer lead times make inventory overshoot; Counting the supply line removes most overshoot
- **Visual:** A shop shelf, a road with trucks carrying pallets and a warehouse; truck count shows the supply line.
- **Progressive reveal:** (1) Short lead time: stable shelf (2) Long lead time: overstock (3) Ask what the manager forgot to count
- **Assumptions:** Constant demand; First-order delivery delay
- **Where it breaks:** Real supply chains have many tiers; Demand is noisy and seasonal

**Recipe.** If deliveries take three times longer, what happens to the shelf? Predict: Inventory overshoots the target of 80, so cumulative overstock grows, because the manager keeps ordering while trucks are on the road. Intervention: Triple the lead time
`node metaphors/run.mjs warehouse-reorder` compares both runs after 30 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"inventory","initial":50},{"name":"onOrder","initial":20},{"name":"overstock","initial":0}],"flows":[{"name":"order","to":"onOrder","rate":{"op":"max","args":[{"value":0},{"op":"add","args":[{"value":10},{"op":"mul","args":[{"value":0.5},{"op":"sub","args":[{"value":80},{"ref":"inventory"}]}]}]}]}},{"name":"deliver","from":"onOrder","to":"inventory","rate":{"op":"div","args":[{"ref":"onOrder"},{"value":2}]}},{"name":"sell","from":"inventory","rate":{"value":10}},{"name":"excess","to":"overstock","rate":{"op":"max","args":[{"value":0},{"op":"sub","args":[{"ref":"inventory"},{"value":80}]}]}}]},"steps":30,"set":{"flows.1.rate.args.1.value":6},"observe":{"Inventory":"stocks.0.value","Units on order":"stocks.1.value","Cumulative overstock (unit-days)":"stocks.2.value"}}
```

### Predator-prey island

Feedback and delays · mechanisms: reinforcing loop, balancing loop, oscillation · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: oscillation, stock

An island of rabbits and foxes. Rabbits breed; foxes eat rabbits and starve without them.

- **Explains:** Lotka-Volterra; Coupled feedback loops; Limit cycles; Policy resistance
- **Teaching objectives:** Show coupled loops producing cycles; Show counterintuitive results of intervening on one species
- **Entities:** Rabbits; Foxes
- **Relationships:** More rabbits feed more foxes; More foxes eat more rabbits
- **State:** Rabbit population; Fox population
- **Rules:** Rabbits grow in proportion to themselves; Predation is proportional to rabbits × foxes; Foxes die at a fixed rate
- **Constraints:** Populations stay nonnegative; No carrying capacity
- **Levers:** Fox death rate (hunting); Rabbit birth rate
- **Observables:** Rabbits; Foxes
- **Discoveries:** Populations cycle out of phase; Hunting foxes raises the average rabbit count but not as expected
- **Visual:** An island map with rabbit and fox icons that scale in number; a phase-plane loop beside it.
- **Progressive reveal:** (1) Watch one cycle (2) Hunt foxes and predict rabbits (3) Plot the phase loop
- **Assumptions:** Well-mixed populations; Euler integration (approximate)
- **Where it breaks:** Real ecosystems have many species; Euler steps slowly inflate the cycle

**Recipe.** If hunters raise the fox death rate, what happens to rabbits? Predict: The cycle shifts: rabbits peak higher and foxes recover more slowly. Intervention: Raise fox deaths from 0.4 to 0.6
`node metaphors/run.mjs predator-prey-island` compares both runs after 150 steps.

```json
{"engine":"dynamics","config":{"interval":0.1,"stocks":[{"name":"rabbits","initial":40},{"name":"foxes","initial":9}],"auxiliaries":[{"name":"meetings","equation":{"op":"mul","args":[{"ref":"rabbits"},{"ref":"foxes"}]}}],"flows":[{"name":"births","to":"rabbits","rate":{"op":"mul","args":[{"value":0.6},{"ref":"rabbits"}]}},{"name":"eaten","from":"rabbits","rate":{"op":"mul","args":[{"value":0.025},{"ref":"meetings"}]}},{"name":"foxBirths","to":"foxes","rate":{"op":"mul","args":[{"value":0.01},{"ref":"meetings"}]}},{"name":"foxDeaths","from":"foxes","rate":{"op":"mul","args":[{"value":0.4},{"ref":"foxes"}]}}]},"steps":150,"set":{"flows.3.rate.args.0.value":0.6},"observe":{"Rabbits":"stocks.0.value","Foxes":"stocks.1.value"}}
```

## Competition and cooperation

When do individual choices drain or sustain a shared good?

| Metaphor | Engine | Teaches |
|---|---|---|
| [village-commons](#village-commons) | `agents` | Show how individually rational additions exhaust a shared good |
| [snow-shoveling-street](#snow-shoveling-street) | `agents` | Show how imitation sustains or collapses cooperation |
| [fishing-fleet](#fishing-fleet) | `dynamics` | Show maximum sustainable yield |

### Village commons

Competition and cooperation · mechanisms: shared resource, overuse, tragedy of the commons · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: resource, share

Shepherds graze sheep on a shared pasture. Grass regrows at a fixed pace; each shepherd gains by adding sheep.

- **Explains:** Tragedy of the commons; Shared CI minutes; Noisy neighbors; Externalities
- **Teaching objectives:** Show how individually rational additions exhaust a shared good; Show the gap between per-sheep and total outcome
- **Entities:** Sheep (agents); Grass (shared resource); Shepherds
- **Relationships:** Each grazing sheep consumes grass; Regrowth is fixed per tick
- **State:** Fed sheep; Hungry sheep; Grass available
- **Rules:** A hungry sheep eats if grass is left; A fed sheep becomes hungry with some chance
- **Constraints:** Grass capacity and regrowth; Random claim order each tick
- **Levers:** Flock size; Regrowth
- **Observables:** Hungry sheep; Grass left
- **Discoveries:** Doubling the flock does not double the fed sheep; Hunger rises for everyone, not just the newcomers
- **Visual:** A green pasture whose color fades with grazing; sheep icons turn thin when hungry.
- **Progressive reveal:** (1) Balanced flock (2) Every shepherd adds sheep (3) Discuss quotas and who enforces them
- **Assumptions:** Fixed regrowth independent of grass left; Identical sheep
- **Where it breaks:** Real pastures regrow less when overgrazed; Communities often govern commons successfully (Ostrom)

**Recipe.** If every shepherd doubles their flock, how many more sheep are fed? Predict: Fed sheep do not rise at all; hungry sheep multiply about fivefold and the grass is bare. Intervention: Double the flock
`node metaphors/run.mjs village-commons` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"resources":[{"name":"Grass","capacity":60,"refill":15}],"types":[{"name":"Sheep","count":40,"state":"Hungry","rules":[{"from":"Hungry","to":"Fed","resource":"Grass"},{"from":"Fed","to":"Hungry","chance":0.5}]}]},"steps":60,"set":{"types.0.count":80},"observe":{"Fed sheep":"types.0.states.1.count","Hungry sheep":"types.0.states.0.count","Grass left":"resources.0.available"}}
```

### Snow shoveling street

Competition and cooperation · mechanisms: cooperation, social norm, imitation · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: share, rate

After a snowfall, households decide whether to shovel their sidewalk. People shovel when they see a neighbor shoveling and sometimes give up.

- **Explains:** Social contagion of norms; Open source contribution; Code review culture; Tipping points
- **Teaching objectives:** Show how imitation sustains or collapses cooperation; Show tipping in collective behavior
- **Entities:** Households (agents); Shoveling and idle states
- **Relationships:** Seeing a shoveling neighbor can start shoveling; Shovelers quit at a fixed rate
- **State:** Shoveling households; Idle households
- **Rules:** An idle household with a shoveling neighbor starts with some chance; A shoveling household stops with some chance
- **Constraints:** One random neighbor seen per tick; Fixed population
- **Levers:** Imitation chance; Quit chance; Initial shovelers
- **Observables:** Shoveling households
- **Discoveries:** Below a threshold the norm dies out; Small changes in imitation flip the outcome
- **Visual:** A street of houses whose sidewalks turn clear as shovelers appear; a count of clear sidewalks.
- **Progressive reveal:** (1) Seed a few shovelers (2) Lower imitation and watch the norm die (3) Ask what raises imitation (visibility, recognition)
- **Assumptions:** Well-mixed contacts; Identical households
- **Where it breaks:** Real neighbors are spatial; Motivation also depends on cost and weather

**Recipe.** What happens to the shoveling norm when people are less likely to copy neighbors? Predict: With strong imitation most households shovel; with weak imitation the norm dies out. Intervention: Lower imitation from 40% to 15%
`node metaphors/run.mjs snow-shoveling-street` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"types":[{"name":"Households","count":200,"state":"Idle","rules":[{"from":"Idle","to":"Shoveling","neighborState":"Shoveling","chance":0.4},{"from":"Shoveling","to":"Idle","chance":0.2}]},{"name":"Early birds","count":10,"state":"Shoveling","rules":[{"from":"Shoveling","to":"Idle","chance":0.2}]}]},"steps":60,"set":{"types.0.rules.0.chance":0.15},"observe":{"Shoveling households":"types.0.states.1.count"}}
```

### Fishing fleet

Competition and cooperation · mechanisms: renewable resource, overharvesting, sustainable yield · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, rate

A fishing village shares a fish stock that regrows logistically. Boats choose how hard to fish.

- **Explains:** Logistic growth; Maximum sustainable yield; Burnout; Capacity exploitation
- **Teaching objectives:** Show maximum sustainable yield; Show that more effort can catch less in the long run
- **Entities:** Fish stock; Fleet effort; Landed catch
- **Relationships:** Regrowth peaks at half capacity; Catch is proportional to effort × stock
- **State:** Fish stock; Total catch
- **Rules:** Fish regrow at r × F × (1 − F/K); Catch is effort × F
- **Constraints:** Carrying capacity; Nonnegative stock
- **Levers:** Fishing effort; Regrowth rate
- **Observables:** Fish stock; Total catch
- **Discoveries:** Effort beyond half the regrowth rate lowers long-run catch; Collapse is slow then sudden
- **Visual:** A bay with fish schools fading as stock falls; a boat fleet slider and a cumulative catch bar.
- **Progressive reveal:** (1) Moderate effort: stable catch (2) Double effort: early boom then decline (3) Find the effort that maximizes long-run catch
- **Assumptions:** Logistic regrowth; Constant catchability
- **Where it breaks:** Real stocks have age structure and depensation; Fleets adapt and move

**Recipe.** If the fleet fishes twice as hard, does it land twice as many fish over 100 seasons? Predict: No: the stock falls and total catch ends lower than at moderate effort. Intervention: Raise effort from 0.15 to 0.3
`node metaphors/run.mjs fishing-fleet` compares both runs after 100 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"fish","initial":800,"capacity":1000},{"name":"catch","initial":0}],"auxiliaries":[{"name":"regrowth","equation":{"op":"mul","args":[{"op":"mul","args":[{"value":0.3},{"ref":"fish"}]},{"op":"sub","args":[{"value":1},{"op":"div","args":[{"ref":"fish"},{"value":1000}]}]}]}}],"flows":[{"name":"grow","to":"fish","rate":{"op":"max","args":[{"value":0},{"ref":"regrowth"}]}},{"name":"harvest","from":"fish","to":"catch","rate":{"op":"mul","args":[{"value":0.15},{"ref":"fish"}]}}]},"steps":100,"set":{"flows.1.rate.args.0.value":0.3},"observe":{"Fish stock":"stocks.0.value","Total catch":"stocks.1.value"}}
```

## Emergent behavior

How do local rules produce a pattern no individual intends?

| Metaphor | Engine | Teaches |
|---|---|---|
| [standing-ovation](#standing-ovation) | `agents` | Show how a pattern emerges from copying |
| [schelling-neighborhoods](#schelling-neighborhoods) | `agents` | Show that mild local preferences produce strong global sorting |
| [breaking-wave](#breaking-wave) | `pde1d` | Show how state-dependent speed creates sharp fronts |

### Standing ovation

Emergent behavior · mechanisms: social contagion, threshold, refractory period · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: peak, share

At the end of a concert a few people stand. Others stand when they see someone standing; tired people sit down again.

- **Explains:** Information cascades; Herd behavior; Excitable media; Feature adoption
- **Teaching objectives:** Show how a pattern emerges from copying; Show how fatigue limits the wave
- **Entities:** Audience members (agents); Seated, standing and tired states
- **Relationships:** Seated people see one random neighbor; Standing people tire, then sit
- **State:** Standing; Seated; Tired
- **Rules:** A seated person sees a standing neighbor and stands with some chance; Standing people become tired; Tired people sit with some chance
- **Constraints:** One contact per tick; Fixed audience
- **Levers:** Copy chance; Recovery chance; Initial standers
- **Observables:** Standing count; Tired count
- **Discoveries:** A handful of early standers can lift the whole room; Fast recovery sustains standing; slow recovery lets it die out
- **Visual:** A concert hall seating chart where seats light up as people stand and dim when they tire.
- **Progressive reveal:** (1) Seed early standers (2) Lower copying and watch the ovation fizzle (3) Discuss cascades in product adoption
- **Assumptions:** Well-mixed contacts (one random neighbor, not seat adjacency)
- **Where it breaks:** A real stadium wave is spatial; this engine mixes contacts globally; People also respond to the performance quality

**Recipe.** Does the ovation spread if people copy their neighbors less? Predict: With strong copying most of the room stands within a few ticks; with weak copying few people ever stand. Intervention: Lower copy chance from 60% to 20%
`node metaphors/run.mjs standing-ovation` compares both runs after 30 steps.

```json
{"engine":"agents","config":{"types":[{"name":"Audience","count":500,"state":"Seated","rules":[{"from":"Seated","to":"Standing","neighborState":"Standing","chance":0.6},{"from":"Standing","to":"Tired","chance":0.3},{"from":"Tired","to":"Seated","chance":0.1}]},{"name":"Fans","count":5,"state":"Standing"}]},"steps":30,"set":{"types.0.rules.0.chance":0.2},"observe":{"Standing":"types.0.states.1.count","Tired":"types.0.states.2.count"}}
```

### Schelling neighborhoods

Emergent behavior · mechanisms: segregation, local preference, emergence · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: share, rate

Two groups of families live on a city grid. A family that finds itself next to the other group may move to a random nearby block.

- **Explains:** Schelling model; Unintended consequences; Team silos; Clustering
- **Teaching objectives:** Show that mild local preferences produce strong global sorting; Separate individual intent from collective outcome
- **Entities:** Families (agents); City blocks (grid cells)
- **Relationships:** Families see one neighbor on their block; Uneasy families move one block
- **State:** Settled families; Uneasy families
- **Rules:** A settled family seeing the other group becomes uneasy with some chance; An uneasy family moves to a neighboring block and settles
- **Constraints:** Grid size; One neighbor seen per tick
- **Levers:** Discomfort chance (tolerance); Grid size
- **Observables:** Uneasy families
- **Discoveries:** Uneasy families vanish once every block is single-colored: no unease means full sorting; Strict preferences sort the city faster and further
- **Visual:** A city grid with two colored family icons; uneasy families pulse before moving.
- **Progressive reveal:** (1) Random start: many uneasy families (2) Run: clusters appear (3) Raise tolerance and compare
- **Assumptions:** Random walk moves; Same-cell neighbors only
- **Where it breaks:** Real moves are constrained by housing and income; The engine shows counts, not a cluster index, unless the slide renders the grid

**Recipe.** After 20 ticks, which city is more mixed: strict or tolerant families? Predict: Less tolerant families sort fully within 20 ticks, so nobody is left uneasy; tolerant families still share blocks, so a few remain uneasy. Intervention: Lower discomfort chance from 50% to 10%
`node metaphors/run.mjs schelling-neighborhoods` compares both runs after 20 steps.

```json
{"engine":"agents","config":{"grid":{"width":12,"height":12},"types":[{"name":"Teal","count":150,"state":"Settled","rules":[{"from":"Settled","to":"Uneasy","neighborType":"Amber","neighborState":"Settled","chance":0.5},{"from":"Uneasy","to":"Settled","move":true}]},{"name":"Amber","count":150,"state":"Settled","rules":[{"from":"Settled","to":"Uneasy","neighborType":"Teal","neighborState":"Settled","chance":0.5},{"from":"Uneasy","to":"Settled","move":true}]}]},"steps":20,"set":{"types.0.rules.0.chance":0.1,"types.1.rules.0.chance":0.1},"observe":{"Uneasy teal families":"types.0.states.1.count","Uneasy amber families":"types.1.states.1.count"}}
```

### Breaking wave

Emergent behavior · mechanisms: nonlinearity, shock formation, self-steepening · engine: [`pde1d`](../simulator-pde.md#declarative-1d-pdes) · signals: peak, spread

A swell approaching a beach: taller parts of the wave travel faster, so the front steepens until it breaks.

- **Explains:** Burgers equation; Shock waves; Traffic jams; Load spikes steepening
- **Teaching objectives:** Show how state-dependent speed creates sharp fronts; Contrast linear and nonlinear transport
- **Entities:** Water height (field); Wave front
- **Relationships:** Speed grows with height; Fast tall parts catch slow short parts
- **State:** Height per cell; Total water
- **Rules:** Flux is quadratic in height; A little diffusion smooths the front
- **Constraints:** Periodic domain; Conserved total
- **Levers:** Nonlinearity (quadratic coefficient); Diffusion
- **Observables:** Height just ahead of the original front; Total water (unchanged)
- **Discoveries:** Linear waves keep their shape; nonlinear waves steepen; Total water is conserved even as the shape changes
- **Visual:** A side-view water profile that steepens into a breaking front; a dashed outline shows the starting shape.
- **Progressive reveal:** (1) Linear: the block only blurs (2) Nonlinear: the front runs ahead (3) Raise diffusion to soften the shock
- **Assumptions:** 1D inviscid Burgers with small diffusion
- **Where it breaks:** Real waves are 2D and involve depth; Burgers is a caricature of fluid dynamics

**Recipe.** What happens to the swell when taller water moves faster? Predict: The front runs ahead and the cells just past the starting edge fill up; total water stays the same. Intervention: Make speed grow with height (Burgers)
`node metaphors/run.mjs breaking-wave` compares both runs after 100 steps.

```json
{"engine":"pde1d","config":{"cells":32,"fields":[{"name":"height","values":[0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"diffusion":0.002,"quadratic":0}]},"steps":100,"set":{"fields.0.quadratic":0.5},"observe":{"Height past the front":"fields.0.values.20","Total water":"fields.0.integral"}}
```

## Optimization and search

How do we find a good setting, and when does tuning stop paying?

| Metaphor | Engine | Teaches |
|---|---|---|
| [metal-detector-sweep](#metal-detector-sweep) | `monteCarlo` | Show diminishing returns of more random samples |
| [tailors-fitting](#tailors-fitting) | `regression` | Show the gap between training and validation error |
| [car-wash-crew](#car-wash-crew) | `pipeline` | Find the staffing that balances the line |

### Metal detector sweep

Optimization and search · mechanisms: random search, best of n, diminishing returns · engine: [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) · signals: estimate, tail

Treasure hunters sweep a beach with metal detectors. Each probe reports how far it is from the buried coin; the team keeps its closest reading.

- **Explains:** Random search; Hyperparameter sweeps; Best-of-n sampling; Extreme value statistics
- **Teaching objectives:** Show diminishing returns of more random samples; Explain best-of-n selection
- **Entities:** Probes (samples); Coin (optimum); Closest reading (best so far)
- **Relationships:** Each probe lands uniformly on the beach; The team keeps the minimum distance
- **State:** Mean best distance; 90th percentile best distance
- **Rules:** Each trial draws n independent probe distances; The result is the minimum
- **Constraints:** Probes are independent; Fixed beach width
- **Levers:** Number of probes
- **Observables:** Mean best distance; P90 best distance
- **Discoveries:** Going from 2 to 8 probes helps a lot; going further helps less; The worst case improves too, not just the average
- **Visual:** A beach strip with probe flags appearing; the closest flag glows; a curve of best distance versus number of probes.
- **Progressive reveal:** (1) Two probes: guess the expected best distance (2) Eight probes: compare (3) Ask when to stop sampling and start thinking
- **Assumptions:** Uniform probe placement; No learning between probes
- **Where it breaks:** Smart search uses earlier readings (gradient, Bayesian optimization); Real objectives have many dimensions

**Recipe.** How much closer does the best probe get with four times as many probes? Predict: The mean best distance falls from about 33 m to about 11 m: a big gain, but less than fourfold. Intervention: Use eight probes instead of two
`node metaphors/run.mjs metal-detector-sweep` compares both runs after 5 steps.

```json
{"engine":"monteCarlo","config":{"batch":1000,"quantiles":[0.5,0.9],"experiments":[{"name":"Sweep","operation":"min","inputs":[{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100}]}]},"steps":5,"set":{"experiments.0.inputs":[{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100},{"kind":"uniform","min":0,"max":100}]},"observe":{"Mean best distance (m)":"results.0.mean","P90 best distance (m)":"results.0.quantiles.1"}}
```

### Tailor's fitting

Optimization and search · mechanisms: overfitting, regularization, generalization · engine: [`regression`](../sim/regression.md) · signals: error

A tailor fits a suit from seven measurements of ten customers, then the suit must fit ten new customers.

- **Explains:** Overfitting; Regularization; Train/validation split; Bias-variance trade-off
- **Teaching objectives:** Show the gap between training and validation error; Show how restraint (ridge) improves generalization
- **Entities:** Customers (rows); Measurements (predictors); Fit quality (response); Tailor's pattern (model)
- **Relationships:** Only chest truly predicts fit; other measurements are noise; More free parameters fit training customers more closely
- **State:** Training RMSE; Validation RMSE; Coefficients
- **Rules:** Each fit draws a fresh split; Least squares (optionally ridge) on the training rows
- **Constraints:** Ten training rows; Seven predictors
- **Levers:** Ridge penalty; Predictors used
- **Observables:** Training RMSE; Validation RMSE
- **Discoveries:** A perfect fit on the first customers is a warning, not a success; A penalty worsens training fit and improves new customers
- **Visual:** A tailor's mannequin with pins at each measurement; two scorecards for the fitting room and the street.
- **Progressive reveal:** (1) Fit with all measurements: brilliant in the shop (2) Show the new customers (3) Add restraint and compare
- **Assumptions:** Synthetic data: only chest matters; Linear model
- **Where it breaks:** Real tailoring is not linear regression; Ridge does not select features

**Recipe.** Does a tailor who follows every measurement fit new customers better? Predict: Unrestrained fitting nearly zeroes training error but fits new customers badly; ridge raises training error and lowers validation error. Intervention: Add a ridge penalty of 30
`node metaphors/run.mjs tailors-fitting` compares both runs after 20 steps.

```json
{"engine":"regression","config":{"predictors":["chest","sleeve","collar","shoulder","waist","inseam","hat"],"response":"fit","validation":10,"ridge":0,"data":{"columns":[{"name":"chest","values":[3.2,1.5,6.5,0.7,5.4,3.7,0.6,5.1,0.4,4.3,0.7,0.9,4.2,8.3,1.2,2.2,6.3,9.5,5.8,4]},{"name":"sleeve","values":[9.8,0.5,8.6,2.9,1.4,1.2,3.1,8.2,1.8,5.8,6.4,3.7,5.5,0.6,0.6,2.1,6.8,4.3,3.1,5.9]},{"name":"collar","values":[4.5,3,7.9,7,2.4,5.7,5.3,8.8,7.3,2.9,9.8,1.2,4.2,7.6,1.5,4.9,0.4,6.7,7.6,5.7]},{"name":"shoulder","values":[8.8,3.1,7,5.9,5.8,4.6,8.4,9.4,4.7,6.6,0.6,7,6.5,9.9,8.2,2.8,3.9,6.7,0.2,4.6]},{"name":"waist","values":[1.7,1.2,0.6,7.7,1.3,2.5,3.9,8.7,0.8,4.5,5.5,8.8,8.2,8.6,2.8,4.2,3.6,8.8,9.6,1.5]},{"name":"inseam","values":[1.8,2.3,2.3,4.8,5.9,2.6,0,4.2,3.7,5.7,9.5,6.9,5.2,6.2,6.8,0.5,9,7.8,8.7,8]},{"name":"hat","values":[3.9,4,1,6.3,0.6,0.7,2.1,1.6,3.4,0.5,0,1.5,1,3.6,0.3,8.7,6.1,1.5,2.5,3.5]},{"name":"fit","values":[5.4,4.2,18.5,-6.3,7.4,8.1,2.4,10.9,-0.5,10.6,2.2,0.2,15.7,17.7,0.7,4.1,11.9,18.8,3.4,6.5]}]}},"steps":20,"set":{"ridge":30},"observe":{"Training RMSE":"scores.0.rmse","Validation RMSE":"scores.1.rmse"}}
```

### Car wash crew

Optimization and search · mechanisms: allocation, bottleneck, balancing · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: queue, throughput

A car wash has four stations: soap, scrub, rinse and dry. The owner has five staff to place.

- **Explains:** Line balancing; Capacity planning; Team allocation; Constraint optimization
- **Teaching objectives:** Find the staffing that balances the line; Show that moving capacity to the bottleneck beats adding capacity elsewhere
- **Entities:** Cars (jobs); Stations (stages); Staff (workers)
- **Relationships:** Each staffer serves one car at a station; The slowest station per staffer sets throughput
- **State:** Queue at each station; Cars completed
- **Rules:** Cars arrive regularly; Each station has a fixed service time per car
- **Constraints:** Five staff in total; Unbounded waiting lanes
- **Levers:** Staff per station
- **Observables:** Scrub queue; Cars completed
- **Discoveries:** Moving one person from rinse to scrub drains the queue; The best allocation equalizes service time per staffer
- **Visual:** Four colored bays in a row with staff icons you drag between bays; queued cars stack outside.
- **Progressive reveal:** (1) Even-ish staffing: where do cars pile up? (2) Move one staffer (3) Find the balanced allocation
- **Assumptions:** Deterministic service; Staff equally skilled everywhere
- **Where it breaks:** Real staff have specialties; Switching costs time

**Recipe.** Where should the fifth staffer work? Predict: Moving a staffer from rinse to scrub empties the scrub queue without creating a new one at rinse. Intervention: Move one staffer from rinse to scrub
`node metaphors/run.mjs car-wash-crew` compares both runs after 300 steps.

```json
{"engine":"pipeline","config":{"arrivalInterval":1,"stages":[{"name":"Soap","serviceTime":0.8},{"name":"Scrub","serviceTime":2.6,"workers":2},{"name":"Rinse","serviceTime":0.9,"workers":2},{"name":"Dry","serviceTime":0.9}]},"steps":300,"set":{"stages.1.workers":3,"stages.2.workers":1},"observe":{"Cars waiting at scrub":"stages.1.queued","Cars waiting at rinse":"stages.2.queued"}}
```

## Probability and uncertainty

What does a single outcome say about the distribution behind it?

| Metaphor | Engine | Teaches |
|---|---|---|
| [morning-commute](#morning-commute) | `monteCarlo` | Show why plans should use percentiles, not averages |
| [smoke-alarm](#smoke-alarm) | `bayes` | Show how the base rate drives the meaning of an alarm |
| [galton-board](#galton-board) | `inference` | Show the standard error shrinking with sample size |
| [street-corner-poll](#street-corner-poll) | `population` | Show that more responses do not fix selection bias |

### Morning commute

Probability and uncertainty · mechanisms: sum of uncertain durations, tail risk, percentiles · engine: [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) · signals: tail, spread, estimate

A commuter walks to the station, rides a train and catches a bus. Each leg varies day to day.

- **Explains:** Monte Carlo forecasting; P90 estimates; Latency budgets; Tail latency
- **Teaching objectives:** Show why plans should use percentiles, not averages; Show how one volatile leg widens the tail
- **Entities:** Legs (inputs); Total trip (sum)
- **Relationships:** Total time is the sum of leg times; Variance adds across legs
- **State:** Mean trip time; P50 and P90 trip time
- **Rules:** Each trial draws every leg from its distribution; The trip time is their sum
- **Constraints:** Legs are independent
- **Levers:** Bus variability; Leg means
- **Observables:** Mean trip; P90 trip
- **Discoveries:** A volatile bus moves the P90 far more than the mean; Leaving 'average time' early makes you late often
- **Visual:** A route map with three leg segments whose lengths jitter each trial; a histogram of arrival times with a P90 flag.
- **Progressive reveal:** (1) Show one day's trip (2) Run 1000 days and show the histogram (3) Replace the bus with a volatile one
- **Assumptions:** Independent legs; Lognormal bus delay
- **Where it breaks:** Missed connections create jumps, not smooth sums; Weather correlates legs
- **Alternatives:** [`inference`](../sim/inference.md): Interval around the mean trip

**Recipe.** If the bus becomes unreliable, how early must the commuter leave? Predict: The mean trip grows by about two minutes but the P90 grows by about eight. Intervention: Make the bus leg volatile
`node metaphors/run.mjs morning-commute` compares both runs after 5 steps.

```json
{"engine":"monteCarlo","config":{"batch":1000,"quantiles":[0.5,0.9],"experiments":[{"name":"Trip","inputs":[{"kind":"uniform","min":8,"max":12},{"kind":"triangular","min":18,"mode":20,"max":26},{"kind":"lognormal","mean":2.2,"sd":0.1}]}]},"steps":5,"set":{"experiments.0.inputs.2.sd":0.6},"observe":{"Mean trip (min)":"results.0.mean","P90 trip (min)":"results.0.quantiles.1"}}
```

### Smoke alarm

Probability and uncertainty · mechanisms: base rate, Bayesian update, false positives · engine: [`bayes`](../sim/bayes.md) · signals: estimate, uncertainty

A smoke alarm beeps in the night. Real fires are rare; burnt toast is common.

- **Explains:** Bayes' theorem; Base-rate neglect; Alert fatigue; Precision of monitors
- **Teaching objectives:** Show how the base rate drives the meaning of an alarm; Contrast sensitivity with posterior probability
- **Entities:** Alarm (test); Fire (hidden cause); Base rate (prior)
- **Relationships:** Sensitivity: P(alarm | fire); False positive rate: P(alarm | no fire)
- **State:** Prior probability of fire; Posterior probability after the beep
- **Rules:** One beep updates prior odds by the likelihood ratio
- **Constraints:** Sensitivity and false positive rate fixed
- **Levers:** Base rate; Sensitivity; False positive rate
- **Observables:** Posterior probability of fire
- **Discoveries:** A 95% sensitive alarm can still mean 'probably toast'; Context that raises the base rate changes the same beep's meaning
- **Visual:** A bedroom with a ceiling alarm; a jar of 100 tokens where fire tokens are highlighted, filtered by the beep.
- **Progressive reveal:** (1) Ask how likely a fire is after a beep (2) Show the token jar (3) Raise the base rate (smell of smoke) and update again
- **Assumptions:** One independent observation; Fixed rates
- **Where it breaks:** Repeated beeps are not independent; Real alarms have different failure modes

**Recipe.** After one beep, how likely is a real fire? Predict: With a 1% base rate a beep means about 16% fire; if you also smell smoke (20% base rate) the same beep means over 80%. Intervention: You also smell smoke: base rate 20%
`node metaphors/run.mjs smoke-alarm` compares both runs after 1 steps.

```json
{"engine":"bayes","config":{"family":"binary","baseRate":0.01,"sensitivity":0.95,"falsePositive":0.05,"column":"beep","data":{"columns":[{"name":"beep","values":[1]}]}},"steps":1,"set":{"baseRate":0.2},"observe":{"Probability of fire":"posterior.estimate"}}
```

### Galton board

Probability and uncertainty · mechanisms: sampling distribution, averaging, central limit · engine: [`inference`](../sim/inference.md) · signals: spread, uncertainty

Balls bounce through pegs into bins. Dropping a handful and averaging their positions makes the average land near the center.

- **Explains:** Standard error; Central limit theorem; Sample size; Noise in metrics
- **Teaching objectives:** Show the standard error shrinking with sample size; Separate spread of individuals from spread of averages
- **Entities:** Balls (draws); Handfuls (samples); Bins (outcomes)
- **Relationships:** Each trial averages size draws; The spread of averages falls like 1/√n
- **State:** Mean of averages; Spread of averages (stderr)
- **Rules:** Each trial resamples size values with replacement; Record the mean
- **Constraints:** Fixed skewed population
- **Levers:** Handful size
- **Observables:** Spread of averages; Theoretical standard error
- **Discoveries:** 25 draws cut the spread by a factor of 5; Averages look bell-shaped even from a skewed population
- **Visual:** A peg board dropping balls into bins; a second board of handful averages narrows as the handful grows.
- **Progressive reveal:** (1) Drop single balls (2) Average handfuls of 25 (3) Compare with the √n rule
- **Assumptions:** Independent draws with replacement
- **Where it breaks:** Correlated samples shrink slower; The CLT says nothing about bias

**Recipe.** How much narrower is the spread of averages of 25 balls than of single balls? Predict: About five times narrower (√25), close to the theoretical standard error. Intervention: Average handfuls of 25
`node metaphors/run.mjs galton-board` compares both runs after 5 steps.

```json
{"engine":"inference","config":{"method":"sampling","column":"bounce","size":1,"batch":200,"data":{"columns":[{"name":"bounce","values":[1,2,2,3,3,3,4,4,5,9]}]}},"steps":5,"set":{"size":25},"observe":{"Spread of averages":"result.stderr","Theoretical SE":"theoreticalSE"}}
```

### Street corner poll

Probability and uncertainty · mechanisms: selection bias, sampling design, nonresponse · engine: [`population`](../sim/population.md) · signals: bias, error

A reporter polls people outside a gym about weekly exercise hours. Gym-goers answer far more often than others.

- **Explains:** Selection bias; Survivorship bias; Nonresponse; Representative sampling
- **Teaching objectives:** Show that more responses do not fix selection bias; Show how equal response rates remove the bias
- **Entities:** Population frame; Respondents; Response propensity (weight)
- **Relationships:** Draw probability is proportional to response propensity; The sample mean drifts toward eager responders
- **State:** Population mean; Sample mean; Mean signed error
- **Rules:** Each survey draws respondents in proportion to response weight
- **Constraints:** Fixed frame; With replacement
- **Levers:** Response weights; Sample size
- **Observables:** Mean signed error
- **Discoveries:** A big biased poll is confidently wrong; Equalizing response removes the bias, not more volume
- **Visual:** A street with a gym door; respondent icons stream mostly from the gym; an error dial left of zero.
- **Progressive reveal:** (1) Poll 20 people and see the error (2) Poll more and see it stay (3) Equalize response and see it center
- **Assumptions:** Two groups; Known frame
- **Where it breaks:** Real weights are unknown; Response is correlated with the answer in complex ways

**Recipe.** Does the gym-door poll measure the town's exercise habits? Predict: The biased poll overestimates by about 2.4 hours (expected 0.9 × 8 + 0.1 × 2 − 5); equal response rates bring the error near zero. Intervention: Follow up so everyone responds equally
`node metaphors/run.mjs street-corner-poll` compares both runs after 20 steps.

```json
{"engine":"population","config":{"population":{"size":4,"data":{"columns":[{"name":"group","labels":["Gym","Gym","Street","Street"]},{"name":"hours","values":[8,8,2,2]},{"name":"response","values":[9,9,1,1]}]}},"outcome":"hours","cohort":"group","method":"biased","weight":"response","count":20,"replacement":true},"steps":20,"set":{"population.data.columns.2.values":[1,1,1,1]},"observe":{"Mean signed error (h)":"bias.estimate","Sample mean (h)":"sampleMean"}}
```

## Failure propagation and recovery

How does one failure spread, and what absorbs it?

| Metaphor | Engine | Teaches |
|---|---|---|
| [forest-fire](#forest-fire) | `agents` | Show how spread probability decides whether failures stay local |
| [water-tower-outage](#water-tower-outage) | `dynamics` | Show how buffers convert outages into delays |
| [village-flu](#village-flu) | `dynamics` | Show how lowering contact flattens the peak |

### Forest fire

Failure propagation and recovery · mechanisms: cascade, contagion, percolation · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: spread, share

A dry forest after lightning strikes. Burning trees ignite trees they touch; burnt trees become ash and cannot burn again.

- **Explains:** Cascading failure; Blast radius; Percolation threshold; Firebreaks and bulkheads
- **Teaching objectives:** Show how spread probability decides whether failures stay local; Show the threshold between small and runaway cascades
- **Entities:** Trees (agents); Lightning strikes (seeds); Ash (failed)
- **Relationships:** A green tree touching a burning one ignites with some chance; Burning trees burn out next tick
- **State:** Green trees; Burning trees; Ash
- **Rules:** Green → burning if a contact burns, with spread chance; Burning → ash with chance 0.5 per tick (a tree burns two ticks on average)
- **Constraints:** One random contact per tick; Fixed forest
- **Levers:** Spread chance (dryness, thinning); Initial strikes
- **Observables:** Ash (trees lost); Green trees left
- **Discoveries:** Below a threshold, fires burn out; above it, most of the forest is lost; Halving the spread chance saves far more than half the trees
- **Visual:** A forest grid where trees flicker orange then turn grey; a counter of trees lost.
- **Progressive reveal:** (1) Dry forest: watch the blaze (2) Thin the forest and compare (3) Relate to microservice blast radius
- **Assumptions:** Well-mixed contacts; No suppression
- **Where it breaks:** Real fires are spatial and wind-driven; Systems have recovery, forests do not here

**Recipe.** If thinning lowers the chance a fire jumps between trees, how much forest survives? Predict: With high spread chance most trees burn; below the threshold the fire dies out and most survive. Intervention: Thin the forest: spread chance 90% → 40%
`node metaphors/run.mjs forest-fire` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"types":[{"name":"Trees","count":1000,"state":"Green","rules":[{"from":"Green","to":"Burning","neighborState":"Burning","chance":0.9},{"from":"Burning","to":"Ash","chance":0.5}]},{"name":"Lightning","count":5,"state":"Burning","rules":[{"from":"Burning","to":"Ash"}]}]},"steps":60,"set":{"types.0.rules.0.chance":0.4},"observe":{"Trees lost":"types.0.states.2.count","Trees left":"types.0.states.0.count"}}
```

### Water tower outage

Failure propagation and recovery · mechanisms: buffer, outage, recovery · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, resource

A town draws from a water tower. The pump fails for ten hours; the tower's stored water keeps taps running until it runs dry.

- **Explains:** Buffers and caches; Graceful degradation; Recovery time; Error budgets
- **Teaching objectives:** Show how buffers convert outages into delays; Size a buffer for a known outage
- **Entities:** Pump (supplier); Tower (buffer); Town (consumer)
- **Relationships:** The pump fills the tower; The town drains it; An empty tower cannot serve demand
- **State:** Tower level; Water served
- **Rules:** Pump runs except between hours 10 and 20; Town demand is constant
- **Constraints:** Tower capacity; Flows cannot exceed stock
- **Levers:** Tower size; Outage length; Demand
- **Observables:** Water served; Tower level
- **Discoveries:** A big enough buffer hides the outage completely; Too small a buffer delays but does not prevent the shortage
- **Visual:** A water tower with a falling level gauge, a pump with a red outage light and taps that sputter when dry.
- **Progressive reveal:** (1) Normal day (2) Pump fails: watch the gauge (3) Bigger tower: outage invisible
- **Assumptions:** Constant demand; Outage window known
- **Where it breaks:** Real outages have uncertain length; Caches serve stale data, water is never stale

**Recipe.** Will the town notice a ten-hour pump outage? Predict: A 40-unit tower runs dry after five hours and the town loses water; a 120-unit tower bridges the outage. Intervention: Build a tower three times larger
`node metaphors/run.mjs water-tower-outage` compares both runs after 30 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"tower","initial":40,"capacity":40},{"name":"served","initial":0}],"auxiliaries":[{"name":"pumpUp","equation":{"op":"add","args":[{"op":"max","args":[{"value":0},{"op":"min","args":[{"value":1},{"op":"sub","args":[{"value":10},{"ref":"time"}]}]}]},{"op":"max","args":[{"value":0},{"op":"min","args":[{"value":1},{"op":"sub","args":[{"ref":"time"},{"value":20}]}]}]}]}}],"flows":[{"name":"pump","to":"tower","rate":{"op":"mul","args":[{"value":10},{"ref":"pumpUp"}]}},{"name":"taps","from":"tower","to":"served","rate":{"value":8}}]},"steps":30,"set":{"stocks.0.capacity":120,"stocks.0.initial":120},"observe":{"Water served":"stocks.1.value","Tower level":"stocks.0.value"}}
```

### Village flu

Failure propagation and recovery · mechanisms: contagion, peak, herd immunity · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: peak, stock

A flu season in a village of 1000. Infected people meet others; recovered people are immune.

- **Explains:** SIR model; Reproduction number; Incident spread; Viral adoption
- **Teaching objectives:** Show how lowering contact flattens the peak; Show the total infected depends on R
- **Entities:** Susceptible; Infected; Recovered
- **Relationships:** Infection rate ∝ S × I; Recovery rate ∝ I
- **State:** S, I, R counts; Peak infected
- **Rules:** S → I at β S I / N; I → R at γ I
- **Constraints:** Closed population; Permanent immunity
- **Levers:** Contact rate β; Recovery rate γ
- **Observables:** Infected now; Total ever infected
- **Discoveries:** Halving contact does not halve cases—it can prevent most; The epidemic stops before everyone is infected
- **Visual:** A village map whose houses color by state; an epidemic curve with peak marker.
- **Progressive reveal:** (1) Run the default season (2) Halve contacts (3) Explain R0 = β/γ
- **Assumptions:** Well mixed; Deterministic
- **Where it breaks:** Real networks are clustered; Small numbers make extinction likely
- **Alternatives:** [`agents`](../simulator-engineering.md#agent-populations): Individual villagers with stochastic contacts

**Recipe.** If villagers halve their contacts, how many get sick over the season? Predict: Total infected falls from about 94% to well under half of the village. Intervention: Halve contacts (β 0.3 → 0.15)
`node metaphors/run.mjs village-flu` compares both runs after 120 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"susceptible","initial":990},{"name":"infected","initial":10},{"name":"recovered","initial":0}],"auxiliaries":[{"name":"contacts","equation":{"op":"div","args":[{"op":"mul","args":[{"ref":"susceptible"},{"ref":"infected"}]},{"value":1000}]}}],"flows":[{"name":"infect","from":"susceptible","to":"infected","rate":{"op":"mul","args":[{"value":0.3},{"ref":"contacts"}]}},{"name":"recover","from":"infected","to":"recovered","rate":{"op":"mul","args":[{"value":0.1},{"ref":"infected"}]}}]},"steps":120,"set":{"flows.0.rate.args.0.value":0.15},"observe":{"Ever infected":"stocks.2.value","Infected now":"stocks.1.value"}}
```

## Adaptation and learning

How does evidence or practice change a system over time?

| Metaphor | Engine | Teaches |
|---|---|---|
| [rookie-free-throws](#rookie-free-throws) | `bayes` | Show how prior strength slows belief updates |
| [blacksmith-apprentices](#blacksmith-apprentices) | `agents` | Show that guided practice, not time, builds skill |
| [language-learner](#language-learner) | `dynamics` | Show that a stock with proportional decay saturates |

### Rookie free throws

Adaptation and learning · mechanisms: Bayesian learning, prior strength, evidence accumulation · engine: [`bayes`](../sim/bayes.md) · signals: estimate, uncertainty

A coach watches a new player's free throws. A skeptical coach starts from a strong belief that rookies make half; an open-minded one has no strong belief.

- **Explains:** Beta-binomial updating; Priors; Learning rate; A/B test early stopping
- **Teaching objectives:** Show how prior strength slows belief updates; Show uncertainty shrinking with evidence
- **Entities:** Shots (observations); Coach's belief (posterior)
- **Relationships:** Each make adds to α, each miss to β; Posterior mean = α / (α + β)
- **State:** Posterior mean; Posterior SD
- **Rules:** Shots are Bernoulli with the true rate; Conjugate beta update
- **Constraints:** Integer prior shapes
- **Levers:** Prior strength; True rate; Shots observed
- **Observables:** Posterior mean; Posterior SD
- **Discoveries:** A strong prior needs many shots to move; Both coaches converge eventually
- **Visual:** A basketball hoop with made/missed ticks; two belief curves (open and skeptical coach) narrowing.
- **Progressive reveal:** (1) Ten shots: compare beliefs (2) Thirty shots: converge (3) Ask what a 'strong prior' is in your team
- **Assumptions:** Independent shots; Fixed true rate
- **Where it breaks:** Players improve (non-stationary); Pressure changes the rate

**Recipe.** After ten shots by an 80% shooter, what does each coach believe? Predict: The open coach believes about 75%; the skeptical coach (prior 20/20) still believes about 56%. Intervention: Skeptical coach: prior 20 makes, 20 misses
`node metaphors/run.mjs rookie-free-throws` compares both runs after 10 steps.

```json
{"engine":"bayes","config":{"family":"beta","alpha":1,"beta":1,"truth":0.8,"count":40},"steps":10,"set":{"alpha":20,"beta":20},"observe":{"Believed rate":"posterior.estimate","Belief SD":"posterior.sd"}}
```

### Blacksmith apprentices

Adaptation and learning · mechanisms: skill accumulation, mentorship bottleneck, learning curve · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: rate, resource

Apprentices practice at a forge. Practice only counts when a master is free to give feedback; after enough guided practice an apprentice becomes a journeyman.

- **Explains:** Onboarding; Mentorship capacity; Deliberate practice; Bus factor
- **Teaching objectives:** Show that guided practice, not time, builds skill; Show mentorship as a capacity constraint on learning
- **Entities:** Apprentices (agents); Skill (attribute); Masters' time (resource)
- **Relationships:** Each guided session consumes master time and adds skill; Skill above a threshold promotes
- **State:** Apprentices; Journeymen; Total skill
- **Rules:** An apprentice with enough skill is promoted; Otherwise practice with feedback if a master is free
- **Constraints:** Masters' sessions per tick
- **Levers:** Master capacity; Skill threshold
- **Observables:** Journeymen; Total skill
- **Discoveries:** Spreading scarce mentoring evenly can delay every promotion; Tripling mentors turns zero journeymen into a full cohort
- **Visual:** A forge with apprentice icons whose hammers glow as skill grows; masters move between them.
- **Progressive reveal:** (1) One master for thirty apprentices (2) Add masters (3) Discuss pairing and documentation as mentor multipliers
- **Assumptions:** Each guided session adds one skill point; Identical apprentices
- **Where it breaks:** Learning is not linear; Peers also teach

**Recipe.** With three times as many masters, how many apprentices qualify in 60 days? Predict: Two masters spread their time so thinly that nobody qualifies in 60 days; six masters qualify all thirty. Intervention: Six masters instead of two
`node metaphors/run.mjs blacksmith-apprentices` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"resources":[{"name":"Masters","capacity":2,"refill":2}],"types":[{"name":"Apprentices","count":30,"state":"Apprentice","attributes":[{"name":"skill","value":0}],"rules":[{"from":"Apprentice","to":"Journeyman","attribute":"skill","min":10},{"from":"Apprentice","attribute":"skill","add":1,"resource":"Masters"}]}]},"steps":60,"set":{"resources.0.capacity":6,"resources.0.refill":6},"observe":{"Journeymen":"types.0.states.1.count","Total skill":"types.0.attributes.0.total"}}
```

### Language learner

Adaptation and learning · mechanisms: accumulation, decay, equilibrium · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, rate

A learner adds new words every day and forgets a share of the words they know. Spaced review lowers forgetting.

- **Explains:** Knowledge decay; Documentation rot; Cache eviction; Stock equilibrium
- **Teaching objectives:** Show that a stock with proportional decay saturates; Show that lowering decay raises the ceiling
- **Entities:** Known words (stock); Learning (inflow); Forgetting (outflow)
- **Relationships:** Forgetting is proportional to words known; Equilibrium = learning ÷ forgetting rate
- **State:** Words known
- **Rules:** Constant learning inflow; Forgetting = rate × known
- **Constraints:** Nonnegative stock
- **Levers:** Words learned per day; Forgetting rate
- **Observables:** Words known
- **Discoveries:** Studying more raises the plateau linearly; forgetting less raises it a lot; Plateaus are equilibria, not limits of ability
- **Visual:** A notebook whose pages fill while older pages fade; a plateau line on a vocabulary chart.
- **Progressive reveal:** (1) Run 100 days: plateau (2) Add spaced review (3) Compare with studying twice as much
- **Assumptions:** Constant rates; Uniform forgetting
- **Where it breaks:** Memory decay is not exponential for all items; Learning rate changes with level

**Recipe.** Does spaced review that cuts forgetting from 10% to 3% a day change the plateau? Predict: The plateau rises from about 200 to about 600 words. Intervention: Spaced review: forgetting 10% → 3%
`node metaphors/run.mjs language-learner` compares both runs after 100 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"known","initial":0}],"flows":[{"name":"learn","to":"known","rate":{"value":20}},{"name":"forget","from":"known","rate":{"op":"mul","args":[{"value":0.1},{"ref":"known"}]}}]},"steps":100,"set":{"flows.1.rate.args.0.value":0.03},"observe":{"Words known":"stocks.0.value"}}
```

## Trust and governance

How do rules, checks and confidence decide what a group trusts?

| Metaphor | Engine | Teaches |
|---|---|---|
| [bank-run](#bank-run) | `agents` | Show how trust collapses through imitation |
| [courtroom-verdict](#courtroom-verdict) | `inference` | Show the trade-off between false positives and power |
| [two-key-vault](#two-key-vault) | `monteCarlo` | Show how independent controls multiply protection |
| [hospital-league-table](#hospital-league-table) | `causal` | Show that raw comparisons can reverse the true effect |

### Bank run

Trust and governance · mechanisms: panic contagion, self-fulfilling expectation, reserve depletion · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: resource, share

Depositors in a small bank hear that neighbors withdrew. Worried depositors queue to withdraw while reserves last.

- **Explains:** Bank runs; Retry storms; Self-fulfilling prophecy; Deposit insurance
- **Teaching objectives:** Show how trust collapses through imitation; Show how a guarantee calms the run
- **Entities:** Depositors (agents); Reserves (resource); Rumor starters
- **Relationships:** Seeing a withdrawal makes a depositor worried; Worried depositors withdraw while reserves last; Reassurance calms the worried
- **State:** Calm; Worried; Withdrawn; Reserves
- **Rules:** Calm → worried if a contact withdrew; Worried → withdrawn using reserves; Worried → calm with reassurance chance
- **Constraints:** Finite reserves; No refill
- **Levers:** Reassurance chance (insurance); Reserves; Panic chance
- **Observables:** Withdrawn depositors; Reserves left
- **Discoveries:** A few withdrawals can drain a solvent bank; Credible reassurance stops the cascade cheaply
- **Visual:** A bank facade with a growing line at the door; reserves as a vault gauge.
- **Progressive reveal:** (1) Rumor starts: watch the line (2) Add insurance (3) Relate to retry storms against a recovering service
- **Assumptions:** Well-mixed contacts; No new deposits
- **Where it breaks:** Real runs depend on fundamentals and news; Insurance has limits and moral hazard

**Recipe.** Does a deposit guarantee that reassures worried depositors stop the run? Predict: Without it reserves run out; with it, far fewer withdraw and reserves survive. Intervention: Deposit guarantee: reassurance 10% → 70%
`node metaphors/run.mjs bank-run` compares both runs after 40 steps.

```json
{"engine":"agents","config":{"resources":[{"name":"Reserves","capacity":120,"refill":0}],"types":[{"name":"Depositors","count":300,"state":"Calm","rules":[{"from":"Calm","to":"Worried","neighborState":"Withdrawn","chance":0.5},{"from":"Worried","to":"Calm","chance":0.1},{"from":"Worried","to":"Withdrawn","resource":"Reserves","chance":0.5}]},{"name":"Rumor starters","count":5,"state":"Withdrawn"}]},"steps":40,"set":{"types.0.rules.1.chance":0.7},"observe":{"Withdrawn":"types.0.states.2.count","Reserves left":"resources.0.available"}}
```

### Courtroom verdict

Trust and governance · mechanisms: error trade-off, threshold, statistical power · engine: [`inference`](../sim/inference.md) · signals: error, rate

A court decides many cases. A stricter standard of proof convicts fewer innocents but lets more guilty people go.

- **Explains:** Type I and II errors; Significance level; Statistical power; Alert thresholds
- **Teaching objectives:** Show the trade-off between false positives and power; Make α and β tangible
- **Entities:** Cases (tests); Evidence (statistic); Standard of proof (α)
- **Relationships:** Lower α means fewer false convictions; Lower α means lower power at the same evidence
- **State:** False conviction rate; Conviction rate of the guilty (power)
- **Rules:** Each trial simulates a z test with a given effect and size
- **Constraints:** Known-variance test
- **Levers:** α (standard of proof); Effect size; Evidence size
- **Observables:** False positive rate; Power
- **Discoveries:** Moving α from 5% to 0.1% cuts false convictions 50× but loses much power; More evidence restores power
- **Visual:** A courtroom with two juries: one for innocent defendants, one for guilty; gavel counts for each verdict.
- **Progressive reveal:** (1) Usual standard (2) Strict standard (3) More evidence (larger n)
- **Assumptions:** Known variance; Independent cases
- **Where it breaks:** Courts are not z tests; Evidence quality varies

**Recipe.** What does a much stricter standard of proof cost? Predict: False convictions fall from about 5% to about 0.1%, but power falls from about 70% to about 20%. Intervention: Stricter standard: α 0.05 → 0.001
`node metaphors/run.mjs courtroom-verdict` compares both runs after 5 steps.

```json
{"engine":"inference","config":{"method":"power","size":25,"effect":0.5,"comparisons":1,"alpha":0.05,"batch":1000},"steps":5,"set":{"alpha":0.001},"observe":{"Innocents convicted":"falsePositive","Guilty convicted (power)":"power"}}
```

### Two-key vault

Trust and governance · mechanisms: independent checks, defense in depth, joint probability · engine: [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) · signals: rate, estimate

A vault opens only when two officers turn their keys. Each officer is occasionally careless or compromised.

- **Explains:** Two-person rule; Code review; Multi-factor authentication; Swiss cheese model
- **Teaching objectives:** Show how independent controls multiply protection; Show the independence assumption
- **Entities:** Officers (controls); Vault breach (event)
- **Relationships:** Breach requires all controls to fail; Probability multiplies only if failures are independent
- **State:** Breach probability
- **Rules:** Each trial draws a failure for each officer; Breach = product of failures
- **Constraints:** Independent failures
- **Levers:** Number of keys; Failure rate per officer
- **Observables:** Breach probability
- **Discoveries:** Two 5% controls give 0.25%, not 2.5%; Correlated failures (same phishing email) erase the gain
- **Visual:** A vault door with key slots; a dot rain of trials where only doubly-failed dots pass through.
- **Progressive reveal:** (1) One key (2) Two keys (3) Discuss a shared weakness that correlates them
- **Assumptions:** Independent failures
- **Where it breaks:** Real controls share causes; Attackers adapt

**Recipe.** How much safer is a vault with two keys instead of one? Predict: Breach probability falls from about 5% to about 0.25%. Intervention: Require a second key
`node metaphors/run.mjs two-key-vault` compares both runs after 5 steps.

```json
{"engine":"monteCarlo","config":{"batch":20000,"experiments":[{"name":"Breach","operation":"product","inputs":[{"kind":"bernoulli","p":0.05}]}]},"steps":5,"set":{"experiments.0.inputs":[{"kind":"bernoulli","p":0.05},{"kind":"bernoulli","p":0.05}]},"observe":{"Breach probability":"results.0.mean"}}
```

### Hospital league table

Trust and governance · mechanisms: confounding, Simpson's paradox, causal effect · engine: [`causal`](../sim/causal.md) · signals: effect, bias

A league table ranks two hospitals by survival. The city hospital takes the severe cases.

- **Explains:** Confounding; Simpson's paradox; Dashboard metrics; Randomized experiments
- **Teaching objectives:** Show that raw comparisons can reverse the true effect; Show how randomization removes confounding
- **Entities:** Patients; Severity (confounder); Hospital (treatment); Survival (outcome)
- **Relationships:** Severity raises city admission; Severity lowers survival; City care slightly raises survival
- **State:** Raw association; Paired causal effect
- **Rules:** Draw severity, then hospital, then survival from structural equations
- **Constraints:** Declared causal graph
- **Levers:** How strongly severity drives admission
- **Observables:** Raw survival difference; True effect
- **Discoveries:** The better hospital looks worse in the table; Assigning hospitals at random makes the table tell the truth
- **Visual:** Two hospital buildings with patient icons colored by severity; a league table that flips when severity is shown.
- **Progressive reveal:** (1) Show the table (2) Reveal severity (3) Randomize admission
- **Assumptions:** Severity is the only confounder
- **Where it breaks:** Real case mix has many dimensions; Randomizing hospitals is rarely possible

**Recipe.** Is the hospital with lower survival in the table actually worse? Predict: The raw table shows the city hospital about 36 points worse though it truly helps by about 4.5; with random admission the raw difference matches the true effect. Intervention: Assign hospitals at random
`node metaphors/run.mjs hospital-league-table` compares both runs after 10 steps.

```json
{"engine":"causal","config":{"batch":500,"treatment":"city","outcome":"survived","stratum":"severe","assumptions":"Severity alone confounds hospital choice and survival. Both hospitals treat both severities. Independent patients.","nodes":[{"name":"severe","draw":{"kind":"bernoulli","p":0.5}},{"name":"city","probability":{"op":"add","args":[{"value":0.1},{"op":"mul","args":[{"value":0.8},{"ref":"severe"}]}]}},{"name":"survived","probability":{"op":"add","args":[{"op":"sub","args":[{"value":0.9},{"op":"mul","args":[{"value":0.5},{"ref":"severe"}]}]},{"op":"mul","args":[{"value":0.05},{"ref":"city"}]}]}}]},"steps":10,"set":{"nodes.1.probability":{"value":0.5}},"observe":{"Raw survival difference":"groups.0.association.estimate","True effect":"groups.0.effect.estimate"}}
```

## Information transmission

How does a message spread, degrade or get confirmed?

| Metaphor | Engine | Teaches |
|---|---|---|
| [whisper-chain](#whisper-chain) | `monteCarlo` | Show how per-hop reliability compounds |
| [village-rumor](#village-rumor) | `agents` | Show why rumors never reach everyone |
| [registered-post](#registered-post) | `pipeline` | Show how retries trade latency for delivery |

### Whisper chain

Information transmission · mechanisms: degradation, serial reliability, noise accumulation · engine: [`monteCarlo`](../simulator-engineering.md#monte-carlo-experiments) · signals: rate, error

Children pass a whispered message down a line. Each child repeats it correctly with high probability.

- **Explains:** Telephone game; Serial reliability; Error accumulation; Handoff loss in organizations
- **Teaching objectives:** Show how per-hop reliability compounds; Motivate checksums and shorter chains
- **Entities:** Children (hops); Message (signal)
- **Relationships:** The message survives only if every hop succeeds; Survival = reliability ^ hops
- **State:** Probability the message arrives intact
- **Rules:** Each hop succeeds independently; Arrival = product of successes
- **Constraints:** Independent hops
- **Levers:** Hops; Per-hop reliability
- **Observables:** Intact arrival rate
- **Discoveries:** Ten 90% hops deliver intact only about one time in three; Shortening the chain beats training each child
- **Visual:** A line of children with speech bubbles that garble; a survival bar shrinking with each hop.
- **Progressive reveal:** (1) Five children (2) Ten children (3) Add a checkpoint (repeat back) and discuss
- **Assumptions:** Independent errors; Binary intact or not
- **Where it breaks:** Real messages degrade partially; Errors can cancel out

**Recipe.** If the line doubles from five to ten children, how often does the message survive? Predict: Intact arrivals fall from about 59% to about 35%. Intervention: Ten children instead of five
`node metaphors/run.mjs whisper-chain` compares both runs after 5 steps.

```json
{"engine":"monteCarlo","config":{"batch":10000,"experiments":[{"name":"Chain","operation":"product","inputs":[{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9}]}]},"steps":5,"set":{"experiments.0.inputs":[{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9},{"kind":"bernoulli","p":0.9}]},"observe":{"Intact arrival rate":"results.0.mean"}}
```

### Village rumor

Information transmission · mechanisms: diffusion, saturation, stifling · engine: [`agents`](../simulator-engineering.md#agent-populations) · signals: share, spread

A rumor spreads through a village. Spreaders tell anyone who has not heard; they lose interest when they meet others who already know.

- **Explains:** Daley-Kendall rumor model; Announcement reach; Gossip protocols; Viral marketing
- **Teaching objectives:** Show why rumors never reach everyone; Show how losing interest limits reach
- **Entities:** Villagers (agents); Unaware, spreader and stifler states
- **Relationships:** Spreaders meeting unaware villagers convert them; Spreaders meeting other spreaders may stop
- **State:** Unaware; Spreading; Stifled
- **Rules:** Unaware → spreader on contact with a spreader (50%); Spreader → stifled on contact with a spreader or stifler, with the boredom chance
- **Constraints:** One random contact per tick
- **Levers:** Stifling chance; Initial spreaders
- **Observables:** Villagers who never heard
- **Discoveries:** Even a perfect rumor leaves some villagers unaware; Faster boredom shrinks reach
- **Visual:** Village houses lighting up as the rumor arrives; spreader icons fade to grey as they lose interest.
- **Progressive reveal:** (1) Run the rumor (2) Raise boredom (3) Compare with a broadcast (everyone hears)
- **Assumptions:** Well mixed; Spreaders stop only on meeting spreaders
- **Where it breaks:** Real networks have hubs; Media broadcasts bypass contacts

**Recipe.** If spreaders get bored faster, how many villagers never hear? Predict: Faster boredom leaves many more villagers unaware. Intervention: Boredom chance 20% → 80%
`node metaphors/run.mjs village-rumor` compares both runs after 60 steps.

```json
{"engine":"agents","config":{"types":[{"name":"Villagers","count":500,"state":"Unaware","rules":[{"from":"Unaware","to":"Spreading","neighborState":"Spreading","chance":0.5},{"from":"Spreading","to":"Stifled","neighborState":"Spreading","chance":0.2},{"from":"Spreading","to":"Stifled","neighborState":"Stifled","chance":0.2}]},{"name":"Gossips","count":3,"state":"Spreading"}]},"steps":60,"set":{"types.0.rules.1.chance":0.8,"types.0.rules.2.chance":0.8},"observe":{"Never heard":"types.0.states.0.count","Stifled":"types.0.states.2.count"}}
```

### Registered post

Information transmission · mechanisms: retry, acknowledgment, reliability · engine: [`pipeline`](../simulator-engineering.md#discrete-event-pipelines) · signals: latency, rate

A courier delivers registered letters. If nobody signs, the courier tries again later; after three failed attempts the letter is returned.

- **Explains:** Retries with acknowledgment; At-least-once delivery; TCP retransmission; Timeouts
- **Teaching objectives:** Show how retries trade latency for delivery; Show retry limits creating failures
- **Entities:** Letters (messages); Courier (channel); Signature (acknowledgment)
- **Relationships:** Unsigned deliveries retry; Retries consume courier capacity
- **State:** Delivered; Returned; Retries; Mean delivery time
- **Rules:** Each attempt fails with a probability; Failed attempts retry up to a limit
- **Constraints:** Retry limit; Courier capacity
- **Levers:** Failure probability; Retry limit
- **Observables:** Retries; Returned letters; Mean latency
- **Discoveries:** Retries hide failures but cost latency and capacity; High failure rates overwhelm the retry budget
- **Visual:** A courier van looping between sorting office and doors; letters with signature ticks or return stamps.
- **Progressive reveal:** (1) Reliable recipients (2) Many absent recipients (3) Compare with a handshake
- **Assumptions:** Independent failures; Fixed retry delay
- **Where it breaks:** Network retries can duplicate messages; Real couriers leave notices
- **Alternatives:** [`handshake`](../simulator-catalog.md#model-catalog): Step-through acknowledgment protocol

**Recipe.** What happens when half the recipients are not home? Predict: Retries and mean delivery time jump and some letters are returned. Intervention: Raise the no-signature rate to 50%
`node metaphors/run.mjs registered-post` compares both runs after 1500 steps.

```json
{"engine":"pipeline","config":{"graph":{"entry":"Sorting","arrival":{"kind":"exponential","rate":0.5},"nodes":[{"name":"Sorting","service":{"kind":"constant","value":0.2},"next":["Courier"]},{"name":"Courier","workers":2,"service":{"kind":"uniform","min":1,"max":2},"retry":{"to":"Courier","p":0.1,"limit":3}}]}},"steps":1500,"set":{"graph.nodes.1.retry.p":0.5},"observe":{"Retries":"retries","Returned":"failed","Mean delivery time":"meanLatency"}}
```

## Conservation and accumulation

What is conserved, and how does a stock integrate its flows?

| Metaphor | Engine | Teaches |
|---|---|---|
| [bathtub](#bathtub) | `dynamics` | Show that a stock integrates inflow minus outflow |
| [warm-metal-rod](#warm-metal-rod) | `pde1d` | Show that diffusion spreads but conserves heat in a closed system |
| [river-dye-release](#river-dye-release) | `pde1d` | Show transport delay and spreading |

### Bathtub

Conservation and accumulation · mechanisms: accumulation, equilibrium, stock and flow · engine: [`dynamics`](../simulator-engineering.md#stock-and-flow-dynamics) · signals: stock, rate

A bathtub with the tap running and the drain open. The drain empties faster the fuller the tub is.

- **Explains:** Stocks and flows; Backlog; Little's law; Steady state
- **Teaching objectives:** Show that a stock integrates inflow minus outflow; Show equilibrium where inflow equals outflow
- **Entities:** Water (stock); Tap (inflow); Drain (outflow)
- **Relationships:** Level rises when inflow exceeds outflow; Drain outflow ∝ level
- **State:** Water level; Water drained
- **Rules:** Constant tap; Drain = rate × level
- **Constraints:** Conservation: in − out = change
- **Levers:** Tap rate; Drain rate
- **Observables:** Water level
- **Discoveries:** Doubling the tap doubles the equilibrium level; The level keeps rising after the tap is lowered if inflow still exceeds outflow
- **Visual:** A bathtub cross-section with tap and drain arrows sized by flow; a level line.
- **Progressive reveal:** (1) Fill and watch equilibrium (2) Double the tap (3) Relate to a backlog with fixed team capacity
- **Assumptions:** Linear drain
- **Where it breaks:** Real drains are nonlinear; Teams are not drains

**Recipe.** If the tap runs twice as fast, how high does the water settle? Predict: The equilibrium level doubles from about 25 to about 50. Intervention: Double the tap
`node metaphors/run.mjs bathtub` compares both runs after 40 steps.

```json
{"engine":"dynamics","config":{"stocks":[{"name":"water","initial":0},{"name":"drained","initial":0}],"flows":[{"name":"tap","to":"water","rate":{"value":5}},{"name":"drain","from":"water","to":"drained","rate":{"op":"mul","args":[{"value":0.2},{"ref":"water"}]}}]},"steps":40,"set":{"flows.0.rate.value":10},"observe":{"Water level":"stocks.0.value","Water drained":"stocks.1.value"}}
```

### Warm metal rod

Conservation and accumulation · mechanisms: diffusion, conservation, boundary flux · engine: [`pde1d`](../simulator-pde.md#declarative-1d-pdes) · signals: stock, spread

A metal rod heated in the middle. With insulated ends the heat spreads but stays; with ends in ice the heat leaks out.

- **Explains:** Heat equation; Conservation laws; Load spreading; Boundary conditions
- **Teaching objectives:** Show that diffusion spreads but conserves heat in a closed system; Show leakage through open boundaries
- **Entities:** Heat (field); Rod cells; Ends (boundaries)
- **Relationships:** Heat flows from hot to cold; Closed ends: zero flux; cold ends: heat leaves
- **State:** Temperature per cell; Total heat
- **Rules:** Flux ∝ temperature gradient
- **Constraints:** Total heat changes only through boundaries
- **Levers:** Boundary type; Diffusion
- **Observables:** Total heat; Heat lost through the ends
- **Discoveries:** Insulated rods flatten but keep all heat; Cold ends drain heat steadily
- **Visual:** A glowing rod colored by temperature with end caps that switch between insulation and ice.
- **Progressive reveal:** (1) Insulated ends (2) Ice at both ends (3) Measure heat lost
- **Assumptions:** 1D, uniform material; Open boundaries copy the edge cell (insulated) unless a fixed ghost value is set
- **Where it breaks:** Real rods radiate heat along their length

**Recipe.** After two seconds, how much heat is left when the ends sit in ice? Predict: Insulated: all heat remains. Ice ends: more than half is gone. Intervention: Put the ends in ice (fixed zero ghost cells)
`node metaphors/run.mjs warm-metal-rod` compares both runs after 200 steps.

```json
{"engine":"pde1d","config":{"cells":32,"boundary":"open","fields":[{"name":"heat","values":[0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"diffusion":0.05}]},"steps":200,"set":{"fields.0.left":0,"fields.0.right":0},"observe":{"Total heat":"fields.0.integral","Heat out the right end":"fields.0.outlet"}}
```

### River dye release

Conservation and accumulation · mechanisms: advection, dispersion, transport delay · engine: [`pde1d`](../simulator-pde.md#declarative-1d-pdes) · signals: stock, rate, spread

Engineers release a slug of dye into a river to measure flow. The current carries the dye downstream while it spreads.

- **Explains:** Advection-diffusion; Tracer tests; Deploy propagation; Latency vs spread
- **Teaching objectives:** Show transport delay and spreading; Show that what leaves the outlet equals what was lost upstream
- **Entities:** Dye (field); River cells; Outlet
- **Relationships:** The current moves dye downstream; Diffusion spreads it
- **State:** Dye per cell; Dye remaining; Dye through the outlet
- **Rules:** Flux = velocity × concentration plus diffusion
- **Constraints:** Mass balance: remaining + out = released
- **Levers:** Current velocity; Dispersion
- **Observables:** Dye remaining; Dye out the outlet
- **Discoveries:** Faster current flushes dye sooner; Released = remaining + outflow at every moment
- **Visual:** A river strip with a colored plume moving and widening; a counter at the outlet.
- **Progressive reveal:** (1) Release and watch the plume (2) Speed up the current (3) Check the mass balance
- **Assumptions:** 1D river, uniform current
- **Where it breaks:** Real rivers have eddies and banks

**Recipe.** If the current doubles, how much dye has left the reach after 0.6 seconds? Predict: At the slow current the plume has not reached the outlet yet; at double speed about 40% of the dye has already left. Intervention: Double the current
`node metaphors/run.mjs river-dye-release` compares both runs after 60 steps.

```json
{"engine":"pde1d","config":{"cells":32,"boundary":"open","fields":[{"name":"dye","values":[0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"velocity":0.5,"diffusion":0.002,"left":0}]},"steps":60,"set":{"fields.0.velocity":1},"observe":{"Dye remaining":"fields.0.integral","Dye out the outlet":"fields.0.outlet"}}
```
