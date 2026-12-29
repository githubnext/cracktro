### Same rows, same ε: 44 small tables float 4.4× above the noise {#signal-lives}

#### Notes

illustrative

#### Summary

With the same rows and the same ε, the full table's signal is about 10⁻⁸ of its noise, while each of PrivBayes's 44 marginals of 128 cells holds about 7,812 rows per cell, 4.4 times the noise per count of 1,760: splitting ε raises the noise 176-fold, but rows per cell grow about 8 × 10¹⁰-fold. The network's approximation error is not counted.

#### Keywords

signal-to-noise ratio, low-dimensional marginals, curse of dimensionality, PrivBayes takeaway, θ-usefulness, binary encoding, noise sea

#### Captions

- Back to the picture we opened with. A million people, the same privacy budget, and the whole table is lying on the bottom of the sea. Where else could the noise go?
- Break it apart into the small pieces the network asks for. Each piece divides the people only a hundred and twenty-eight ways, so every piece shoots up, nearly eight hundred times higher than that thin film of blur.
- The catch: dozens of pieces split one budget, so the water floods up. Yet every piece still stands more than four times as tall as the sea is deep. That's the whole paper in one picture, before counting how well the network fits.

#### Steps

- The full table breaks into 44 tables of 128 cells: each cell holds about 7,812 rows, 781× a noise of 10.
- 44 tables share ε, so the noise sea rises 176-fold to 1,760; every table still stands 4.4× the water's depth.

#### Reading

[
  {
   "type": "text",
   "text": "This slide carries the paper’s §1 example through its own formulas. The full table of one million rows and ten 20-value attributes has about 10¹³ cells, an average of 10⁻⁷ rows per cell, and noise of about 10 at ε = 0.1 (PDF p. 1)."
  },
  {
   "type": "table",
   "caption": "Same data, same ε = 0.1, two places to add noise",
   "columns": [
    "Release",
    "Cells per table",
    "Rows per cell",
    "Noise per cell",
    "Signal ÷ noise"
   ],
   "rows": [
    [
     "Full table",
     "≈ 10¹³",
     "≈ 10⁻⁷",
     "≈ 10",
     "≈ 10⁻⁸"
    ],
    [
     "PrivBayes, 44 marginals at k = 6",
     "128",
     "≈ 7,812",
     "≈ 1,760",
     "≈ 4.4"
    ]
   ]
  },
  {
   "type": "text",
   "text": "PrivBayes encodes each 20-value attribute in 5 bits (§4.5), giving 50 binary attributes. Lemma 3 with θ = 4 picks k = 6. Each of the 44 noisy marginals covers 7 bits, so 128 cells, and Algorithm 1’s noise on counts is 4(d − k)/ε = 1,760. Rows per cell grow about 8 × 10¹⁰-fold while noise per count grows 176-fold, so on the slide's linear axis of rows per cell the tiles first stand about 781 times a thin film of noise 10, then the sea rises 176-fold to 1,760 and the tiles stand 4.4 times its depth. This ratio is exactly Lemma 3's usefulness n·ε / ((d − k)·2^(k+3)). This is a derivation, not a reported run; the network's approximation error is not counted, and the quality of the synthetic rows also depends on how well the network fits."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison, sensitivity
narrative-pattern: contrast, transformation
techniques: custom:noise-sea, custom:rising-tiles
composition: single
animation: staged-transition
devices: reference-line, direct-labels, highlight, annotation

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: A full table of one million rows and ten 20-value attributes has about 20^10 cells and average count near 10^-7, against noise of about 10 at ε = 0.1.
  locator: p. 1
  note: Section 1, Signal-to-noise ratio, on PDF p. 1.
  display: footer
- ref: privbayes-2014
  role: supporting
  claim: Categorical attributes are binary encoded, noisy marginals are n·ε / ((d − k)·2^(k+3))-useful, and Algorithm 1 adds Laplace noise of scale 4(d − k)/(nε).
  locator: p. 8
  note: Section 4.5 and Lemma 3 on PDF p. 8; Algorithm 1 on PDF p. 4; θ = 4 from §5.3 on PDF p. 9. The k = 6 network and its numbers are derived, not reported.
  display: footer

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 3dac1b3410f1
rubric: 3
ranked: 2026-12-29
why: Both: left and right panels use unrelated linear axes, so the 176x deeper sea and the rows-per-cell growth are not visible on one scale.
fix: data-stories.md before/after on one shared log axis: drop the sunk slab at 10^-7 and the 44-tower block at 7,812 on the same scale with seas at 10 and 1,760, so the tower rise dwarfs the flood; keep the title and 4.4x ruler. / data-stories.md shared-scale contrast: put the full table on the same rows-per-cell axis (slab sunk below a hairline at 10, or one log axis), then flood to 1,760 with 4.4× ruler; keep the title.
