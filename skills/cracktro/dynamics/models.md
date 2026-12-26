---
keywords: CracktroDynamics.models, reference equations, logistic map, predator prey, van der Pol, Lorenz, Duffing, hysteresis, review backlog, participation
---

# Choose a dynamics model

Start with the question: **does a disturbance decay, repeat, switch regimes or grow?**
Use a reviewed equation when you can defend its assumptions. For a recorded queue or
simulation, keep the observed path; do not infer the equations below from its shape.
See [CracktroDynamics](../dynamics.md), [story recipes](recipes.md) and
[sources and limits](references.md).

The [model library](../engine/phase-models.js) has no renderer, clock or solver.
`CracktroDynamics.models` maps each case-sensitive ID to a definition. `variables`
sets the order of `initial` and every state vector. Each `parameters` entry has
`value`, `unit` and an inclusive `domain`; `1` denotes dimensionless quantities.
A state domain is a constraint, **not** a plotting window. Choose bounds and a
horizon that show the behavior of interest. Defaults illustrate the equations;
they are not measurements or recommended operating ranges.

With the phase scripts loaded, send model IDs and data to the worker:

```js
const D = CracktroDynamics;
const baseline = await D.compute({ op: "run", model: "review", options: { steps: 800 } });
const busy = await D.compute({ op: "branch", model: "review",
  options: { trace: baseline, step: 200, changes: { parameters: { arrivals: 6 } } } });
// Compare at day 40, starting from the same state at day 10.
const comparison = [baseline, busy].map(run => run.samples.at(-1).x);
```

`rate(t, x, p)` returns derivatives, **not** the next state; `next(t, x, p)`
returns the complete next state, **not** a change. Both take a record of numeric
parameter values, not the metadata entries. These examples are deterministic.
All maps use `dt = 1`. Continuous `dt` is a starting suggestion; repeat at half
the interval and compare the same physical horizon. High gain, stiffness,
near-threshold transients or short records can make a slide misleading.

In the tables, a prime means a time derivative; `next` means one map iteration.
Each row gives the initial state in variable order and **all** parameter defaults.
See [domains and teaching comparisons](#domains-and-teaching-comparisons) for
units, ranges, views and numerical cautions. `equilibria(p)` gives candidate
states, not a stability proof or an enumeration of a continuum. `critical`
lists selected analytic thresholds that do not depend on another adjustable
parameter.

## Growth, decay and feedback

| ID · time | Initial state · parameters | Law and what to compare |
|---|---|---|
| `exponential` · days | `x=1` · `r=.5` | `x′=r x`. Flip the sign of `r` for decay. No saturation. |
| `logistic` · days | `population=1` · `r=1, K=10` | `x′=r x(1−x/K)`. Try both sides of carrying capacity `K`; a population above it is allowed. |
| `logisticMap` · generations | `x=.2` · `r=3.7` | `next=r x(1−x)`, `0≤x≤1`. The positive fixed point enters at `r=1` and loses stability at `3`. At `1+√6` the two-cycle doubles. Further cycles and periodic windows exist; this is **not** the logistic ODE. |
| `queue` · ticks | `backlog=3` · `arrivals=4, capacity=5` | `next=max(0, backlog+arrivals−capacity)`. Arrivals can receive service immediately. Above capacity, backlog grows; at equality every level persists. No individual waits or random servers. |
| `reinforcing` · ticks | `stock=1` · `gain=.02` | `next=(1+gain) stock`. Discrete compounding, with no ceiling. Keep the horizon short enough to avoid overflow. |
| `balancing` · days | `stock=1` · `goal=10, tau=2` | `stock′=(goal−stock)/tau`. After `tau` the gap is `1/e` of the initial gap. A coarse Euler step can invent overshoot. |
| `resource` · years | `resource=8` · `r=.8, K=10, harvest=1` | `x′=r x(1−x/K)−harvest`. Maximum renewal is `r K/4` at `K/2`. Below this quota a low start can still deplete. Stop at zero; the model does not invent borrowing or restocking. |

When `r=0` for `exponential`, `gain=0` for `reinforcing`, or arrivals equal
capacity for `queue`, the origin is just a representative of a continuum of
fixed points. The queue kink is not differentiable at the empty/full-service
boundary. Check one-sided behavior rather than trusting linearization there.

## Motion and interacting populations

| ID · time | Initial state · parameters | Law and what to compare |
|---|---|---|
| `harmonic` · seconds | `x=1, v=0` · `omega=1` | `x′=v; v′=−omega² x`. A linear spring conserves `(v²+omega² x²)/2`; a numerical spiral is not physical growth. |
| `damped` · seconds | `x=1, v=0` · `omega=1, gamma=.2` | `x′=v; v′=−omega² x−gamma v`. Drag removes energy at `gamma v²`; critical damping is `gamma=2 omega`. |
| `pendulum` · seconds | `theta=2, omega=0` · `g=9.81, length=1, gamma=.1` | `theta′=omega; omega′=−(g/length) sin(theta)−gamma omega`. Angle is unwrapped in radians. Rest points repeat; candidates cover `−π, 0, π`. Set `gamma=0` before discussing a conserved energy. |
| `lotkaVolterra` · days | `prey=2, predators=1` · `alpha=1, beta=1, delta=1, gamma=1` | `x′=x(alpha−beta y); y′=y(delta x−gamma)`. Predation creates paired oscillations. The positive rest point is a center, not an attracting cycle. |
| `competition` · days | `x=.3, y=.5` · `r1=1, r2=1, K1=1, K2=1, a=.6, b=.8` | `x′=r1 x(1−(x+a y)/K1); y′=r2 y(1−(y+b x)/K2)`. Compare with `a=b=1.5` at equal capacities for exclusion dependent on the start. Coincident nullclines give a continuum; only the axis endpoints and origin are listed. |
| `vanDerPol` · scaled | `x=2, v=0` · `mu=1` | `x′=v; v′=mu(1−x²)v−x`. For positive `mu` compare starts inside and outside the limit cycle. At zero it becomes harmonic; large `mu` gives fast jumps and slow segments. |
| `duffing` · scaled | `x=1, v=0` · `delta=.2, alpha=−1, beta=1, gamma=.3, omega=1.2` | `x′=v; v′=gamma cos(omega t)−delta v−alpha x−beta x³`. This model is **nonautonomous**. Compare samples at matching drive phase (period `2π/omega`), not a static two-dimensional field. |

## Bifurcations, potentials and sensitive trajectories

| ID · scaled time | Initial state · parameters | Law and what to compare |
|---|---|---|
| `saddleNode` | `x=1` · `mu=.25` | `x′=mu−x²`. Two equilibria merge at `mu=0`. On the escaping side this *local* normal form can diverge in finite time. |
| `pitchfork` | `x=.1` · `mu=1` | `x′=mu x−x³`. For `mu>0` two stable branches flank the unstable origin. An exact zero start never leaves. |
| `hopf` | `x=.1, y=0` · `mu=1, omega=1` | `x′=q x−omega y; y′=omega x+q y`, `q=mu−x²−y²`. For `mu>0` the stable cycle has radius `√mu`; below zero the origin attracts. |
| `cusp` | `x=−1` · `h=0` | `x′=h+x−x³`. A biased bistable cubic, not an entire two-parameter cusp diagram. Follow one settled state forward and backward through `h=±2/(3√3)`. Restarting every point loses the history. |
| `lorenz` | `x=1, y=1, z=1` · `sigma=10, rho=28, beta=8/3` | `x′=sigma(y−x); y′=x(rho−z)−y; z′=xy−beta z`. At `rho=1` the nonzero equilibria branch off; this is not a universal chaos threshold. |
| `rossler` | `x=1, y=0, z=0` · `a=.2, b=.2, c=5.7` | `x′=−y−z; y′=x+a y; z′=b+z(x−c)`. View the full state alongside a section. Crossings in a projection need not be returns. |

Only `saddleNode`, `pitchfork` and `cusp` provide a scalar `potential(t,x,p)`.
Here drift is the negative spatial derivative of that potential, so minima
attract. A fast sweep may delay a jump past a static fold. Show the sweep
direction, dwell time and step size. In sensitive regimes check short-window
convergence, then compare distributions or return structure. A bounded picture
or two separating paths alone cannot establish chaos.

## Synthetic review backlog and participation

`review` is an **invented** two-state feedback example, not inferred GitHub
behavior. State is `[backlog, participation] = [10, .6]`: pending reviews and
the active fraction of a fixed pool. Time is days. `arrivals=4` and
`capacity=10` are reviews/day, `scale=10` is reviews, and `recruit=.2`,
`fatigue=.2` are per day. In this model only:

```text
load           = backlog / (backlog + scale)
throughput     = capacity × participation × load
backlog′       = arrivals − throughput
participation′ = recruit × (1 − participation) − fatigue × load × participation
```

Service is zero at an empty queue and reaches half its current ceiling at
`backlog=scale`. Load both raises throughput and erodes participation; recovery
acts on the inactive fraction. A finite balance requires
`arrivals < capacity × recruit / (recruit + fatigue)`. At the defaults that
ceiling is **5 reviews/day**, not 10. The equilibrium is `[20, .6]`. In the
branch above, 6/day exceeds that ceiling; compare the *two state variables*
and distinguish an accumulating backlog from the slow return at baseline.

The model omits task size, batch schedules, priorities, heterogeneous reviewers,
learning and queue abandonment. Neither the feedback sign nor the threshold
is evidence of individual fatigue, causal impact, staffing needs or future
service. For actual jobs and event timing, use the [pipeline simulator](../simulator-engineering.md)
or recorded observations and label their provenance separately.

## Domains and teaching comparisons

The following are **inclusive input bounds**, not guarantees of bounded
trajectories or solver accuracy. All states are finite real numbers unless
further restricted. Scaled variables and parameters without a unit are
dimensionless. Time units match the equation tables. The suggested comparisons
use the other defaults, not a sweep of the whole input domain.

Short citations refer to [equations and phase-space geometry](references.md#equations-and-phase-space-geometry)
(`S` = Strogatz, `HSD` = Hirsch, Smale and Devaney),
[feedback and operations](references.md#feedback-and-operations) and
[observations and inference](references.md#observations-and-inference).

### Growth and feedback experiments

| Model · source | State and parameter domains with units | Recommended view, experiment and numerical check |
|---|---|---|
| `exponential` · S ch. 2 | `x` unrestricted; `r` [−10,10] per day | On a time plot compare `r=−.5, 0, .5` to show why a fixed fractional change does not imply fixed increments. Check short runs against `x(0) exp(rt)` before overflow or underflow. |
| `logistic` · S §2.3 | Population ≥0 individuals; `r` [.001,10] per day, `K` [.001,1e6] individuals | Link a phase line to growth curves at `r=.25–2` to separate recovery speed from the final level. A large step can send a high start below zero. |
| `logisticMap` · May; HSD §15.3 | `x` fraction [0,1]; `r` [0,4] | Start with a cobweb at `r=2.8` versus `3.2`, then sweep `2.8–4` to reveal period doubling. Discard transients and compare several starts; finite precision eventually repeats. |
| `queue` · Lindley, adapted | Backlog ≥0 jobs; `arrivals, capacity` [0,1e6] jobs/tick | Use a staircase at arrivals `4, 5, 6` to show loss of spare capacity. Do not interpolate between ticks. Near equality, rounding in repeated additions can create apparent drift. |
| `reinforcing` · Sterman ch. 8 | Stock ≥0 units; `gain` [0,5] fraction/tick | Compare discrete points at gains `.01–.05` on shared axes: a small reinvestment gap compounds. Limit the tick count; compare to `stock(0)(1+gain)ⁿ`. |
| `balancing` · Sterman ch. 8 | Signed stock in units; `goal` [−1e6,1e6] units, `tau` [.01,1000] days | Overlay gap curves for `tau=.5, 2, 8` to compare adjustment delays. Use steps much shorter than `tau` and allow several time constants to settle. |
| `resource` · HSD ch. 1 | Stock ≥0 tonnes; `r` [.001,10] per year, `K` [.001,1e6] tonnes, `harvest` [0,1e6] tonnes/year | Plot renewal against quota `1.5–2.1` with a phase line: a seemingly small increase can remove both equilibria. Near 2, double the observation time; shorten runs before depletion. |
| `review` · original; Sterman for loop structure | Backlog ≥0 reviews; participation [0,1]; `arrivals` [0,1e4] and `capacity` [.01,1e4] reviews/day; `recruit` [.001,10] and `fatigue` [0,10] per day; `scale` [.01,1e5] reviews | Pair backlog × participation nullclines with time plots for arrivals `4–6` to distinguish nominal capacity from sustainable throughput. Near 5 a slow drift can look stationary; check the residual and extend the horizon. |

### Motion and population experiments

| Model · source | State and parameter domains with units | Recommended view, experiment and numerical check |
|---|---|---|
| `harmonic` · S ch. 5 | Position in m, velocity in m/s; `omega` [.01,20] rad/s | Compare ellipses at `omega=.5–2`: the same displacement can hide opposite velocities. Resolve the shortest period and monitor energy drift. |
| `damped` · S ch. 5 | Position in m, velocity in m/s; `omega` [.01,20] rad/s, `gamma` [0,40] per s | Pair portraits and time traces at `gamma=.2, 2, 4` to contrast overshoot with slow return. High drag creates a fast transient that coarse steps miss. |
| `pendulum` · S §6.7 | Angle in rad, angular velocity in rad/s; `g` [.01,100] m/s², `length` [.01,100] m, `gamma` [0,20] per s | At `gamma=0`, release from `theta=0` with `omega=6` versus `6.5` rad/s. A portrait distinguishes swings from rotation. Near the separatrix, energy error can reverse that conclusion. |
| `lotkaVolterra` · HSD ch. 11 | Both populations ≥0 individuals; `alpha, gamma` [.001,10] per day, `beta, delta` [.001,10] per individual per day | Reveal predator and prey nullclines over time plots at `alpha=.5–2`: who peaks first? Repeat with a finer step to detect artificial inward or outward spirals. |
| `competition` · S §6.4; Menck et al. | Both populations ≥0 individuals; `r1, r2` [.001,10] per day, `K1, K2` [.001,1e6] individuals, `a, b` [0,10] | Use a basin grid with `a=b=.5` versus `1.5`: can starting share decide the winner? Near `a b=1` the nullcline intersection is ill-conditioned; leave unsettled starts unclassified. |
| `vanDerPol` · van der Pol; HSD §12.3 | `x, v` unrestricted; `mu` [0,20] | Overlay portraits and one-direction section crossings at `mu=0, 1, 5` to distinguish neutral orbits from amplitude selection. Refine steps through fast jumps; high `mu` can be stiff. |
| `duffing` · S §12.5 | `x, v` unrestricted; `delta, gamma` [0,10], `alpha` [−10,10], `beta` [.001,10], `omega` [.01,10] | Compare fixed-phase samples at `gamma=.1–.4` to ask whether the response repeats with the drive. Use an integer number of steps per drive period to avoid phase drift. |

### Bifurcation and sensitivity experiments

| Model · source | State and parameter domains with units | Recommended view, experiment and numerical check |
|---|---|---|
| `saddleNode` · S §3.1; Scheffer et al. | `x` unrestricted; `mu` [−10,10] | Pair a branch diagram with recovery after a small displacement at `mu=.25, .04, .01`. Near the fold, long transients can mimic a rest point; at zero a sign-change scan can miss the double root. |
| `pitchfork` · S §3.4 | `x` unrestricted; `mu` [−10,10] | Sweep `mu=−1…1` with mirrored starts and a potential plot: how can two outcomes emerge from one? Do not treat tiny roundoff breaking symmetry as a physical bias. |
| `hopf` · S §8.2; HSD §12.4 | `x, y` unrestricted; `mu` [−10,10], `omega` [.01,20] | Compare spirals and late radii for `mu=−.2, .2, 1` to show the onset of sustained oscillation. Near zero, test longer runs and smaller steps before claiming a cycle. |
| `cusp` · S §3.6 | `x` unrestricted; `h` [−5,5] | Sweep `h` from −0.6 to 0.6 and back with a tilted potential and a direction-labeled loop. Ask why reversing the change need not undo it. Repeat with longer dwell and finer bias spacing. |
| `lorenz` · Lorenz; S ch. 9 | `x, y, z` unrestricted; `sigma` [.01,100], `rho` [0,200], `beta` [.01,20] | Contrast `rho=.5, 10, 28` with a 3D orbit and nearby-start separation: how far ahead do two trajectories agree? After separation saturates, compare return statistics, not final coordinates. |
| `rossler` · Rössler; HSD §14.6 | `x, y, z` unrestricted; `a` [.001,2], `b` [.001,5], `c` [.001,50] | Compare `c=4–5.7` in 3D and a directed section at `x=0` to expose changes in successive returns. Refine sampling to avoid missing fast crossings; discard startup turns. |
