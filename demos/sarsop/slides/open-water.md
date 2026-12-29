### Cut a route. Keep the destination. {#open-water}

#### Summary

Pruning an action branch from the belief search tree doesn't necessarily make its beliefs unreachable. SARSOP can recover a pruned belief through another path.

#### Keywords

SARSOP, RSS 2008, belief tree, action branch, pruning, reachability, alternative paths

#### Captions

- Two routes lead to the same buoy. If you close the direct route, can you still get there?
- Yes, the detour still reaches it. In SARSOP, pruning an action branch can discard beliefs from that branch without ruling them out along another path.

#### Steps

- The direct route breaks and is marked with an X. The lower detour is traced from the launch to the same buoy and labeled “Detour still open.”

#### Reading

[
  {"type":"text","text":"An original nautical schematic shows a launch on the left and one buoy on the right. Initially an upper direct route and a lower detour both connect them. The direct route then breaks and is marked with an X. The lower route stays open and still reaches the same buoy. The chart illustrates reachability, not distance, timing, or reported measurements."},
  {"type":"text","text":"The routes stand for paths in the belief search tree and the buoy stands for a belief. SARSOP can prune a branch when that action's upper value bound is below another action's lower bound at the same belief. Some sampled beliefs removed with the branch may still be reachable under an optimal policy by a different path and can be recovered from that path."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: transformation
techniques: network-graph
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: sarsop-2008
  role: methodology
  claim: SARSOP prunes provably suboptimal action subtrees, but beliefs removed from those subtrees can be recovered through other paths.
  locator: page 5
  note: §III-D, Pruning. The route chart is an original conceptual schematic, not data from the paper.
  display: footer

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: f0296d5e16f7
review: 1cbf5e1e-55bb-4eb4-93b3-ff9b05933600
rubric: 3
ranked: 2026-12-28
why: The actual reveal traces the route to the fixed buoy; the schema and precise paper locator limit the analogy.
fix: Add a moving marker along the existing detour, not a new destination.
