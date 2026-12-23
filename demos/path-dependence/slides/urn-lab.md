### Strong feedback: history, not quality, picks the winner {#urn-lab}

#### Notes

illustrative

#### Summary

In a synthetic urn where each adopter favours what others already chose, chance early picks decide which of four equal practices locks in, and a latecomer with three times the pick weight is shut out. Weaken the feedback and nothing locks in.

#### Keywords

path dependence, urn model, nonergodicity, inefficiency, lock-in, increasing returns, positive feedback, synthetic simulation

#### Captions

- Four equal options, one seed adopter each. Strong feedback: which one ends on top?
- Whichever gets lucky early. Each adopter leans toward what's already popular, so a small lead snowballs. Here C ends with ninety-six percent.
- Same rules, new seed?
- A wins this time, and nothing about A changed: only who showed up first. Six seeds, four different winners. That's what nonergodic means.
- Now let an option with three times the pick weight arrive halfway.
- It wins none of the later adopters, in every seed. Latecomers face a crowd, not a comparison.
- And if the feedback is weak?
- Nothing locks in, and the better option wins about a fifth of later adopters: more, but still not most. Caveat: urns build feedback in from the start; that's the model's choice, not the theory.

#### Steps

- Run strong feedback, seed 1: C becomes the path with 96% of all adopters and the run locks in.
- Run seed 7 with the same rules: A ends at 97%; six seeds give four winners (C, C, B, A, D, B), all locked in.
- Add an entrant with 3× the pick weight at adopter 120: it wins 0% of the 120 later adopters in all six seeds.
- Switch to weak feedback: nothing locks in, leader C at 27%, and the entrant wins 20% of later adopters (13–26% across six seeds); the strong trace stays ghosted on the same scale.

#### Reading

[{"type": "text", "text": "SYNTHETIC: a live generalized-urn simulation (sim/urn.js), not data from the paper. Four equal-quality practices start with one seed adopter each, so every share starts at 25%. Each new adopter picks a practice with odds proportional to quality times adopters raised to a feedback strength α: 0.6 is weak, 1 is linear, 2 is strong. Optionally a fifth practice with three times the quality arrives at adopter 120. A run counts as locked in when one practice takes at least 90% of the last 60 adopters. Under strong feedback, seed 1 locks into C at 96% of all adopters and seed 7 into A at 97%; six seeds end with winners C, C, B, A, D, B. Nonergodic: the same rules give different outcomes. The better entrant wins 0% of later adopters in every seed: potential inefficiency. Under weak feedback nothing locks in; seed 7's leader C holds 27%, and the entrant wins 13 to 26% of later adopters across seeds, more than under strong feedback but still a minority. Caveat from the paper's footnote 3: urn simulations build self-reinforcement in from the start, for the simulation's needs rather than theory."}]

#### Visualization

slide-type: data
analytical-intent: temporal, part-to-whole
narrative-pattern: reveal, contrast
techniques: line-chart, unit-chart, big-number
composition: superposed
animation: custom:live-simulation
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
  note: The runs here are our own live synthetic generalized urn (sim/urn.js), not data from either paper.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 6576a7638518
review: 7094479a-983d-4a3a-90ab-e2aff1dd103d
rubric: 3
ranked: 2026-12-22
why: A live seeded urn shows a predict→reveal across seeds, a shut-out entrant and a weak-feedback contrast, with SYNTHETIC labelled throughout. The final frame is crowded: ghost line, seed tiles, a control bar and two E percentages (10% overall vs 20% after arrival).
fix: Data-stories §8 'predict-reveal': on the last step, hide the control bar and show one E figure ('E: 20% of later adopters'). Title: 'Strong feedback: history, not quality, picks the winner.'

