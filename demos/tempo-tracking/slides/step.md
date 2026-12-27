### One more frame before the fork {#step}

#### Notes

illustrative

#### Summary

At 120 BPM with 20 ms frames, a click at position 24 cannot open an exit to 100 BPM. Only 25 at 120 is next. On the following frame both tempos can enter position 1 of the next predicted beat.

#### Keywords

beat entry, observation, click, hidden state, transition, successor, Fig. 1b, downbeat

#### Captions

- Try turning off the click. Does that change what can follow position 24?
- No. The sound can change how well a path fits, but the only next state is position 25 at 120 beats per minute.
- Now we’re at 25. Do we have to wait for the start of a new bar to slow down?
- No. Beat two is enough. Both clocks can start it at position one. The fork shows our options, not which one wins.

#### Steps

- Follow the only permitted edge from 24 to 25 at 120 BPM. The observed click does not add an edge.
- Enter beat 2 at position 1. Staying at 120 BPM and switching to 100 BPM are both legal.

#### Reading

[
  {"type":"text","text":"List every next state from position 24 of a 120 BPM beat. Would the answer change without the click? This synthetic example uses 20 ms frames and only two tempos. One beat lasts 25 frames at 120 BPM or 30 at 100 BPM. The diamond is an observation, not a prediction."},
  {"type":"text","text":"Start on beat 1. After 20 ms the only destination is beat 1, position 25 at 120 BPM. After another 20 ms, the destinations are beat 2, position 1 at 120 BPM or beat 2, position 1 at 100 BPM. Every predicted beat entry permits this choice, including beat 2, which is not the downbeat. Beat 4 wraps to beat 1."},
  {"type":"text","text":"Change the source position from 1 through 25 to check the rule. Below 25 the only next position is one higher at unchanged tempo. From 25 the two arrows enter the next beat together. Figure 1b and Equation 9 describe the straight run and fork. An observation can affect a path score, not create a transition. We have not picked a winning path."}
]

#### Visualization

slide-type: diagram
analytical-intent: intervention, flow
narrative-pattern: reveal
techniques: custom:live-simulation, flow-diagram
composition: single
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: krebs2015
  role: supporting
  claim: In the proposed model only entry to a beat allows a new tempo. Observation evidence is separate from this transition constraint.
  locator: section 2.3.3
  note: Fig. 1b and Eqs. 7, 9, p. 74; observation model §2.1.3, p. 73. Synthetic two-tempo adaptation.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/step.js
data: demos/tempo-tracking/bibliography.csl.json

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 7ad28640be64
rubric: 3
ranked: 2026-12-27
why: One arrow forces 24 to 25 at 120; only then do two arrows enter beat two at position 1. The detached diamond and narration separate evidence from permission.
fix: Flow diagram: “The clock must reach 25 before it can switch” — keep the single edge highlighted while drawing the fork.
