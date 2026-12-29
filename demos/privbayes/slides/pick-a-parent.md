### With I, the strong parent wins about half the draws; with F, nearly all {#pick-a-parent}

#### Notes

illustrative

#### Summary

Choosing network edges privately with mutual information lets the strongly correlated parent win only about half the draws (59% at ε = 0.1, 46% at ε = 0.05), because one row can move it by about (log₂ n + 1.44)/n, 15.8 times F’s 1/n at NLTCS size; with the paper’s surrogate F the exponential mechanism almost always picks the strongly correlated parent, even at half the budget.

#### Keywords

exponential mechanism, mutual information, sensitivity, score function F, maximum joint distribution, network learning, Chow-Liu, lottery wheel, draw strip, privacy budget

#### Captions

- To learn the network privately, PrivBayes picks each edge by lottery, weighting candidates by their score. Does the score you choose matter?
- Enormously. With mutual information the ball keeps landing on weak pairs; the strong pair wins little more than half the time. With the paper’s score, the strong pair owns nearly the whole wheel.
- Why such a gap when both scores rank the pairs the same way?
- One person can shift mutual information about sixteen times as much, and the lottery must hide that shift, so its noise is sixteen times wider.
- So what happens if we spend less privacy budget?
- Halve it and the mutual-information lottery gives the strong pair under half the draws, while the paper’s score still lands on the strong pair almost every time. Mutual information would need eight times the budget to keep up.

#### Steps

- F's wheel appears at ε = 0.1: Pair A fills more than 99.9% of it and takes all 24 draws, against 59.1% and 14 draws on the I wheel.
- The cause: one row moves I 15.8 times more than F, so I's lottery gets 15.8 times wider noise.
- Halve ε to 0.05: I's strong pair falls to 46.0% (11 of 24 draws), while F still picks A 97.3% of the time (23 of 24); I needs ε = 0.4 to match.

#### Reading

[
  {
   "type": "text",
   "text": "Each step of network learning samples one attribute-parent pair with probability proportional to exp(score / 2Δ), where Δ = 2(d − 1)·S/ε and S is the score’s sensitivity (PDF p. 6, §4.2). For mutual information on a binary attribute, Lemma 1 gives S(I) = (1/n)·log n + ((n − 1)/n)·log(n/(n − 1)). The paper’s score F, minus half the L1 distance to the nearest maximum joint distribution, has S(F) = 1/n (Theorem 2, PDF p. 7). The ratio S(I)/S(F) = log₂ n + (n − 1)·log₂(n/(n − 1)) ≈ log₂ n + 1/ln 2, which is 15.8 at n = 21,574 (7.34 × 10⁻⁴ against 4.64 × 10⁻⁵), so Δ_I is 15.8 times Δ_F."
  },
  {
   "type": "table",
   "caption": "Probability of picking each synthetic pair, n = 21,574 and d = 16 (NLTCS’s size)",
   "columns": [
    "ε",
    "Score",
    "Pair A (I = 0.531, F = −0.10)",
    "Pair B (I = 0.119, F = −0.30)",
    "Pair C (I = 0, F = −0.50)"
   ],
   "rows": [
    [
     "0.05",
     "I",
     "46.0%",
     "28.8%",
     "25.2%"
    ],
    [
     "0.05",
     "F",
     "97.3%",
     "2.7%",
     "0.1%"
    ],
    [
     "0.1",
     "I",
     "59.1%",
     "23.2%",
     "17.7%"
    ],
    [
     "0.1",
     "F",
     ">99.9%",
     "<0.1%",
     "<0.1%"
    ],
    [
     "0.4",
     "I",
     "96.9%",
     "2.3%",
     "0.8%"
    ],
    [
     "0.4",
     "F",
     ">99.9%",
     "<0.1%",
     "<0.1%"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The wheels' wedges are these probabilities. Each ball landing stacks a dot on that pair's 24-draw strip; the draws are stratified (one per 1/24 slice of the wheel, in a seeded order) and shared by both wheels, so the final tallies track the odds: at ε = 0.1, I gives Pair A 14 of 24 and F all 24; at ε = 0.05, I gives 11 of 24 and F 23. Rows for ε = 0.4 show that I needs eight times the budget to match F at ε = 0.05. The three 2×2 joint distributions are synthetic; a real run compares every attribute with every allowed parent set. Figure 2 (PDF p. 9) reports that networks learned with F have higher total mutual information than those learned with I in almost all tested settings on Adult and NLTCS."
  }
]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison, sensitivity
narrative-pattern: contrast, reveal
techniques: custom:lottery-wheel, custom:dot-strip, bar-chart
composition: juxtaposed
animation: outcome-loop, staged-transition
devices: direct-labels, highlight, predict-reveal

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: The exponential mechanism samples attribute-parent pairs with probability proportional to exp(score / 2Δ) with Δ = 2(d − 1)S/ε; mutual information has sensitivity (1/n)log n + ((n − 1)/n)log(n/(n − 1)) for binary attributes.
  locator: p. 6
  note: Section 4.2 and Lemma 1 on PDF p. 6.
  display: footer
- ref: privbayes-2014
  role: supporting
  claim: The surrogate score F, minus half the L1 distance to the nearest maximum joint distribution, has sensitivity 1/n, and networks built with F have higher total mutual information than with I in almost all cases.
  locator: p. 7
  note: Equation 7 and Theorem 2 on PDF p. 7; Figure 2 and §5.2 on PDF p. 9. The candidate pairs on the slide are synthetic.
  display: footer

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 73e81ea4a03a
rubric: 3
ranked: 2026-12-29
why: Both: true title and dot strips, but pies repeat the strips and the frame is crowded.
fix: data-stories.md predict-reveal: drop the pies or the percentage column, keep wheel+ball as the single odds encoding, and shorten the callout to '16x wider noise: I needs 8x the epsilon'; title 'Mutual information's lottery is 16x noisier, so the strong parent wins only half the draws'. / visual-language.md position-first: drop the pies to small spinners and let one aligned dot strip per score carry exact odds; keep the title.
