# Execution traces and time-travel visualizations

Load for slides that let readers navigate a program's execution history: recorded traces, replayed or
reversible debugging, simulator history, or run-to-run comparison. Pair with
[interaction design](interaction-design.md) for the reader action and [a11y](a11y.md) for controls.
Evidence tags follow [visual language](visual-language.md): **[E]** measured, **[H]** heuristic or precedent.

## 1. Classify the history first

| Mode | Shows | Never claim | Cracktro tool |
|---|---|---|---|
| Recorded trace | Events captured from a real run | Anything outside the capture, redaction or filter | [UAS explorer](uas-explorer.md) |
| Replay | States reconstructed from captured inputs | Effects the recording did not capture | [simulator](simulator.md) `replay`, `backwardSeek` |
| What-if run | A new computation with one changed input, rule or code version | What the original run would have done | [simulation](simulation/SKILL.md) |
| Authored trace | Presenter-stepped story of an execution | Measured behaviour | [Kinetic](kinetic.md) `codeToTrace` |

Label each run on screen with its mode, time basis (event index, logical time or wall clock) and capture
boundary. [`diagnose.md`](diagnose.md) seeks slide states, not program executions.

## 2. Rules

1. **Start at the outcome.** Open on the failure, surprising value or missing event the slide explains.
   Let the reader select it and ask why it happened or why something expected did not. [E: Whyline]
2. **Navigate by relationship, not only by time.** From a selection, offer jumps to the value's source,
   the triggering input, the caller, or the preceding event, and label the link type: `temporal`,
   `dataflow`, `call`, `happens-before`. Adjacency is not causation. [E: ShiViz; H: Pernosco]
3. **Link overview and detail.** One selection drives every view: the timeline marks its position while
   detail shows its source, values and output. [E: EXTRAVIS]
4. **Aggregate, then expand.** Start at phases, lanes or density; expand to calls, events, then values.
   Label each aggregate with its item count and keep its items one click away. [E: CrossCode]
5. **Make rewind cheap.** Provide pause, seek, previous/next *meaningful* event and search. Rewind lets
   readers skip ahead from the failure without fear of missing the moment. [E: back-stepping]
6. **Compare fairly.** Align runs on shared semantic events, not elapsed time. State matched inputs, seed,
   environment and capture boundary. Mark the first observed divergence and the eventual outcome; call
   the divergence a lead, not the cause. Keep the baseline visible. [E: TraceDiff; H: SpaceTime]
7. **Show absence explicitly.** Unrecorded, redacted and filtered data render as unavailable, never as
   zero or as proof that nothing happened.

## 3. Anti-patterns

| Avoid | Use instead |
|---|---|
| Playback as the only way to inspect | Pause plus direct seek and event stepping |
| Interpolating between discrete events | Jump between recorded states |
| Colour or motion alone marking the playhead | Position, label and a text summary of the selection |
| A what-if result labelled as observed | Mode label and "model output" caption |
| Wall-clock overlap drawn as a dependency | Recorded happens-before or dataflow edges only |
| A full dashboard on entry | One question, one primary view, others on demand |

## 4. Review checklist

- [ ] One question; the opening state shows its outcome.
- [ ] Every run labelled with mode, time basis and capture boundary.
- [ ] Every link between events typed; none implies causation from proximity.
- [ ] One shared selection across views; aggregates show counts and open to items.
- [ ] Comparisons align on semantic events with matched inputs and a visible baseline.
- [ ] Missing data is visibly unavailable.
- [ ] Keyboard seek and step, visible focus, reduced-motion path, text description of the selection.
- [ ] The presenter path reaches the conclusion without optional exploration.

To evaluate a design, give readers a comprehension task against the plain timeline or debugger and
measure correctness, time and false causal explanations. Preference and speed do not prove accuracy.

## 5. Evidence

Results apply to each study's task and population, not to Cracktro decks.

| Short name | Source | Finding | Limit |
|---|---|---|---|
| Whyline | Ko & Myers, [*Debugging Reinvented*](https://doi.org/10.1145/1368088.1368130), ICSE 2008 | [E] Why/why-not questions on output; median 4 vs 10 min on one task | Single task |
| EXTRAVIS | Cornelissen et al., [*Trace Visualization for Program Comprehension*](https://ieeexplore.ieee.org/document/5090033), ICPC 2009 | [E] Linked sequence and circular views: 21% less time, 43% more correct | One system |
| CrossCode | Hayatpur, Xia & Wigdor, [*CrossCode*](https://doi.org/10.1145/3544548.3581390), CHI 2023 | [E] Structural aggregation kept experts oriented | Qualitative |
| ShiViz | Beschastnikh et al., [*Visualizing Distributed System Executions*](https://doi.org/10.1145/3375633), TOSEM 2020 | [E] Happens-before diagrams raised comprehension accuracy | Distributed logs |
| TraceDiff | Suzuki et al., [*TraceDiff*](https://arxiv.org/abs/1708.03786), VL/HCC 2017 | [E] First-divergence highlighting preferred by most of 17 students | No significant accuracy or time gain |
| Back-stepping | Oest O'Leary et al., [*Does Back-stepping Help Programmers Debug?*](https://olimel.net/static/pdf/plateau26.pdf), PLATEAU 2026 | [E] Rewind encouraged failure-first navigation (n = 18) | Bug-finding gain not significant |
| SpaceTime | Döderlein et al., [*SpaceTime Programming*](https://arxiv.org/abs/2603.18735), 2026 preprint | [H] Branch a replay with changed code, compare states | Prototype, no user study |
| ZStep | Lieberman & Fry, [*ZStep 95*](https://web.media.mit.edu/~lieber/Lieberary/ZStep/ZStep-SoftViz/ZStep-SoftViz.html), 1997 | [H] Reversible stepping linked to source, values and graphics | Design precedent |
| Shneiderman | [*The Eyes Have It*](https://doi.org/10.1109/VL.1996.545307), 1996 | [H] Overview, zoom, filter, details, relate, history | Taxonomy |
| Pernosco | [Dataflow](https://pernos.co/about/dataflow); WinDbg [TTD timelines](https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/windbg-timeline-preview) | [H] Click a value to trace its origin; event timelines | Product docs |
