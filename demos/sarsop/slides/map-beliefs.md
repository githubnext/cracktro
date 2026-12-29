### A policy chooses actions, not outcomes {#map-beliefs}

#### Summary

A belief is a probability distribution over hidden states, and a policy maps beliefs to actions. From the same initial belief b₀, arbitrary actions and all possible observations reach R(b₀) ⊆ B. The schematic contrasts an action not chosen by an optimal policy with a rare observation that still counts. R*(b₀) ⊆ R(b₀) is the union over all optimal policies; SARSOP aims to sample near it without knowing it in advance.

#### Keywords

belief space, initial belief, action–observation history, policy, reachable beliefs, optimally reachable beliefs, SARSOP

#### Captions

- The alternate route still reached the buoy. Now suppose we don't know whether the channel is clear. What does the planner search over?
- Beliefs give probabilities to hidden states. Here b₀ means 70% clear, 30% blocked. B contains all such distributions. A policy tells us what action to take at each belief.
- What makes another belief reachable from that same starting point?
- Follow the example branches: choose an action, then update the belief for each observation with nonzero probability. R(b₀) allows any such history.
- What changes if we follow only the actions an optimal policy would choose?
- The nonoptimal action drops out, but the rare observation still counts. R*(b₀) combines the beliefs reached under every optimal policy, not just the illustrated route.

#### Steps

- From b₀, reveal R(b₀): any actions and all possible observations count. The drawn histories are examples.
- Reveal R*(b₀): the nonoptimal action is not followed, but the rare observation still branches from the optimal action. Take the union across all optimal policies.

#### Reading

[{"type":"text","text":"A belief is a probability distribution over hidden states. For illustration, b₀ assigns 70% to a clear channel and 30% to a blocked one. B contains every belief. A policy maps a belief to an action."},{"type":"text","text":"The diagram shows B ⊇ R(b₀) ⊇ R*(b₀), with the same starting belief in every set. R(b₀) includes every belief reachable from b₀ by any finite sequence of actions and observations that are possible at each step. R*(b₀) takes the union of the reachable beliefs under all optimal policies. A policy limits the actions, not the observations: every outcome with positive probability given the current belief and action can still lead to a new belief."},{"type":"text","text":"The areas are schematic and not measurements; the inclusions need not be strict. SARSOP aims to sample near R*(b₀), whose extent is not known in advance. Theorem 2 in Section III-A shows that approximating the optimal value to a given relative error can remain NP-hard even when a polynomial-size cover of one optimal policy's reachable beliefs exists."}]

#### Visualization

slide-type: diagram
techniques: euler, flow-diagram
composition: nested
animation: progressive-reveal
devices: direct-labels, highlight
continuity: Keep b₀ fixed while an action splits from the retained observation fork, echoing the fixed destination in the alternate-route hook.

#### Bibliography

- ref: sarsop-2008
  role: supporting
  claim: From a fixed initial belief, optimally reachable beliefs are contained in reachable beliefs, which are contained in the full belief space.
  locator: page 1, Figure 1
  note: Original schematic, not to scale. Section II-A defines belief and policy. Section III-A defines the union over optimal policies; its Theorem 2 shows hardness even when the beliefs reachable under one optimal policy admit a polynomial-size cover.
  display: footer

#### Rank

total: 90.9
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: d02fb2fd9a40
rubric: 3
ranked: 2026-12-28
why: The fixed b₀ and two blue outcomes keep one clear focus when the orange path fades. The active outcome labels nevertheless sit near endpoints that are beliefs.
fix: Label observation edges and mark their tips as posterior beliefs.
