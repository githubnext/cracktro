### Each doubling of ε buys one more parent {#choose-k}

#### Notes

illustrative

#### Summary

PrivBayes picks the network degree k from n, d, ε and a threshold θ alone: the largest k whose noisy marginals keep average signal per cell at least θ times the average noise.

#### Keywords

network degree, θ-usefulness, Lemma 3, privacy budget, marginal size, noise scale, NLTCS

#### Captions

- Every parent we add makes each blurred table twice as fine. So what decides how many parents we can afford?
- A threshold fixed before any data is read: each cell must hold four times the noise. Double the budget, the noise halves, and roughly one more split fits.
- So for a survey this size, what happens between the smallest and largest budget we tried?
- It climbs from one parent to six. Raise the threshold and the whole staircase slides right, one notch per doubling.

#### Steps

- ε doubles to 0.1, then 0.2: each doubling climbs one step, to k = 2, then k = 3.
- Predict: at ε = 0.4, can the marginals afford a fourth parent and 32 cells?
- Yes: k = 4. Each of the 32 cells holds about 674 rows against noise of about 120.
- ε = 1.6: k = 6. Thirty-two times the budget bought five more parents.

#### Reading

[
  {
   "type": "text",
   "text": "Lemma 3 (PDF p. 8, §4.6) shows that the noisy marginals of Algorithm 1 are n·ε / ((d − k)·2^(k+3))-useful: average information per cell divided by average noise. PrivBayes chooses the largest k that keeps this at least θ, or k = 0 if none does. The rule uses only n, d, ε and θ, so it reveals nothing about the data."
  },
  {
   "type": "table",
   "caption": "Chosen k at NLTCS’s size (n = 21,574, d = 16 binary attributes) with θ = 4",
   "columns": [
    "ε",
    "Chosen k",
    "Usefulness at k",
    "Usefulness at k + 1",
    "Cells per marginal",
    "Rows per cell vs. noise (rows)"
   ],
   "rows": [
    [
     "0.05",
     "1",
     "4.49",
     "2.41",
     "4",
     "5394 vs. 1200"
    ],
    [
     "0.1",
     "2",
     "4.82",
     "2.59",
     "8",
     "2697 vs. 560"
    ],
    [
     "0.2",
     "3",
     "5.19",
     "2.81",
     "16",
     "1348 vs. 260"
    ],
    [
     "0.4",
     "4",
     "5.62",
     "3.06",
     "32",
     "674 vs. 120"
    ],
    [
     "0.8",
     "5",
     "6.13",
     "3.37",
     "64",
     "337 vs. 55"
    ],
    [
     "1.6",
     "6",
     "6.74",
     "3.75",
     "128",
     "169 vs. 25"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The smallest budget that affords k parents is ε_min(k) = θ·(d − k)·2^(k+3)/n: 0.044, 0.083, 0.154, 0.285, 0.522, 0.949 and 1.709 for k = 1 to 7 at θ = 4. Each step costs a factor 2(d − k − 1)/(d − k) of budget, just under 2, so one doubling of ε buys about one parent; from ε = 0.05 to 1.6 (32×) k rises from 1 to 6. Because ε_min is proportional to θ, doubling θ shifts the whole staircase one doubling of ε to the right. Rows per cell are n/2^(k+1); typical noise in rows is 4(d − k)/ε. A slider sets θ (2, 4, 8 or 16). Figure 3 (PDF p. 9) found error is higher when θ is very small or very large and recommends θ between 2 and 16; the experiments use θ = 4. The table applies the paper’s formula; it is not a reported result."
  }
]

#### Visualization

slide-type: data
analytical-intent: sensitivity, dynamics
narrative-pattern: accumulation, reveal
techniques: custom:staircase-frontier, custom:subdividing-grid
composition: juxtaposed
animation: staged-transition
devices: predict-reveal, direct-labels, annotation, highlight

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: Noisy marginals are n·ε / ((d − k)·2^(k+3))-useful, and PrivBayes picks the largest k meeting a threshold θ, independent of the data.
  locator: p. 8
  note: Section 4.6, Definition 5 and Lemma 3 on PDF p. 8. Values on the slide apply the formula at NLTCS’s n and d.
  display: footer
- ref: privbayes-2014
  role: supporting
  claim: An appropriate θ lies between 2 and 16, and the experiments use θ = 4; NLTCS has 21,574 rows and 16 attributes.
  locator: p. 9
  note: Figure 3, §5.3 and Table 4 on PDF p. 9.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 74e0018ba23a
rubric: 3
ranked: 2026-12-29
why: Both agree.
fix: slide-patterns.md frontier+detail: at the last step animate the theta slider so the staircase visibly slides right one notch, as the caption promises; keep 'Each doubling of epsilon buys one more parent'. / data-stories.md staircase frontier: tie the grid pair visually to the circled step (connector) and fold the rows-vs-noise line into it; keep 'Each doubling of ε buys one more parent'.
