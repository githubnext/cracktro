### Raise the cutoff. Lose a source. {#trace-lab}

#### Notes

illustrative

#### Summary

Depth limits how far a trace can go, while local pruning can remove a branch even when depth is sufficient.

#### Keywords

breadth-first search, relative threshold, alpha, structural edge

#### Captions

- Can we keep the trail readable without hiding a source?
- Try a stricter cutoff. Notice that the tool path survives even when the user's budget disappears.

#### Steps

- Four hops with the default relative cutoff retain both user sources.
- Raising the cutoff to 0.95 drops the budget branch.

#### Reading

[
  {"type":"text","text":"Change Depth limit and Relative cutoff using the labeled selects; Reset trace restores depth 1 and cutoff 0.85. The ruler plots T5's two fixed candidate scores, 0.90 for T5 → T3 and 0.81 for T5 → T4, against a cutoff at α × 0.90. At depth 1 T5 is reached but not expanded, so neither edge is scored and no user source is reached. From depth 2 each lane's breaker closes when its score is at least the cutoff and opens when it is below. At α 0.85 the cutoff is 0.765 and both lanes keep; at 0.90 the cutoff equals 0.81 and the tie keeps T4; at 0.95 the cutoff is 0.855 and T4 is pruned; at 1.00 only the 0.90 edge remains. The T3 path reaches T2 through the recorded tool link at depth 3 and the T1 build ID only at depth 4. At depth 4 and 0.85 both user sources are reached; at 0.95 only T1 remains."},
  {"type":"text","text":"In the paper, the scorer ranks earlier context by sentence; the strongest sentence contributes the turn score. The traversal revisits assistant turns against their own earlier prefix, follows a recorded tool-result-to-call association, and stops at user/system turns or at the depth limit. The paper builds a candidate DAG before local pruning (Figure 2, Equation 3). This toy directly traverses retained edges over a fixed set of precomputed candidates. It demonstrates the algorithm, not the paper's measured cutoff sweep: it does not tokenize, run a scorer or reproduce the benchmark."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart, custom:circuit-breaker, flow-diagram, custom:live-simulation
composition: superposed
animation: staged-transition

#### Bibliography

- ref: tokengeist-v2
  role: methodology
  claim: Trace backward by turn role and prune by a cutoff relative to each node's strongest outgoing dependency.
  locator: sections 4.1–4.2
  note: Equation 3 and Figure 2; cutoff sweep in Figure 6. Fixed synthetic scores; no attribution model is run.
  display: footer

#### Evidence

code: deck/deck/trace-model.js
docs: references/tokengeist-v2.json

#### Rank

total: 77.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 1, voice 3, memorability 2
fingerprint: 20ea7b465c12
rubric: 3
ranked: 2026-12-23
why: The opening switch isolates the lost 0.81 branch and the captions ask for a prediction; the held JPEG’s controls say depth 1 and α 0.85 while its plot shows depth 4 and α 0.95. Both settled final PNGs agree with the plot.
fix: Use a staged contrast under ‘A stricter cutoff can erase the user’s budget cap’: keep four hops fixed for the cutoff comparison and bind held selectors and plot to the same state.
