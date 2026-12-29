### Which route would you cut? {#choose-the-fork}

#### Summary

A rival's valid upper bound of 8 cannot beat a lower bound of 9 at the same belief. Cut the inferior route, but keep the destination reachable through the other route.

#### Keywords

pruning, strict inequality, dominance, alternate route, reachability, decision

#### Captions

- One last fork: both routes reach the same belief. If A guarantees nine and B tops out at eight, what would you cut?
- Cut B, not the shared belief. A still reaches it. If the bounds only touched, you could not rule out a tie.

#### Steps

- Remove B because its upper bound is strictly below A's lower bound; A still reaches the shared belief.

#### Reading

[
  {"type":"text","text":"The two arcs start at the same belief and meet at one shared successor, so discarding the lower arc need not make the successor unreachable. A has a valid lower bound of 9; B has a valid upper bound of 8."},
  {"type":"text","text":"Choose “Keep both” to see why further search along B is unnecessary or “Cut B” to see the pruned diagram. Reset to try again. The intersection is schematic and the numbers are synthetic, not solver output."}
]

#### Visualization

slide-type: diagram
analytical-intent: intervention
narrative-pattern: reveal
techniques: flow-diagram
composition: single
animation: progressive-reveal
devices: direct-labels, highlight
continuity: Reuses the opener's two routes and shared destination at a new set of bounds.

#### Bibliography

- ref: sarsop-2008
  role: methodology
  claim: Valid strictly separated action bounds can certify pruning without eliminating a belief accessible through another action history.
  locator: page 5, section III-D
  note: Pruning subsection; numeric example is synthetic.
  display: footer

#### Rank

total: 90.9
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 3a84e3ae4bcf
review: 1cbf5e1e-55bb-4eb4-93b3-ff9b05933600
rubric: 3
ranked: 2026-12-28
why: The result lands the opening callback. The interaction still telegraphs which branch to cut.
fix: Offer a blind fork vote with either branch selectable before revealing the surviving route.
