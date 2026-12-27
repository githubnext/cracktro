### The old clock could shift every frame {#diff}

#### Summary

The older bar pointer moves by its previous speed and can then stay or shift one speed level within range every frame. The proposed model advances one position per frame and allows any modeled tempo only on entry to a beat.

#### Keywords

original bar pointer, Whiteley, fixed grid, modulo, speed, positions per frame, Fig. 1a, Fig. 1b

#### Captions

- The bar pointer goes back to 2006. Start at position five with a speed of four. Does slowing down now put us at eight?
- No. We move by the old speed first, so we reach nine. Four means positions per frame here, not beats per minute.
- Where does that leave the choice of speed?
- At nine we can take three, four or five. The new clock instead holds speed between beats and opens every modeled speed at beat entry.

#### Steps

- Add the previous speed of four positions per frame to position 5. The fixed grid lands at 9.
- At the same destination position 9, reveal speeds 3, 4 and 5.
- Contrast the proposed unequal rows. Only on beat entry can the clock switch to any modeled tempo.

#### Reading

[
  {"type":"text","text":"From position 5 at speed 4, where does the old grid land? Whiteley, Cemgil and Godsill introduced the cyclic pointer in 2006. Figure 1a in Krebs, Böck and Widmer (2015) uses a fixed bar of 16 positions. Each dot pairs a position with a speed measured in positions per frame, not BPM."},
  {"type":"text","text":"Use the previous speed for the move: 5 plus 4 gives 9. Now keep speed 4 or shift one level within range. The complete next states are (9, 3), (9, 4) and (9, 5). Starting instead at 13, four steps pass 14, 15 and 16 and land on 1. The pale final column repeats the first. The same speed choices apply."},
  {"type":"text","text":"In Figure 1b, slower rows have more positions and each frame advances one position. Between beats there is just one continuation. At a predicted beat entry the next tempo may be any modeled tempo. The sketches show selected rows, not the total number of tempos or the probabilities of these moves. Are the allowed choices equally favored?"}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: contrast, reveal
techniques: network-graph, flow-diagram
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: The original cyclic bar pointer predates the proposed discretisation and uses the previous speed to advance before a bounded speed change.
  locator: p. 74, Figure 1a
  chart: krebs2015-fig-1a
  note: Original panel crop (CC BY 4.0). See §2.1, Eqs. 4–6, p. 73; Whiteley, Cemgil and Godsill (2006), ref. 20.
  display: footer
- ref: krebs2015
  role: supporting
  claim: The proposed model uses one position per frame and permits changes to any modeled tempo at predicted beat entry.
  locator: p. 74, Figure 1b
  chart: krebs2015-fig-1b
  note: Original panel crop (CC BY 4.0). Adapted sketches show selected rows. See §2.3, Eqs. 7, 9.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/diff.js
data: demos/tempo-tracking/bibliography.csl.json

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: c8ab01c361c0
review: e6b6df4b-60d8-46a8-ab8e-8f571369ef0a
rubric: 3
ranked: 2026-12-27
why: The old jump to nine is clear but the smaller new grid leaves the boundary implicit.
fix: Juxtaposed flows: enlarge the new grid and label the restarts at beat entry.
