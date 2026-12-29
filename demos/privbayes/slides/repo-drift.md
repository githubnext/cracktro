### The --epsilon wire is cut at line 376 {#repo-drift}

#### Notes

illustrative

#### Summary

The linked Python repository is an unofficial reimplementation whose PrivBayes step never receives the --epsilon flag: line 376 hard-codes ε = 1, so asking for ε = 0.1 delivers a tenth of the promised noise.

#### Keywords

reimplementation, code review, epsilon flag, hard-coded epsilon, Laplace scale, broken wire, discretization, license, reproducibility

#### Captions

- That GitHub link is someone else's Python rebuild, not the authors'. Does turning up privacy actually turn up the noise?
- Not in the PrivBayes step. The flag only feeds the comparison baseline; a literal one sits in its place, so tighter budgets change nothing.
- So at a tenth, what should happen?
- Ten times wider uncertainty on every count. Here it stays at the epsilon-one width, and the output quietly claims protection it never applied.

#### Steps

- Turn --epsilon to 0.1: the band you asked for balloons tenfold, while the noise the code adds stays locked at ε = 1.

#### Reading

[
  {
   "type": "text",
   "text": "Repository 0hex7/Privbayes-Implementation at commit af17136 is a third-party Python reimplementation without a license file. Its README cites the 2017 TODS version of the paper. It was read, not run."
  },
  {
   "type": "text",
   "text": "The slide draws the bug as a broken wire: the --epsilon dial's cable stops short at line 376, where the literal 1.0 is passed to privbayes_measurements, so the Laplace noise generator always runs at ε = 1. args.epsilon reaches only mechanism.run on line 382."
  },
  {
   "type": "table",
   "caption": "privbayes.py compared with the paper",
   "columns": [
    "Status",
    "Finding",
    "Line"
   ],
   "rows": [
    [
     "matches",
     "Structure learning calls ektelo privBayesSelect with eps/2",
     "259"
    ],
    [
     "close",
     "Laplace scale 4·d/ε on counts, with d the number of projections; Algorithm 1 uses 4(d − k)/ε, so slightly more noise",
     "270–274"
    ],
    [
     "drift",
     "privbayes_measurements is called with the literal 1.0, so --epsilon only reaches the comparison mechanism on line 382",
     "376"
    ],
    [
     "drift",
     "Numeric attributes use 5 equal-width bins with no binary encoding; the paper uses 16 bins, then binary encoding",
     "37"
    ],
    [
     "note",
     "Absolute /privbayes-implementation/ paths; no license",
     "25"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The simulation uses a synthetic 2×2 count table (400, 100, 150, 350) and the repository's formula 4·d/ε with d = 8. Each band spans ±1 Laplace scale around the true count, and the dots are seeded draws redrawn every 0.9 seconds. The blue band follows the --epsilon you set; the orange band uses ε = 1, as the code does. At the default --epsilon of 1.0 both are ±32; at ε = 0.1 the blue band is ±320 while the orange stays at ±32."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: anomaly, contrast
techniques: custom:broken-wire-diagram, custom:uncertainty-band, custom:live-simulation
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight

#### Bibliography

- ref: privbayes-implementation
  role: supporting
  claim: The PrivBayes path calls privbayes_measurements with a literal ε of 1.0, uses Laplace scale 4·d/ε on counts, eps/2 for structure selection and five equal-width bins.
  locator: lines 37-382
  note: File Privbayes/code/privbayes.py, lines 37, 259, 270–274, 376 and 382, read at commit af171364aedd74021dcadb40d89db51d234de090; not executed. The noise draws on the slide are synthetic.
  display: footer
- ref: privbayes-2014
  role: supporting
  claim: Algorithm 1 adds Laplace noise of scale 4(d − k)/(nε), and §4.5 discretizes continuous attributes into 16 equi-width bins before binary encoding.
  locator: p. 4
  note: Algorithm 1 on PDF p. 4; §4.5 on PDF p. 8.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 413577770c81
rubric: 3
ranked: 2026-12-29
why: Both agree.
fix: visual-language.md broken-wire diagram: animate a spark at the cut as the dial turns and keep the orange 'got' bands frozen while the blue ones balloon; keep 'The --epsilon wire is cut at line 376'. / slide-patterns.md broken-wire: enlarge the cut and let the ±320 vs ±32 contrast own the right half; retitle 'The --epsilon wire is cut at line 376: ε=0.1 gets ε=1 noise'.
