# Adventure design

**Every band is an adventure. Every deck is a journey. Every slide serves a purpose.**

Use this pass before commissioning slides and again on the integrated revision.
Keep plans with the private story inventory; do not ship them or the assessment.
These are design choices, not established effects on learning.
For a scored deck, pair each band's question with an [acoustic intention](soundtrack-composition.md):
which sound returns, what changes when the audience intervenes and where it stops.

## Plan from the question outward

1. **Deck.** Name the audience, thesis and a new case they should be able to
   tackle at the end. Order bands by what each makes possible next. Reuse a
   visual motif (the same axis, trace or pair of values) when it helps readers
   recognize what changed. Close by connecting discoveries, limits and transfer.
2. **Band.** Put the question, starting knowledge, discriminating observation,
   payoff and takeaway in `deck.json` `bands[].arc`. List `slides` in route
   order. Mark punctuation separately; don't exempt a weak band as an interlude.
   Make the band intelligible on entry and record how it advances the thesis.
   Give presenter-led explanation a complete, accessible route; for guided
   investigation demonstrate the readout before the answer; for open exploration
   keep the baseline visible and rejoin at a comparison anyone can inspect.
3. **Opportunity pass.** Before selecting a variant, a fresh reviewer inventories
   hidden processes, competing accounts, parameters, boundary cases and visual
   comparisons. Use [eleven stars](story-delight.md#eleven-star-exploration)
   at band scale: sketch a clear still, an ambitious working exhibit and an
   unconstrained version. Check the [engine map](adventure-engines.md) against
   actual host assets. State the lever, observable, scientific gain and cost.
   For consequential dynamics and missed opportunities, substitute the best
   still: what prediction, comparison or sense of agency disappears? If none,
   keep the still. Freeze the inventory, not the design. No engine quota.
   For every substantive band, run the [metaphor pass](metaphors.md#metaphor-pass)
   before designing slides: name the hidden mechanism, score at least three
   catalog metaphors, pick an existing engine and define prediction,
   intervention and observable. Prefer one miniature world reused across the
   band's slides, revealing one more mechanism each time. For a new default deck,
   the [Metaphor scout](metaphors.md#scout-metaphors-for-the-story) does this work
   after the draft arc; use its approved plan rather than scouting again.
   Run the [image direction pass](images.md#plan-the-route) alongside it:
   where would seeing the place, object or scale change what readers infer?
   Compare [image patterns](image-patterns.md) with a native-only version.
   Mark returns to the same scene and deliberate image-free beats on the
   timeline. A painted world alone is neither evidence nor a simulation.
4. **Scene.** Set dossier `band.role` and a testable success condition:
   orientation, context, definition, prerequisite, evidence, anticipation,
   mechanism, experiment, exploration, counterexample, reveal, reflection,
   synthesis or transition. A definition succeeds when the next figure is
   readable; it needs neither a surprise nor a control. Use a claim and
   labelled evidence when that is enough. Give each scene a reason to be here.
5. **Rhythm.** Sketch the [timeline](adventure-profile.md#timeline). Choose
   calm orientation, focused explanation, rising curiosity, active investigation,
   kinetic demonstration, surprising discovery, dramatic peak or consolidation
   as useful. They need not occur in that order or at all. Separate visual
   force, mental effort and action demands. Hold the result still, make room
   to think, and check fatigue at band boundaries. No prescribed size or curve.

Try mystery → discovery, mechanism → consequence, prediction → experiment,
contrasting hypotheses, escalating challenges with recovery, explore → synthesize,
historical reconstruction, counterexample → revision, accumulating evidence
or quiet analysis. Let the evidence choose. Keep the existing **whole-deck**
[liveness gate](story-rank.md#deck-liveness) and its [band gate](metaphors.md#band-liveness) separate: redistribute meaningful
demonstrations around stills; never disguise decoration as evidence. Report an
unmet gate rather than weakening the science.

## Review the route, not a highlight reel

Fresh reviewers visit rendered scenes, then entire substantive bands in order,
then the whole deck. Keep full and reduced motion, keyboard, silent and reading
paths equivalent. Check sources, numbers, model assumptions, resets and access
first; a false claim, unsupported inference or inaccessible route blocks release.
Record [profiles](adventure-profile.md) separately by scope and channel.

- **Scene:** Can the audience do its stated job? Simplify a distracting control,
  add a missing visual comparison or replace an inert explanation with a test.
- **Band:** Without prompts, reconstruct question → evidence → resolution →
  limitation. Remove a scene mentally: what breaks? Identify missing prerequisites,
  unnecessary detours, abrupt jumps, long stretches without progress, monotonous
  actions and payoffs visible too early. Reorder, insert a bridge, move a reveal
  or pause. Revisit the complete band, not just its repaired scenes.
- **Journey:** Have readers link milestones to the thesis, explain what a later
  band borrows from an earlier one and apply the synthesis elsewhere. Compare
  the weakest bands, repeated mechanics and unrealized alternatives. Reorder
  bands if necessary. Recheck frozen boundaries, tours and all affected paths.

Use [blind visits](playtest/SKILL.md) for observations, [optimization](optimize/SKILL.md)
for decisions. Load the [evidence index](https://github.com/githubnext/cracktro/tree/main/docs/adventure)
only for rationale, contrary results, instrument choice or a source audit.

## Worked transformations

- **Gradual build.** Can adding capacity leave throughput unchanged? A static
  queue diagram defines arrival and service. Ask for a prediction, double the
  first stage in the [pipeline example](adventure-engines.md), compare equal
  time windows, then hold both backlogs side by side. The queue moved; the
  constraint did not. Discuss the assumption of sustained demand.
- **Quiet investigation.** Two studies disagree. Align populations and endpoints
  on a still table, inspect intervals, then reveal that only one measured delayed
  performance. End with the narrower claim and the comparison still needed.
  No interaction or dramatic climax is missing.
- **Simplify.** A spinning three-dimensional odds plot hides the denominator.
  Replace it with aligned counts and rates, label the reference population,
  and ask which group has more events versus higher risk. Keep the simpler
  version if independent explanations improve without losing accuracy.
- **Restructure.** A network tour, animation and leaderboard looked polished
  but answered unrelated questions. Follow one delayed request from graph
  edge to execution trace, test a queue bottleneck and end on measured latency.
  Drop the leaderboard; the model proposes a cause, the trace constrains it.
- **From talk to journey.** Instead of two paper summaries, ask what changed
  in a score. Compare attention weights, reverse the values, then reuse the
  two-column motif to distinguish a change of scale from a change of pairing.
  Finish by checking targets before blaming a model. See the [four matched
  routes](paper/corpus.md#journey-comparison).
