### Rotate the bundles, not the people {#rotate-bundles}

#### Notes

illustrative

#### Summary

Trading along a strict envy cycle improves each cycle member and reduces the graph without increasing maximum envy.

#### Keywords

directed cycle, permutation, graph repair, termination, whole bundle

#### Captions

- A loop of complaints looks like a dead end. Does anyone have to give something up without getting something better?
- Keep the people fixed. Each already pointed to something they strictly prefer, so the loop itself tells us how to trade. Check the remaining arrows afterward.

#### Steps

- Move y to A, z to B and x to C. Maximum envy falls from six to two; only A to B remains.

#### Reading

[
  {"type":"text","text":"Synthetic example. A, B and C initially hold x, y and z. Their values for x, y and z respectively: A (2, 6, 8), B (1, 2, 5), C (7, 1, 3). The edges are A → B, A → C, B → C and C → A; maximum envy is 6. Use A → B → C → A to give y to A, z to B and x to C."},
  {"type":"text","text":"Own values improve from (2, 2, 3) to (6, 5, 7). Only A → B remains, with envy 8 − 6 = 2. In general, rotation permutes bundles and never lowers anyone's own value. Outsiders envy the same number of bundles, while each cycle participant stops envying at least the bundle they gain, so the number of edges strictly falls."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
techniques: flow-diagram
animation: staged-transition

#### Bibliography

- ref: lipton-2004
  role: methodology
  locator: section 2, page 126
  note: Lemma 2.2 and the edge-count argument; the valuation matrix is synthetic.
