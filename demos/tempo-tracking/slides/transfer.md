### The beat opens the fork, not the click {#transfer}

#### Notes

illustrative

#### Summary

The click helps score paths, but only a beat boundary opens a choice of tempo. On a synthetic 100 BPM clock with 10 ms frames, position 50 leads only to 51. Position 60 opens two equally weighted exits. The reported Ballroom decline rules out a universal gain from the combined redesign.

#### Keywords

beat boundary, transfer, click observation, source row, legal successors, position, transition probability, Ballroom counterexample

#### Captions

- Here’s that click again. We’re at 100 beats per minute, position 50. The frames are ten milliseconds now. Can we jump to 120?
- Fifty frames make a beat at 120, but that’s the other row. Our beat lasts sixty frames. We have to go to 51 at 100.
- Same click, but now we’re at sixty. With no penalty, which tempo comes next?
- We’ve reached the beat boundary. Both tempos can start at one with equal transition probabilities. The click helps score the paths, but it can’t add one.
- So how would you fix “the beat gate always improves tracking”?
- The paper reports a drop in Ballroom flexible continuity. The grid changed too. We know when the clock can switch, not whether tracking will improve.

#### Steps

- Reveal position 51 at 100 BPM. The click cannot add a switch.
- Move to position 60 and predict again before revealing the exits.
- The beat boundary opens the fork. Both candidates start at 1 with equal transition probabilities. Challenge the claim of universal improvement.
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
  claim: The synthetic beat clock applies the proposed position and tempo rules.
  locator: p. 74, Figure 1b
  chart: krebs2015-fig-1b
  note: Original panel crop (CC BY 4.0). See §2.3, Eqs. 7–10.
  display: footer
- ref: krebs2015
  role: data-source
  claim: Ballroom flexible continuity is a counterexample to universal improvement.
  locator: p. 77, Table 1
  chart: krebs2015-table-1
  step: 4
  note: Original table crop (CC BY 4.0). Compare Ballroom AMLt for 20 and 82 tempo states.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/transfer.js
docs: demos/tempo-tracking/refresh/scores.md

#### Rank

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 335526b821fe
review: e6b6df4b-60d8-46a8-ab8e-8f571369ef0a
rubric: 3
ranked: 2026-12-27
why: The changed duration tests transfer. The off-path click and two equal exits separate legality from preference, with a distinct reported counterexample.
fix: Predict-reveal: retain the clock, boundary and separate reported exception.
