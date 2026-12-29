### Prune only when the bounds separate {#cut-the-branch}

#### Notes

illustrative

#### Summary

Prune an action only when its upper bound is strictly below another action’s lower bound at the same belief; the same successor may still be reachable by another route.

#### Keywords

action-value intervals, strict dominance, belief tree, alternate reachability, weighted successor, α-vector backup, branch pruning, tie

#### Captions

- We picked a successor to sample. When do those tighter bounds actually let us cut a route?
- Not at a tie. When even B’s most optimistic value is below A’s guaranteed value, cut B. A still reaches the same successor.

#### Steps

- B’s upper bound slides from 10 to 6. It touches A’s lower bound, so keep both routes.
- B’s upper bound slides to 5, below A’s lower bound of 6. Only B’s route is pruned; A still reaches the shared successor.

#### Reading

[
  {"type":"text","text":"After selecting a successor using the probability-weighted gap, sample it. An α-vector backup propagates information from successor beliefs back to improve the lower-bound approximation. Update the upper bound as well, then compare action bounds at the same belief. Algorithm 2 on PDF p. 4 describes the α-vector backup; §III-D on PDF p. 5 gives the strict pruning test."},
  {"type":"table","caption":"Synthetic comparison with A fixed at [6, 8] and B’s lower bound fixed at 3","columns":["B upper bound","Compare with A lower bound","Result"],"rows":[["10","10 > 6","Keep B; both routes reach the successor"],["6","6 = 6","Tie: keep B; both routes reach the successor"],["5","5 < 6","Prune route B only; A still reaches the successor"]]},
  {"type":"text","text":"B remains in consideration at upper bounds of 6 or more. Below 6, B is provably worse at this belief. The diagram removes only route B, not the shared successor, which remains reachable via A. The B upper bound slider accepts 3 to 10. With the slider focused, use the arrow keys or numeric keypad 5 to prune, 6 to tie, and 0 to reset. The Reset button restores 10. The values and routes are synthetic; the lab compares bounds and does not run a POMDP solver."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, sensitivity
narrative-pattern: transformation, contrast
techniques: interval-plot, network-graph
composition: juxtaposed
animation: staged-transition
devices: reference-line, direct-labels, highlight

#### Bibliography

- ref: sarsop-2008
  role: supporting
  claim: An action branch can be pruned when its upper action-value bound is strictly below another action’s lower bound, and the same belief may be reached by a different path.
  locator: p. 5, §III-D
  note: The two branches and all numbers on the slide are synthetic.
  display: footer
- ref: sarsop-2008
  role: supporting
  claim: An α-vector backup propagates information from successors to the current belief’s lower-bound approximation.
  locator: p. 4
  note: Algorithm 2 gives the α-vector backup; the example does not execute it or the upper-bound update.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 580dff88e269
review: 1cbf5e1e-55bb-4eb4-93b3-ff9b05933600
rubric: 3
ranked: 2026-12-28
why: Moving endpoints, a tie and an uncut alternative make the implications visible. The workflow strip competes with the threshold.
fix: Link the crossing endpoint and retreating route with a single visual cue.
