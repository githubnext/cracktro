### Split four ways, rivals lose; given it all, one specialist wins {#svm-tradeoff}

#### Summary

At moderate ε on Adult, one PrivBayes table feeding four SVM classifiers beats rivals that split the budget into four quarter feeds, but a method that pours the whole budget into one task wins that task and leaves the other three with nothing.

#### Keywords

SVM classification, misclassification rate, PrivateERM, PrivGene, budget splitting, Adult, generic release, majority baseline, budget flow, quarter budget, specialist classifier

#### Captions

- Suppose four models need training and we hold one privacy budget. PrivBayes pours the whole thing into one synthetic copy, and every model learns from that copy.
- The rivals cannot share, so each model gets a quarter. Watch those thin streams: the models they feed make clearly more mistakes.
- Now hand everything to a single model. It does best of all on its own job, but the other three jobs are starved.

#### Steps

- Chop ε into four thin feeds: PrivateERM and PrivGene land to the right of PrivBayes.
- Pour all of ε into one specialist: it lands best for its task, and three tasks get nothing.

#### Reading

[
  {
   "type": "text",
   "text": "Section 5.5 and Figure 5 (PDF pp. 10–11) train four SVM classifiers on Adult and four on NLTCS. PrivBayes generates one synthetic table from the training data and trains all four; PrivateERM, PrivGene and Majority get ε/4 per classifier; PrivateERM (Single) gets the whole ε for one. Results are averaged over 50 runs. The slide redraws panels 5(d), never married, and 5(c), income over 50K; values are approximate readings of the plotted points. Each method is a lane: a source bar of privacy budget flows along feeds whose width is proportional to each classifier's budget (one full feed into a table that fans out to four classifiers; four quarter feeds; or one full feed into one classifier with three left empty). The selected task's classifier continues to a dot on a shared error axis, lower is better, with Majority and NoPrivacy as reference lines. A slider picks ε (default 0.4); at ε = 0.2 and 0.4 the quarter-budget rivals are worse than PrivBayes and the specialist is better on both targets."
  },
  {
   "type": "table",
   "caption": "Adult, misclassification rate, ≈ readings",
   "columns": [
    "Method",
    "Never married, ε = 0.1",
    "Never married, ε = 1.6",
    "Income, ε = 0.1",
    "Income, ε = 1.6"
   ],
   "rows": [
    [
     "NoPrivacy",
     "≈11.5%",
     "≈11.5%",
     "≈17%",
     "≈17%"
    ],
    [
     "Majority",
     "≈33%",
     "≈33%",
     "≈25%",
     "≈25%"
    ],
    [
     "PrivBayes",
     "≈26.5%",
     "≈17.5%",
     "≈26.5%",
     "≈21.5%"
    ],
    [
     "PrivateERM (ε/4)",
     "≈35%",
     "≈17.5%",
     "≈34%",
     "≈21.5%"
    ],
    [
     "PrivGene (ε/4)",
     "≈41.5%",
     "≈12.5%",
     "≈37%",
     "≈18%"
    ],
    [
     "PrivateERM (Single, ε)",
     "≈26.5%",
     "≈19.5%",
     "≈27.5%",
     "≈24%"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The paper reports that PrivBayes outperforms PrivateERM and PrivGene on Adult except at ε = 1.6, and is outperformed by PrivateERM (Single) in most cases. On income, PrivBayes’s error rises from ε = 0.05 to 0.1; the authors attribute this to tuning θ on count queries. Two buttons switch between the two targets."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison, flow, part-to-whole
narrative-pattern: contrast, reveal
techniques: flow-diagram, custom:budget-feeds, custom:landing-dot-plot
composition: single
animation: staged-transition
devices: reference-line, direct-labels, highlight

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: PrivBayes, using one synthetic dataset for four classifiers, outperforms PrivateERM and PrivGene with ε/4 each on Adult except at ε = 1.6, and is outperformed by PrivateERM (Single) in most cases.
  locator: p. 11
  note: Figure 5(c) and 5(d) on PDF p. 11; §5.5 on PDF pp. 10–11. Slide values are approximate readings of plotted points.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: a96f46f68af3
rubric: 3
ranked: 2026-12-29
why: Adjudicated against the render: the whole-ε PrivBayes and specialist feeds are drawn at near-equal width, so the budget encoding holds (G).
fix: visual-language.md budget feeds: let the three empty specialist outlets visibly stall (grey X on three task slots) beside PrivBayes' four filled ones; title 'One private table serves four models; a specialist wins one and starves three'. / visual-language.md proportional flow: draw both whole-ε sources at identical width and quarter feeds at exactly one quarter; keep 'Split four ways, rivals lose; given it all, one specialist wins'.
