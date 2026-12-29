### Solve Tiger offline. Then decide. {#appl}

#### Summary

The later APPL toolkit documents solving `Tiger.pomdpx` offline with `pomdpsol`, then passing `out.policy` and the model to `pomdpsim`. At the initial belief, listening rather than opening a door illustrates how a policy picks an action under uncertainty. This is not a recorded run or an RSS benchmark reproduction.

#### Keywords

APPL, Tiger, POMDPX, pomdpsol, pomdpsim, offline planning, policy file, mixed observability

#### Captions

- There’s a tiger behind one of these doors, but you can’t see which. What can the planner do before anyone touches a door?
- Plan for what you might hear. In Tiger, listening costs a little; opening the wrong door costs much more.
- So when we start the simulator, do we need to solve the problem again?
- No. It loads the saved policy to choose from its current belief. With no clue yet, listening illustrates the choice; we didn’t run APPL.

#### Steps

- Reveal the pinned Unix solve command and its default output, `out.policy`.
- Pass the policy and model to `pomdpsim`; at the initial belief, illustrate the choice to listen.

#### Reading

[
  {"type":"text","text":"The pinned Unix example runs ./pomdpsol ../examples/POMDPX/Tiger.pomdpx and writes out.policy by default. The later APPL code accepts POMDP and POMDPX input and uses a factored representation for mixed-observability models."},
  {"type":"text","text":"The evaluator, pomdpsim, reads out.policy and the Tiger model. A policy maps the current belief to an action. Tiger starts with both locations equally likely, and listening costs less than opening the door hiding the tiger."},
  {"type":"text","text":"The decision to listen illustrates policy use, not captured output. The pinned code was not built or run; the exact inputs and settings for the 2008 comparison were not established."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: accumulation
techniques: code-listing, illustration
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels
continuity: The original paper's benchmark is on the previous slide; the later program's interface is shown here.

#### Bibliography

- ref: appl-code
  role: implementation
  claim: The pinned README documents the Unix Tiger solve command, its default policy file and the evaluator that reads the policy and model.
  locator: lines 77-106
  note: README.md lines 4–12 describe the later factored implementation. At the same commit, examples/POMDPX/Tiger.pomdpx lines 12–35 and 78–98 specify the hidden location, initial belief, actions and rewards.
  display: footer

#### Rank

total: 93.9
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 3
fingerprint: 18b3d02dd3e2
rubric: 3
ranked: 2026-12-28
why: The last reveal paints a listen pulse between two unopened doors, a concrete first action and visual callback. The solver's output sits above the evaluator but the handoff is textual rather than drawn.
fix: Connect both the model and the policy visibly to the evaluator.
