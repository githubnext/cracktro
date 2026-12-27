### Can the click change the clock? {#transfer}

#### Notes

illustrative

#### Summary

At 100 BPM with 10 ms frames, position 50 has one successor: 51 at 100 BPM. Position 60 opens two equally weighted exits. A beat permits a choice without predicting the winner or guaranteeing better tracking.

#### Keywords

beat entry, transfer, click, source row, legal successors, position, transition probability, counterexample

#### Captions

- Here’s that click again. We’re at 100 beats per minute, position 50. The frames are ten milliseconds now. Can we jump to 120?
- Fifty frames make a beat at 120, but that’s the other row. Our beat lasts sixty frames. We have to go to 51 at 100.
- Now we’re at sixty. With no penalty, which tempo comes next?
- Both are legal at position one, with equal transition probabilities. We’d need the observations and the other path scores to choose between them.
- So how would you fix “the beat gate always improves tracking”?
- Most scores rose under the combined redesign. Ballroom flexible continuity fell. The gate tells us when we can choose, not which path wins.

#### Steps

- Reveal position 51 at 100 BPM. The click cannot add a switch.
- Move to position 60 and predict again before revealing the exits.
- Both candidates start at 1 with equal transition probabilities. Challenge the claim of universal improvement.
- Keep the fork visible and repair the claim using the Ballroom decline and the bundled redesign.

#### Reading

[
  {"type":"text","text":"Predict first. A synthetic clock has 10 ms frames and just two tempos: 100 and 120 beats per minute. It hears a click at position 50 at 100 BPM. With zero switch penalty, what positions and tempos can follow? Try again at position 60."},
  {"type":"text","text":"For a one-beat cycle, divide 60,000 milliseconds per minute by BPM and then by milliseconds per frame. At 100 BPM that gives 60 positions; at 120 it gives 50. The source row sets the boundary. At position 50 on the 100 BPM row, only position 51 at 100 BPM is legal. A click is an observation, not permission to switch."},
  {"type":"text","text":"At 60 the next frame starts a beat. Both 100 and 120 BPM restart at position 1. With zero penalty, both exponential weights are 1, so each has probability 1/2 after normalization. The winning path still depends on other scores. This applies the ideal rule before pruning (Krebs, Böck and Widmer, 2015, p. 74, Fig. 1b, Eqs. 7–10)."},
  {"type":"text","text":"Does the gate always improve tracking? No. Most main scores rose under a combined grid and transition change, but Ballroom AMLt fell from 0.924 to 0.922 (Table 1, p. 77). The gate alone was not tested. Check the row, trace the exits, then score the paths."}
]

#### Visualization

slide-type: diagram
techniques: flow-diagram, custom:live-simulation
composition: single
animation: staged-transition
devices: direct-labels, evidence-drill

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: The synthetic beat clock applies the proposed position and tempo rules. Ballroom flexible continuity is a counterexample to universal improvement.
  locator: p. 74, §2.3, Eqs. 7–10
  note: See also Fig. 1b and Table 1, p. 77.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/transfer.js
docs: demos/tempo-tracking/refresh/scores.md
