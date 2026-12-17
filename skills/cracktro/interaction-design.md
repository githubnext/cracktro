# Choose the reader's action

Use this guide when a reader can answer a question by acting on a slide. Name the question, the thing
they can change or inspect, and the difference they should notice. If a labelled still answers just as
well, use it. Keep the conclusion on the presenter path; optional exploration tests it, never unlocks it.

## Match the action to the question

Choose one primary action. The source keys identify the observation behind each pattern; the design
decisions are adaptations for Cracktro, not specifications of the original projects.

| Intent and fit | Reader action and visible feedback | Pair with; avoid |
|---|---|---|
| **Place or rearrange** when position, order or membership has meaning [D]. | Move the item itself. Mark valid destinations before the drop; show the resulting order or explain why the item stayed put. | Pair drag with select-then-place and undo. Do not make readers drag between arbitrary screen coordinates to answer a yes/no question. |
| **Tune a cause** when a quantity, choice or condition changes a model [P]. | Put the lever beside what it changes. Slide through a range to find a threshold; offer exact entry for a reproducible value, a toggle for an independent condition, or a selector for mutually exclusive rules. Show the value, units and first affected state, not just a final score. | Pair an informative default with reset. Reveal secondary parameters only when they answer a new question; omit settings whose effects cannot be distinguished. |
| **Select once, read across views** when detail and context answer different parts of a question [O]. | Select a mark, interval or row. Keep its place in the overview while a second representation and a nearby sentence describe that same selection. Label the subset and denominator; distinguish an empty result from no filter. | Pair focus with a clear-selection action. Use semantic zoom to reveal a finer unit, not just larger marks. Do not imply that filtering observations changed the system. |
| **Follow one transition** when the order of events explains a result [P, T]. | Step to the next decision or scrub a recorded sequence. Keep the same entity recognizable before and after; label the event that changed it. Offer playback for the overall rhythm and pause for inspection. | Pair a shared time cursor with a state readout. Do not interpolate discrete decisions, invent intermediate evidence, or make the reader catch a fleeting frame. |
| **Compare two runs** when the question is “what if only this changed?” [P, T]. | Keep the baseline visible. Vary one rule, replay the same starting case, then mark the first divergence as well as the eventual difference. For emergence, connect one local decision to the collective trend over many rounds. | Pair matched inputs and scales with a return to baseline. Hold randomness fixed for the comparison, then try other seeds before generalizing. Never present a model result as measured impact. |
| **Hand a guided case to the reader** when a rule learned in one case may fail in another [T]. | Invite a prediction without requiring an answer. Reveal the result, then open the same state for free exploration. Invite the reader to find a counterexample and explain which assumption mattered. | Pair one suggested perturbation with a route back to the guided case. Avoid a blank sandbox, a compulsory quiz or a reset that discards the context of the reveal. |

For recorded execution histories, reversible debugging, and comparisons between
trace replays, also follow [execution trace and time-travel
guidance](trace-exploration.md); it distinguishes recorded evidence from
recomputed what-if runs.

## Check the design in Cracktro

- Use existing slide steps for known states, graph tours or evidence panels for inspection, and a
  [simulation](simulation/SKILL.md) only for a computed process. Use rotation or an exploded view only
  when it reveals a hidden relationship: retain the whole as a reference and label the exposed part.
- Give the first action a visible verb and an informative starting state. Make the same decision possible
  by keyboard and by a single tap without dragging, hovering or pinching. Keep focus on the active control;
  give its consequence in words or a small table. Under reduced motion, preserve every meaningful before
  and after state without the travel between them. Apply the [accessibility checks](a11y.md).
- Compare neighbouring concepts by **what the reader learns to do**, not by widget or skin. Reuse a gesture
  when it supports a fair comparison; otherwise change it only if the question changes. Keep encoding and
  evidence decisions in [visual language](visual-language.md) and [story craft](story-craft.md).

| Try the decision on… | A distinct action and a check on its meaning |
|---|---|
| Agent lifecycle | Scrub a recorded handoff; the active role and evidence excerpt must refer to the same event. No editable history. |
| Workflow concurrency | Change the slot limit against the same arrival trace; mark the first job that waits in one run but starts in the other. |
| Security boundaries | Place a fictional request on either side of a labelled boundary; show the deciding policy and allow/deny result. Inspect the rule, never execute the request. |
| Resource consumption | Select an interval in a recorded usage chart; show its contribution to the total with units. Selection changes the accounting view, not the bill. |
| Parameterized simulation | Predict whether a population recovers after a disturbance. Step one round to inspect a local change, then release playback and try to overturn the prediction. |

## Research scope and license gate

Cracktro and its distributed skill are MIT-licensed. Following the repository's contribution boundary,
contribute original guidance to the skill, not a deck or a port. The grants below are compatible with
this **ideas-only** use; they do not relicense upstream material as MIT. No code, assets, prose, or visual
identity is imported. References are for authors, not slide content.

| Key | First-party observation | License decision |
|---|---|---|
| P | [TensorFlow Playground](https://playground.tensorflow.org/): training controls expose intermediate features alongside model output. | [Apache-2.0](https://github.com/tensorflow/playground/blob/master/LICENSE); no redistribution of licensed material. |
| T | [The Evolution of Trust, reader transcript](https://ncase.me/trust/words.html): individual choices precede predictions about repeated rounds and a sandbox with editable rules. | [CC0-1.0](https://github.com/ncase/trust/blob/gh-pages/LICENSE); use the decision sequence, not the narrative or characters. |
| O | [Observable Framework, table selection](https://github.com/observablehq/framework/blob/main/docs/inputs/table.md): a row selection can drive a chart of the subset. | [ISC](https://github.com/observablehq/framework/blob/main/LICENSE); no software or examples copied. |
| D | [D3 Drag](https://github.com/d3/d3-drag): adds a distinct spatial verb, grabbing and placing the subject instead of adjusting a separate setting. | [ISC](https://github.com/d3/d3-drag/blob/main/LICENSE); gesture concept only. |
| Excluded | [Mechanical Watch](https://ciechanow.ski/mechanical-watch/), Bartosz Ciechanowski: publisher copyright notice; no permissive grant verified for this work. | Stopped at the rights check. No implementation review or patterns attributed to it. |
