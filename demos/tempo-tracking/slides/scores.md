### Find the one decline {#scores}

#### Summary

Of 33 main matched scores, 32 rose. Ballroom continuity fell when alternate metrical levels counted. The comparison changed the grid and transitions together, so it cannot isolate the beat gate.

#### Keywords

Table 1, Ballroom, Greek, Hainsworth, CMLt, AMLt, continuity, ANOVA, significance, counterexample

#### Captions

- Ballroom looks better when the tracker has to follow the reference beat. What if I also accept tapping twice as fast?
- That’s a different continuity test. On the same recordings, the score slips from 0.924 to 0.922. Small, but enough to rule out “always higher.”
- On the Greek recordings, strict continuity jumps. What does that little plus tell me?
- The authors flag that gain against the row above, using a one-way test of variance. Counting higher scores alone wouldn’t tell you that.
- Wait, the Hainsworth score falls too. Wasn’t there only one decline?
- That’s the extra 55-tempo run. The main comparison uses 82. And the authors changed both grid and transitions, so we can’t credit the gate alone.

#### Steps

- Change the Ballroom test to flexible continuity. The score falls by 0.2 percentage points.
- Reveal the Greek strict continuity gain of 15.7 percentage points and interpret the printed plus.
- Separate the auxiliary Hainsworth 55-tempo decrease from the main 82-tempo comparison.

#### Reading

[
  {"type":"text","text":"Which score fell? Match the same tracker, recordings and metric in Table 1 (Krebs, Böck and Widmer, 2015, p. 77). Circles are original scores, diamonds proposed scores. Higher is better. The axis spans 0.75 to 1.00. CMLt measures the fraction tracked continuously at the correct beat level. AMLt also allows alternate metrical levels, such as double time."},
  {"type":"table","caption":"Selected Table 1 comparisons. Differences are percentage points.","columns":["Dataset","Tracker and tempos","Test","Original","Proposed","Change"],"rows":[["Ballroom","RNN 20 to 82","CMLt","0.830","0.854","+2.4"],["Ballroom","RNN 20 to 82","AMLt","0.924","0.922","−0.2"],["Greek","GMM 18 to 35","CMLt","0.778","0.935 (+)","+15.7"],["Hainsworth","RNN 20 to 82","CMLt","0.803","0.805","+0.2"],["Hainsworth (auxiliary)","RNN 20 to 55","CMLt","0.803","0.791","−1.2"]]},
  {"type":"text","text":"Across the six datasets, 32 of 33 available main comparisons rose. Count five metrics each for the three beat datasets and six each for the three bar datasets. Dashes mean unavailable, not zero. Exclude the auxiliary RNN 55 rows. The printed + on Greek CMLt denotes one-way ANOVA p < .05 versus the preceding row. A rise alone does not establish significance, nor does an unmarked score establish equivalence. The authors report no confidence intervals or multiplicity adjustment."},
  {"type":"text","text":"Within each tracker the observation model, initial distribution and tempo range stayed fixed, but the grid and transition model changed together. These results do not isolate the beat gate or guarantee an improvement on another recording."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: anomaly, contrast
techniques: dumbbell
composition: single
animation: progressive-reveal
devices: direct-labels, evidence-drill

#### Bibliography

- ref: krebs2015
  role: data-source
  claim: Ballroom AMLt fell in the main comparison, Greek CMLt rose with a printed plus and the auxiliary Hainsworth 55-tempo row is separate.
  locator: p. 77, Table 1
  note: See the table caption, §3.2, p. 75 and §4.2, pp. 76–77.
  display: footer

#### Evidence

code: demos/tempo-tracking/deck/scores.js
docs: demos/tempo-tracking/refresh/scores.md
