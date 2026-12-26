---
keywords: dynamical systems recipes, phase portrait, feedback, tipping point, resilience, hysteresis, bifurcation, sensitivity, intervention, emergence
---

# Tell a story about state, not just time

For evolving state, feedback, accumulation, delayed effects, nonlinear
responses or competing equilibria, compare a [phase view](../dynamics.md)
with the simplest time plot. If the question is *when* a peak occurred,
keep the time plot. If it's *what happens next, from here?*, try one of
these designs. See the [worked deck](examples/index.html), [models](models.md),
[sources](references.md) and [rendering choices](rendering.md).

- **Choose the [analytical intent](../visual-language-intents.md) first.**
  Follow state (`dynamics`), test a disturbance (`stability`), trace a loop
  (`feedback`), connect local rules to patterns (`emergence`), vary a start
  (`sensitivity`), change a policy (`intervention`) or measure recovery
  (`resilience`).
- **Evidence first.** Use reviewed equations or maps for hypothetical
  interventions. Label model outputs as such, synthetic data `SYNTHETIC`,
  observations with source, window and sample count. A trace supports a
  path through visited states, not a governing field, unvisited basins or
  counterfactuals. Label estimated drift with support and uncertainty.
- **Predict → intervene → observe → explain.** Name state and units, mark
  the start, hold a baseline, vary one thing, then compare at equal model
  times. Save parameters, seed, method, step, horizon and transient cut.
  Check conclusions at finer resolution. Numerical sweeps are not formal
  continuation, exhaustive classifications or proofs.
- **Hybrid transitions.** Carry the same run and sample IDs between views.
  Use one `CracktroDynamics.playback` graph and `--sampleIndex` on aligned
  runs. Keep a labelled time cursor, direction and fixed reference. Don't
  bridge gaps or smooth discrete updates. Use [depth](../art-direction.md)
  only to resolve obscured structure; separate camera and encoding changes.
  Provide Next/Back, keyboard alternatives and reset. Reduced motion,
  Reading and export need the static comparison, conclusion and caveat.

Example [Visualization](../visual-language-record.md#8-slide-field-and-inventory)
for *Oscillation and overshoot*. Use the [chart motion check](../story-rank.md#deck-liveness)
for each plot; the technique alone doesn't imply a live simulation.

```markdown
#### Visualization

slide-type: data
analytical-intent: stability, dynamics
narrative-pattern: contrast
techniques: phase-portrait, line-chart
composition: juxtaposed
animation: playhead
devices: predict-reveal, direct-labels
```

## 1. The tipping point

**Audience question:** How can a healthy-looking stock be headed for depletion?

- **Mechanism and model:** `resource`. A fixed harvest meets a curved
  renewal rate. Two equilibria merge in a fold, then disappear.
- **Composition:** Renewal versus stock, horizontal quota and a phase line
  below it. Start at eight tonnes.
- **Presenter beats:** Predict the balance → mark two intersections →
  bring them together → remove both → inspect the stock at year eight.
- **Intervention:** Compare quotas 1.8, 2 and 2.2 tonnes/year, resetting each run.
- **Hybrid transition:** Project intersections to the state axis; carry
  the quota and current stock onto the time trace.
- **Evidence:** At growth 0.8/year and capacity ten tonnes, maximum renewal
  is two tonnes/year at five tonnes. Show the sign of net renewal on each side.
- **Avoid:** A short plateau isn't safety. Stop at depletion, not negative stock.

## 2. Two possible futures

**Audience question:** Can the same rules select different winners?

- **Mechanism and model:** `competition` with `a = b = 2`, other defaults.
  Strong mutual inhibition separates two attracting outcomes.
- **Composition:** Two labelled trajectories over a positive `basin-map`;
  hatch unresolved cells.
- **Presenter beats:** Place one start → predict a survivor → reveal its
  neighbor's fate → inspect the dividing line.
- **Intervention:** Exchange `[0.51, 0.49]` and `[0.49, 0.51]`; try equal starts.
- **Hybrid transition:** Collapse each path onto its **start**, labelled
  by outcome. Reopen two adjacent starts as aligned population histories.
- **Evidence:** Report the grid and horizon. At day 32 require the last
  eight samples within 0.01 of `[1, 0]` or `[0, 1]`; otherwise leave unresolved.
- **Avoid:** Sampled cell edges aren't exact separatrices or probabilities.

## 3. The invisible landscape

**Audience question:** What makes the center attractive, then repulsive?

- **Mechanism and model:** `pitchfork`. Its rate equals the negative
  slope of the supplied scalar potential; one well becomes two.
- **Composition:** Align a signed phase line with the potential profile.
  Mark equilibria by distinct shapes, not color alone.
- **Presenter beats:** Find the minimum → flatten it → expose the two
  new minima → ask which one a small disturbance selects.
- **Intervention:** Move `mu` from −1 to 1. At 1 compare starts ±0.01 and zero.
- **Hybrid transition:** Lift the state axis into the potential profile;
  project the extrema back onto their state coordinates.
- **Evidence:** Verify the slope–rate relation and show the zero start
  remains stationary even when unstable.
- **Avoid:** Height is not probability or measured energy. Never invent
  a downhill landscape for a trace or a rotating field.

## 4. The edge of chaos

**Audience question:** Does increasing growth always make the pattern less regular?

- **Mechanism and model:** `logisticMap`. Iterating a nonlinear recurrence
  produces period doubling and periodic windows.
- **Composition:** A `cobweb-plot` and the selected column of a sampled
  `bifurcation-diagram`, with a short iteration history.
- **Presenter beats:** Step to the curve and diagonal → count late values →
  expose successive doublings → find a periodic window after an irregular band.
- **Intervention:** Reset at 0.2 for `r` 2.8, 3.2, 3.5, 3.55, 3.57 and 3.83.
- **Hybrid transition:** Move each retained iterate to its parameter
  column; reopen one column as successive return pairs.
- **Evidence:** Try 2,000 iterations, keep 128. State the repeat tolerance;
  extend the transient and refine the scan near changes.
- **Avoid:** A dense column or short irregular run does not establish chaos.

## 5. Escape from an attractor

**Audience question:** When will a push last after the push is gone?

- **Mechanism and model:** `cusp` at zero bias. A state change can cross
  the unstable equilibrium without changing either attracting state.
- **Composition:** Two wells and a marked boundary at zero, with a time
  strip identifying the instant of the kick.
- **Presenter beats:** Settle at −1 → try a small kick → watch recovery →
  cross the boundary → compare the final states.
- **Intervention:** At step 100 set state to −0.1 or +0.1, keeping bias fixed.
- **Hybrid transition:** Jump the point between phase-line positions at
  the event, then resume the path on the actual potential profile.
- **Evidence:** Record the pre/post states and compare at step 700 with
  the unperturbed run. Show the return toward −1 versus approach to +1.
- **Avoid:** Don't draw the imposed jump as natural flow or call it spontaneous escape.

## 6. The feedback trap

**Audience question:** Why doesn't a growing backlog simply produce more reviews?

- **Mechanism and model:** Synthetic `review`. Load raises throughput but
  also depletes participation, weakening future service.
- **Composition:** Backlog × participation with separately labelled
  zero-growth curves and an aligned throughput strip.
- **Presenter beats:** Predict faster service → trace participation falling →
  compare arrivals with throughput → test a capacity change.
- **Intervention:** Use six arrivals/day and capacity ten/day. Branch at
  day 20 to capacity 14/day; keep the baseline visible.
- **Hybrid transition:** Follow one queue into its two-variable state,
  fork there, then project both outcomes onto day-60 readouts.
- **Evidence:** Check the [model's balance condition](models.md#synthetic-review-backlog-and-participation)
  and compare the branch suffix to baseline samples **from day 20**.
- **Avoid:** This is not a measured staffing effect or a recommendation about real reviewers.

## 7. The cost of delayed intervention

**Audience question:** If capacity ends up the same, why does timing matter?

- **Mechanism and model:** `queue`. Excess arrivals accumulate; spare
  service cannot be saved before a job arrives.
- **Composition:** Two equal-scale stair plots and the waiting stock
  counted once per tick. Mark both switch times.
- **Presenter beats:** Build the queue → offer a choice → change capacity →
  watch both drain → compare accumulated backlog.
- **Intervention:** Start empty with six arrivals and four service slots per
  tick. Raise capacity to eight after tick 2 versus tick 6.
- **Hybrid transition:** Stack one unit per pending job, then flatten each
  frozen stack into its tick's column on a shared timeline.
- **Evidence:** Sum post-service backlog through tick 20: 8 versus 72
  job-ticks. State the intervention convention and common horizon.
- **Avoid:** Don't call the sum money, lost jobs or an individual waiting time.

## 8. Oscillation and overshoot

**Audience question:** Is a spring at rest when it passes through zero?

- **Mechanism and model:** `damped`. Restoring force reverses velocity;
  drag dissipates energy while inertia carries the mass past the target.
- **Composition:** Position × velocity beside position versus time; mark
  the origin and successive extrema.
- **Presenter beats:** Freeze the first zero crossing → ask which way
  the mass will go → reveal nonzero velocity → follow the shrinking spiral.
- **Intervention:** Compare drag 0.2 and 1 per second from `[1 m, 0 m/s]`
  at angular frequency 1 rad/s.
- **Hybrid transition:** Pair readings at the cursor into a phase point.
  Return to the time plot with the same crossing pinned.
- **Evidence:** Compare successive peak magnitudes over 20 s. Check
  energy decay against the undamped `harmonic` control at finer step size.
- **Avoid:** A numerical spiral is not physical damping; a zero position isn't rest.

## 9. Resilience and recovery

**Audience question:** Can systems with the same target recover at different speeds?

- **Mechanism and model:** `balancing`. The recovery rate is proportional
  to the remaining gap, scaled by a time constant.
- **Composition:** Shared target at ten units and a ±0.5 tolerance band;
  mark the first sustained return, not just the final value.
- **Presenter beats:** Establish the target → apply the same shock →
  predict recovery order → reveal time spent outside the band.
- **Intervention:** Start at ten, set stock to five on day 5, and compare
  `tau` of one versus two days.
- **Hybrid transition:** Project the phase-line gap onto both time plots;
  align the band entries to one elapsed-time ruler.
- **Evidence:** At 0.02-day spacing the first in-band samples occur on
  days 7.32 and 9.62. Check persistence through day 13 and report resolution.
- **Avoid:** Recovery time depends on the shock and tolerance; it isn't universal resilience.

## 10. Path dependence

**Audience question:** Why can one setting produce two different readings?

- **Mechanism and model:** `cusp`. Multiple attracting states preserve
  memory as a bias sweeps through a pair of folds.
- **Composition:** `hysteresis-loop` with direction arrows and two distinct
  markers at zero bias.
- **Presenter beats:** Follow increasing bias → pause at the jump →
  reverse → compare the zero-bias readings.
- **Intervention:** Start at −1. Sweep `h` from −0.6 to 0.6 in 0.02
  increments and back, carrying each endpoint forward.
- **Hybrid transition:** Follow the occupied well, then replot its position
  against bias. Keep both passes visible at the same coordinate.
- **Evidence:** Try 1,000 default steps per setting. Lengthen holds and
  compare with independent restarts to distinguish memory from lag.
- **Avoid:** A finite-rate loop alone doesn't prove bistability or identify exact folds.

## 11. Emergence from local behavior

**Audience question:** Can a waiting crowd appear without a central plan?

- **Mechanism and model:** [CracktroSim.agents](../starter/deck/agents.js).
  Individual submissions compete for a shared, finite runner pool.
- **Composition:** Show one worker's rule beside waiting counts for each
  group and cumulative completions, all on the same tick.
- **Presenter beats:** Follow one submission → reveal simultaneous claims →
  predict who waits → inspect the aggregate across runs.
- **Intervention:** Compare three and eight runners over equal tick counts
  with the same seed list and submission rules.
- **Hybrid transition:** Group state marks by role, preserving membership;
  collapse each group to a count and follow the paired counts in state space.
- **Evidence:** Use [accepted snapshots](observations.md) and full population counts, record
  seeds, report spread and show gaps. Equal seeds needn't yield identical draws.
- **Avoid:** Sampled IDs aren't a random census. Aggregate traces do not
  supply a deterministic vector field or prove a real team's behavior.

## 12. The illusion of equilibrium

**Audience question:** If one population stops growing, is the system balanced?

- **Mechanism and model:** `lotkaVolterra` with default rates. On one
  nullcline a single derivative vanishes while the other can remain nonzero.
- **Composition:** Two aligned time panels beside prey × predators; reveal
  one nullcline at a time.
- **Presenter beats:** Freeze a prey peak → predict the next change →
  reveal rising predators → contrast with the joint equilibrium.
- **Intervention:** Compare `[2, 1]` and `[1, 1]` over 16 days.
- **Hybrid transition:** Pair the simultaneous readings into one phase
  point and project the next two turning points back to the time panels.
- **Evidence:** At `[2, 1]` the initial prey rate is zero but predator
  growth is positive. Verify both rates at the stationary control.
- **Avoid:** A zero slope in one projection isn't rest; a closed orbit isn't necessarily attracting.

## 13. Small causes, large consequences

**Audience question:** For how long do almost identical starts give similar predictions?

- **Mechanism and model:** `lorenz` defaults. Nearby trajectories can
  separate rapidly even under identical deterministic rules.
- **Composition:** Label two paths and a full-state distance trace with
  a predeclared separation threshold.
- **Presenter beats:** Inspect the tiny initial gap → predict the horizon →
  mark first threshold passage → compare late behavior.
- **Intervention:** Compare `[1, 1, 1]` and `[1.000001, 1, 1]` through
  scaled time 30. Change only the first coordinate.
- **Hybrid transition:** Lift overlapping projections into three state
  coordinates, then return to the distance plot at the same sample.
- **Evidence:** Repeat at half the step. Compare short-window agreement
  and threshold times; flag divergence in late endpoints.
- **Avoid:** Projected distance is not full-state distance. Finite-time
  separation is neither a chaos proof nor a weather forecast.

## 14. When optimization destabilizes a system

**Audience question:** Does maximizing next-generation growth also yield a steady population?

- **Mechanism and model:** `logisticMap`. The positive fixed point loses
  stability when the update slope passes −1 as growth increases past 3.
- **Composition:** A first-step comparison above aligned histories with
  the fixed point labelled for each setting.
- **Presenter beats:** Choose the larger first gain → commit to a stability
  prediction → expose the later alternation → revisit the objective.
- **Intervention:** From 0.2 compare `r` 2.8 and 3.2. Then optimize for a
  small late range instead of the first update.
- **Hybrid transition:** Turn each first-step bar into a point on its
  iteration history; fold consecutive values into a `return-map`.
- **Evidence:** Verify first values 0.448 and 0.512. Inspect the final
  32 of 400 iterations: one nearly fixed value versus two alternating values.
- **Avoid:** An unstable fixed point doesn't imply unbounded growth or
  chaos. The objective and candidate settings define which option wins.
