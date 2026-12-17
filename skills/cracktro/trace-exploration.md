# Execution traces and time-travel visualizations

Use this guide when a reader needs to inspect a program's execution history:
recorded event streams, reversible debugging, simulator history, or comparisons
between runs. Start with a question about an outcome, not a timeline looking for
a story. The aim is to help a reader move between the observed result, its
recorded context, and the evidence that may explain it.

## Name the kind of history

Say what the reader is exploring. These modes look similar but make different
claims:

| Mode | What navigation shows | What it does not establish |
|---|---|---|
| **Recorded trace** | Events and state captured from an actual run | Anything omitted, redacted, or outside the capture boundary |
| **Record and replay** | Reconstructed states from a captured run; replay fidelity depends on the system's recorded inputs and nondeterminism | That every external effect or environment state was captured |
| **What-if run** | A newly computed execution with a changed rule, input, or code version | What the original execution would certainly have done under that change |

Label the baseline and any replay or variant distinctly. Mark the time basis
(event index, logical simulation time, or wall clock), units and ordering
guarantees. Wall-clock proximity alone is not causality: in concurrent or
distributed traces, distinguish observed sequence, partial order, and explicit
data or causal links. If data is unavailable, show it as unavailable rather
than zero or as evidence that nothing happened.

## Design the path from symptom to evidence

1. **Open on a meaningful question or outcome.** Name the failed assertion,
   surprising state, missing event, or recovery. Let the reader select it and
   ask what happened, why it happened, or why an expected event did not occur.
2. **Offer routes, not just a previous button.** From the selected point, let
   readers move to relevant state changes, inputs, calls, dependencies, or
   earlier events. Label why a link exists: temporal neighbor, dataflow,
   call/return, happens-before, or other recorded relationship. Do not turn
   proximity into a causal claim.
3. **Keep overview and detail connected.** Pair a stable timeline or trace
   overview with a detail view of the selected event, source, values, or output.
   Keep the selection and its position visible in both; selecting an event
   should update the linked views to the same point in the run.
4. **Support more than one scale.** Start with phases, lanes, density, or
   aggregates; zoom to calls and events, then to values or subexpressions when
   useful. Label aggregates with their event count and preserve access to the
   underlying records. Keep orientation while zooming.
5. **Make comparisons fair.** For two runs, align on shared semantic events
   when possible, not just elapsed time. State which inputs, seed, environment,
   and capture boundaries match. Show the first *observed* divergence and the
   later outcome; a divergence narrows the search but does not by itself prove
   the cause. Keep the baseline available and provide a clear way back.

Playback is useful for rhythm and hand-offs, but do not make readers catch a
fleeting frame. Provide pause, direct seeking, previous/next meaningful event,
and search or filters appropriate to the trace. Keep the presenter path's
conclusion understandable without optional exploration.

## Preserve evidence and orientation

- Keep stable identifiers, timestamps or logical positions, source locations,
  and relevant state attached to events. Link each view to the same selected
  event or interval.
- Show capture coverage, filtering, redaction and provenance where they affect
  interpretation. Distinguish a known absence from an unrecorded or unavailable
  value.
- Make changes to the playhead visible without relying on motion or colour
  alone. Provide keyboard-operable controls, visible focus, readable selected
  states and a reduced-motion path. Include a text summary of what the
  selection shows.
- Use playback as an overview, not as the only way to inspect. Never interpolate
  discrete events or imply an unobserved intermediate state.
- For a simulation, keep the same starting state and random seed when testing a
  single change; show the changed rule and the first affected state. Label the
  result as model output, not measured impact.

## Evaluate the exploration

Test a concrete comprehension task against the existing timeline or debugger:
can readers locate the relevant event, identify the supporting evidence, and
explain what is known versus inferred? Measure correctness as well as time, and
record false causal explanations. For long or live traces, also measure capture
loss, recording overhead and whether aggregation hides the detail needed for
the task. A preferred or faster interface is not necessarily a more accurate
one.

## Apply this in Cracktro

- Use the [UAS explorer](uas-explorer.md) for sanitized, recorded agent-session
  traces. Its shared playhead, semantic zoom, linked selection and provenance
  labels are useful precedents; missing recording capabilities must stay
  visibly unavailable.
- Use the [simulation guide](simulation/SKILL.md) and
  [simulator contract](simulator.md) for computed histories, deterministic
  seeking, checkpoints and replay. Do not describe a new simulation branch as
  recorded history.
- Use [Kinetic](kinetic.md) for an authored, presenter-stepped trace
  visualization; use [diagnose](diagnose.md) to inspect deterministic slide
  states rather than to claim program-level execution evidence.
- For an interactive reader action, also follow
  [interaction design](interaction-design.md) and the [accessibility
  checklist](a11y.md).

## Research and evidence

These papers motivate the design choices above; results are specific to their
tasks and populations, not performance promises for a Cracktro deck.

| Source | Finding relevant to the guide | Evidence limit |
|---|---|---|
| Andrew J. Ko and Brad A. Myers, [*Debugging Reinvented: Asking and Answering Why and Why Not Questions about Program Behavior*](https://doi.org/10.1145/1368088.1368130) (ICSE 2008) | **[E]** Whyline users selected visible output and followed explanations through execution evidence. In one task, median debugging time was 4 minutes versus 10 for the control group. | One task and environment; not a general time-saving estimate. |
| Bas Cornelissen, Andy Zaidman, Arie van Deursen, and Bart Van Rompaey, [*Trace Visualization for Program Comprehension: A Controlled Experiment*](https://ieeexplore.ieee.org/document/5090033) (ICPC 2009) | **[E]** The EXTRAVIS sequence and circular views complemented an IDE; the study reported about 21% less time and 43% higher correctness on its comprehension tasks. | One subject system and set of tasks. |
| Devamardeep Hayatpur, Haijun Xia, and Daniel Wigdor, [*CrossCode: Multi-level Visualization of Program Execution*](https://doi.org/10.1145/3544548.3581390) (CHI 2023) | **[E]** Its exploratory expert study found that structural aggregation across control and data flow supported sense of place, explanation and state tracking. | Qualitative study; does not establish task-time gains. |
| Ivan Beschastnikh and colleagues, [*Visualizing Distributed System Executions*](https://doi.org/10.1145/3375633) (2020) | **[E]** ShiViz pairs logs with time-space diagrams of the happens-before relation; two studies and a case study found improved accuracy on distributed-system comprehension questions. | Distributed-system logs and questions; not a general single-process debugger result. |
| Ryo Suzuki and colleagues, [*TraceDiff: Debugging Unexpected Code Behavior Using Trace Divergences*](https://arxiv.org/abs/1708.03786) (VL/HCC 2017) | **[E]** Comparing incorrect and synthesized-fixed program traces exposed divergent values. Most participants preferred its features. | The 17-student study found no statistically significant overall difference in time, bug identification or fixes. |
| Léonard Oest O'Leary and colleagues, [*Does Back-stepping Help Programmers Debug?*](https://olimel.net/static/pdf/plateau26.pdf) (PLATEAU 2026) | **[E]** An 18-participant study reports that back-stepping reduced the fear of missing a moment and encouraged failure-first navigation. | Small study; the measured difference in bugs found over forward stepping alone was not conventionally significant. |
| Jean-Baptiste Döderlein and colleagues, [*SpaceTime Programming: Live and Omniscient Exploration of Code and Execution*](https://arxiv.org/abs/2603.18735) (2026 preprint) | **[H]** Demonstrates branching replay with recorded external events and comparison of execution states across code versions. | Preprint and proof of concept; not evidence of improved debugging outcomes. |
| Henry Lieberman and Christopher Fry, [*ZStep 95: A Reversible, Animated Source Code Stepper*](https://web.media.mit.edu/~lieber/Lieberary/ZStep/ZStep-SoftViz/ZStep-SoftViz.html) (1997) | **[H]** Connects reversible execution, source expressions, values and graphical output under shared control. | Design precedent, not a controlled evaluation. |
| Ben Shneiderman, [*The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations*](https://doi.org/10.1109/VL.1996.545307) (1996) | **[H]** Overview, zoom, filter, details-on-demand, relate and history are useful tasks to check when designing an exploration interface. | Descriptive taxonomy, not an effectiveness study. |

[Pernosco's dataflow guide](https://pernos.co/about/dataflow) and Microsoft's
[Time Travel Debugging timeline documentation](https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/windbg-timeline-preview)
are practical product references for backward value navigation and event
timelines, respectively; neither is cited here as a controlled study.
