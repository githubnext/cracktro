### Give to the player nobody envies {#pick-unenvied}

#### Notes

illustrative

#### Summary

Give the next good where no envy arrow lands: starting without incoming envy keeps any new envy within the one-good cap.

#### Keywords

source, in-degree, acyclic, marginal value, monotonicity

#### Captions

- The arrow points from B to A. Which chute is open?
- B envies A, but nobody envies B. Giving to B drops maximum envy from 1 to 0; giving to A raises it to 2, above the cap of 1.

#### Steps

- Route the new good through B's open chute. Both loads reach two, and maximum envy drops to zero. The blocked A route would raise it to two.

#### Reading

[
  {"type":"text","text":"Synthetic example: every good is worth one to both players. A holds two, B one, so only B → A exists. A new good given to A produces loads 3 and 1, a maximum envy of 2. Giving it to B, the player with zero incoming edges, makes loads 2 and 2, with no envy."},
  {"type":"text","text":"In the proof, before placing g, any other player q values the recipient p's bundle no more than q's own. Adding g can raise that value by at most the largest one-good marginal α. The recipient's own envy cannot increase under monotonicity, and comparisons between two other players do not change."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
techniques: flow-diagram
animation: staged-transition

#### Bibliography

- ref: lipton-2004
  role: methodology
  locator: section 2, page 127
  note: Proof of Theorem 2.1; g denotes the newly assigned good. The unit-valued chute example is synthetic.
