### Only one of 33 main scores fell {#scores}

#### Summary

Find the one downward spike among 33 main comparisons. On Ballroom the strict continuity score rose 2.4 percentage points but flexible continuity fell 0.2 points. The 32 rises count direction, not statistical significance. The comparison changed the grid and transitions together, so it cannot isolate the beat gate.

#### Keywords

Table 1, pulse train, reversal, Ballroom, Greek, Hainsworth, CMLt, AMLt, strict continuity, flexible continuity, percentage points, ANOVA, significance, counterexample

#### Captions

- I see one spike pointing down under Ballroom. Which test took the hit: following the reference beat, or also allowing double time?
- The flexible one. It slips from 0.924 to 0.922. The strict score rises on those same recordings. So much for “always higher.”
- On the Greek recordings, strict continuity jumps. Is the plus in parentheses just another way of saying it went up?
- No. The authors tested the gain against the original Greek score of 0.778 and found it statistically significant. They didn’t flag the Ballroom dip.
- Wait, the Hainsworth score falls too. Wasn’t there only one decline?
- That’s the extra 55-tempo run. The main comparison uses 82. And the authors changed both grid and transitions, so we can’t credit the gate alone.

#### Steps

- Expand the downward spike into the Ballroom pair. Flexible continuity falls by 0.2 percentage points while strict continuity rises by 2.4.
- Interpret the printed plus on the Greek strict continuity gain of 15.7 percentage points.
- Separate the auxiliary Hainsworth 55-tempo decrease from the main 82-tempo comparison.

#### Reading

[
  {"type":"text","text":"Match the same tracker, recordings and metric in Table 1 (Krebs, Böck and Widmer, 2015, p. 77). Each spike represents one comparison in table order: Ballroom, Hainsworth, SMC, Greek, Indian and Turkish. Within each dataset read F, Cem, CMLt, AMLt, D and, where available, DB-F. Up means higher and down means lower, not magnitude. Only the fourth Ballroom spike points down. CMLt measures the fraction tracked continuously at the correct beat level. AMLt also allows alternate metrical levels, such as double time."},
  {"type":"table","caption":"Selected Table 1 comparisons. Differences are percentage points.","columns":["Dataset","Tracker and tempos","Test","Original","Proposed","Change"],"rows":[["Ballroom","RNN 20 to 82","CMLt","0.830","0.854","+2.4"],["Ballroom","RNN 20 to 82","AMLt","0.924","0.922","−0.2"],["Greek","GMM 18 to 35","CMLt","0.778","0.935 (+)","+15.7"],["Hainsworth","RNN 20 to 82","CMLt","0.803","0.805","+0.2"],["Hainsworth (auxiliary)","RNN 20 to 55","CMLt","0.803","0.791","−1.2"]]},
  {"type":"text","text":"Across the six datasets, 32 of 33 available main comparisons rose. Count five metrics each for the three beat datasets and six each for the three bar datasets. Dashes mean unavailable, not zero. Exclude the auxiliary RNN 55 rows. The printed + on Greek CMLt denotes one-way ANOVA p < .05 versus the original Greek score of 0.778. A rise alone does not establish significance, nor does an unmarked score establish equivalence. The authors report no confidence intervals or multiplicity adjustment."},
  {"type":"text","text":"Within each tracker the observation model, initial distribution and tempo range stayed fixed, but the grid and transition model changed together. These results do not isolate the beat gate or guarantee an improvement on another recording."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: anomaly, contrast
techniques: unit-chart
composition: single
animation: progressive-reveal
devices: direct-labels, evidence-drill, predict-reveal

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

#### Rank

total: 95.5
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 0f612f4ddae4
rubric: 3
ranked: 2026-12-27
why: One inverted pulse among 33 makes the Ballroom exception unmistakable. The Greek significance result appears before its own reveal, competing with the flexible decline; the extra run is properly excluded.
fix: Progressive reveal: “Ballroom flexible continuity is the lone main decline” — delay Greek significance until its turn and keep the 55-tempo result outside the pulse train.
