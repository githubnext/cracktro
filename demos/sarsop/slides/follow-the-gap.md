### Follow the gap that matters {#follow-the-gap}

#### Notes

illustrative

#### Summary

SARSOP follows the action with the highest upper bound, then samples the observation whose probability-weighted value gap is largest.

#### Keywords

belief tree, optimistic action, action-value bound, conditional probability, successor belief, sampling priority, HSVI2, selective deep sampling

#### Captions

- Suppose the robot can scan or move. Does the more promising upper bound settle which action is really better?
- No. It tells us where to sample first. Under Scan, listen for Ping or Quiet; neither is certain.
- Ping leaves more uncertainty when it happens. How could Quiet deserve the first look?
- At the starting odds Quiet happens often enough to win. Try raising the Ping probability: the two priorities meet, then swap, without changing either raw gap.

#### Steps

- Follow Scan from the current belief because its action-value upper bound is 12, above Move's 9. Reveal Scan's Ping and Quiet successors; this is not proof Scan is optimal.
- Grow two bars on the same scale from zero to each probability-weighted gap. At the default 25% Ping, Quiet goes first with 3 against Ping's 1.5.

#### Reading

[
  {"type":"text","text":"SYNTHETIC example. Starting from the current belief b, two action branches go to Scan (action-value upper bound 12) and Move (9). The first advance follows Scan because 12 is larger, not because Scan is proven optimal. Only Scan's observations are compared: Ping goes to a successor belief with a value gap of 6, and Quiet to one with a gap of 4. A value gap is the upper value bound minus the lower value bound."},
  {"type":"text","text":"The second advance compares two aligned bars. Each bar length is the observation probability given b and Scan, multiplied by its successor's value gap. Ping probability moves from 10% to 90% in one-point increments and Quiet receives the rest. The action bounds and successor gaps stay fixed in this illustration. Reset restores 25% Ping without changing the presenter step."},
  {"type":"table","caption":"Synthetic observation priorities with different Ping probabilities","columns":["Ping chance","Quiet chance","Ping weighted gap","Quiet weighted gap","Explore first"],"rows":[["25%","75%","1.5","3","Quiet"],["40%","60%","2.4","2.4","Tie; either"],["75%","25%","4.5","1","Ping"]]},
  {"type":"text","text":"Algorithm 3 lines 10–11 on PDF p. 5 give the action and observation rules. The paper credits HSVI2 for this selection strategy and treats how far to descend separately (PDF pp. 4–5): descend farther when predicted improvement of the lower bound justifies it, and use target gaps to stop. This example illustrates one fork, not backups, pruning, or a full solver."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, sensitivity
narrative-pattern: reveal, contrast
techniques: tree-diagram, bar-chart
composition: single
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: sarsop-2008
  role: supporting
  claim: Sampling picks the action with the largest action-value upper bound, then the observation with the largest probability-weighted gap at its successor belief.
  locator: page 5, lines 10–11
  note: Algorithm 3. PDF pp. 4–5 give the HSVI2 precedent, selective deep sampling and gap termination. All slide inputs are synthetic.
  display: footer

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 15587c9055b3
review: 1cbf5e1e-55bb-4eb4-93b3-ff9b05933600
rubric: 3
ranked: 2026-12-28
why: The live crossover stays visibly synthetic. The one-fork limit and HSVI2 provenance are clear in the scene and math.
fix: Mark the 40% crossover on the probability scale.
