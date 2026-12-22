### Same rules, different history, different winner {#urn-lab}

#### Notes

illustrative

#### Summary

In a synthetic urn where each adopter favours what others already chose, chance early picks decide which of four equal practices locks in, and a three-times-better latecomer is shut out. Weaken the feedback and nothing locks in.

#### Keywords

path dependence, urn model, nonergodicity, inefficiency, lock-in, increasing returns, positive feedback, synthetic simulation

#### Captions

- Four equal options, one adopter each. Before we press play, which one wins?
- Whichever gets lucky early. Each adopter leans toward what's already popular, so a small lead snowballs. Here B ends with ninety-eight percent.
- So run it again. Same rules?
- Same rules, different early luck. A wins this time. Six histories give three different winners. That's what nonergodic means.
- Now let a much better option arrive halfway.
- It gets almost nothing. Under strong feedback, latecomers face a crowd, not a comparison. Quality loses to history.
- And if the feedback is weak?
- Then nobody locks in, and the better option picks up real share. One caveat: urns build feedback in from the start; that's the model's choice, not the theory.

#### Steps

- Replay strong feedback, history 1: B becomes the path with 98% of 240 adopters and the run locks in.
- Replay history 4 with the same rules: A ends at 100%; the six-history strip shows winners B, B, C, A, C, C.
- Add a 3× better entrant at adopter 120: it wins 0% of later adopters in history 4 and at most 1% in any history.
- Switch to weak feedback: no lock-in, leader D at 32%, and the entrant wins 13% of later adopters (11–33% across histories).

#### Reading

[{"type": "text", "text": "SYNTHETIC: these are our own generalized-urn runs, not data from the paper. Four equal-quality practices start with one adopter each. Each new adopter picks a practice with odds proportional to quality times adopters raised to a feedback strength α: 0.6 is weak, 1 is linear, 2 is strong. Optionally a fifth practice with three times the quality arrives at adopter 120. A run counts as locked in when one practice takes at least 90% of the last 60 adopters. Under strong feedback, history 1 locks into B at 98% of 240 adopters and history 4 locks into A at 100%; the six histories end with winners B, B, C, A, C, C. Nonergodic: the same rules give different outcomes. The better entrant wins 0% of later adopters in history 4 and at most 1% in any history: potential inefficiency. Under weak feedback nothing locks in; history 4's leader D holds 32%, and the entrant wins 11 to 33% of later adopters across histories. Caveat from the paper's footnote 3: urn simulations build self-reinforcement in from the start, for the simulation's needs rather than theory."}]

#### Visualization

slide-type: data
analytical-intent: temporal, part-to-whole
narrative-pattern: reveal, contrast
techniques: unit-chart, line-chart, big-number
composition: juxtaposed
animation: playhead
devices: predict-reveal, direct-labels, reference-line

#### Bibliography

- ref: sydow-2009
  role: supporting
  claim: Path dependence shows nonergodicity and potential inefficiency in later episodes of the process.
  locator: page 3
  note: PDF page 3 of the proof; Arthur's four properties as summarised by the authors.
  display: footer
- ref: sydow-2009
  role: counterpoint
  claim: In urn simulations the self-reinforcing mechanisms are set up from the beginning, owing to the needs of the simulation rather than theory.
  locator: page 5
  note: PDF page 5 of the proof, footnote 3.
  display: footer
- ref: arthur-1989
  role: methodology
  claim: Generalized urn processes model adoption under increasing returns, where early chance events can lock in an inferior technology.
  note: The runs here are our own synthetic generalized urn (refresh/urn-runs.mjs), not data from either paper.
  display: footer
