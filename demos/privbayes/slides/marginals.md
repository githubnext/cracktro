### Widen the queries to 4-way: PrivBayes climbs least and stays lowest {#marginals}

#### Summary

On NLTCS, PrivBayes has the lowest marginal error at every privacy budget, and when the queries widen from 3-way to 4-way marginals its error climbs only 1 to 6 points, while Laplace and Fourier climb 10 to 34 and Contingency climbs 6 to 9 from a much higher level.

#### Keywords

α-way marginals, average variation distance, NLTCS, Laplace baseline, Fourier, contingency table, query workload

#### Captions

- Now the evidence. The authors asked every three-way combination of sixteen survey questions. Before we go further, guess which curves will move when we ask for four at a time.
- Here they go. The faint trace marks where each method started, and the two methods that blur every query separately shoot upward.
- The blue trail barely leaves the ground. One blurred model answers any combination, so wider questions cost almost nothing. The grey method also moves little, but it started far worse.

#### Steps

- Widen to 4-way marginals: the 3-way lines stay as dotted ghosts and every point climbs, Laplace and Fourier by up to 34 points.
- Compare the climbs: PrivBayes rises at most 6 points and stays lowest at every ε; Contingency rises at most 9 but stays far higher.

#### Reading

[
  {
   "type": "text",
   "text": "Figure 4 (PDF p. 10) reports the average total variation distance between noisy and true marginals, averaged over 50 runs, for ε from 0.05 to 1.6. The slide redraws panels 4(c) and 4(d), NLTCS with all 3-way (Q₃) and 4-way (Q₄) marginals. Values are approximate readings of the plotted points, within about 2 percentage points. Rises are differences of these readings (Q₄ − Q₃ at the same ε): PrivBayes +6, +5, +4, +2, +2, +1; Laplace +10, +16, +23, +31, +34, +30; Fourier +15, +24, +30, +31, +25, +16; Contingency +9, +9, +8, +8, +7, +6 for ε = 0.05 to 1.6."
  },
  {
   "type": "table",
   "caption": "NLTCS average variation distance at ε = 0.05 and ε = 1.6, ≈ readings",
   "columns": [
    "Method",
    "Q₃ at 0.05",
    "Q₄ at 0.05",
    "Q₃ at 1.6",
    "Q₄ at 1.6"
   ],
   "rows": [
    [
     "PrivBayes",
     "≈22%",
     "≈28%",
     "≈4%",
     "≈5%"
    ],
    [
     "Laplace",
     "≈61%",
     "≈71%",
     "≈11%",
     "≈41%"
    ],
    [
     "Fourier",
     "≈53%",
     "≈68%",
     "≈6%",
     "≈22%"
    ],
    [
     "Contingency",
     "≈43%",
     "≈52%",
     "≈29%",
     "≈35%"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The paper states that PrivBayes outperforms the other three methods in all eight query sets across four datasets, and that its advantage grows as ε decreases or α increases (§5.4). The slide keeps the 3-way lines as dotted ghosts and draws an arrow from each 3-way point to its 4-way position."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison, sensitivity
narrative-pattern: contrast, reveal
techniques: line-chart, custom:ghost-trail-arrows
composition: single
animation: staged-transition
devices: direct-labels, highlight, annotation

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: On NLTCS, PrivBayes has lower average variation distance than Laplace, Fourier and Contingency for both 3-way and 4-way marginals at every tested ε, and its error rises least when α grows from 3 to 4.
  locator: p. 10
  note: Figure 4(c) and 4(d) and §5.4 on PDF p. 10; 50 runs per setting per §5.1 on PDF p. 9. Slide values are approximate readings of plotted points.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: a87cae7ace4a
rubric: 3
ranked: 2026-12-29
why: Both agree.
fix: data-stories.md before/after with ghost trails: dim Contingency and Fourier to 40% at the last step so Laplace's +34 rocket and PrivBayes' +6 dominate; keep the title. / data-stories.md ghost-trail: on step 1 grow arrows one method at a time ending on PrivBayes; keep 'Widen the queries to 4-way: PrivBayes climbs least and stays lowest'.
