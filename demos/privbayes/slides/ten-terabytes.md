### Add four columns and the noise wins {#ten-terabytes}

#### Notes

illustrative

#### Summary

Publishing a private table cell by cell fails in high dimensions: each added attribute divides the rows across twenty times more cells, so the column of rows per cell sinks under a sea of Laplace noise whose level never moves.

#### Keywords

curse of dimensionality, contingency table, Laplace noise, signal-to-noise ratio, domain size, differential privacy, synthetic data

#### Captions

- Say we want to share a census-sized table privately. Guess: how many columns until the privacy noise is bigger than the data?
- Just four. Each column we add cuts every group of people twenty ways, yet the water level from the privacy budget never drops.
- By the paper's ten columns, the typical cell is almost certainly empty. What we would publish is pure noise, eight orders of magnitude over the truth.

#### Steps

- Four attributes: 160,000 cells hold 6.25 rows each, and the column slips under the noise of about 10.
- Ten attributes, the paper's example: about 10¹³ cells hold 10⁻⁷ rows each, eight powers of ten under the noise.

#### Reading

[
  {"type":"text","text":"The paper's introduction considers a table of one million rows whose attributes each take 20 values, released with differential privacy at ε = 0.1. Publishing every cell of the full table means adding Laplace noise of about 10 to each count (PDF p. 1, §1)."},
  {"type":"table","caption":"Rows per cell against noise of about 10, one million rows, 20 values per attribute","columns":["Attributes","Cells","Average rows per cell","Signal ÷ noise"],"rows":[["1","20","50,000","5,000"],["2","400","2,500","250"],["3","8,000","125","12.5"],["4","160,000","6.25","0.6"],["10","≈ 1.0 × 10¹³","≈ 1.0 × 10⁻⁷","≈ 10⁻⁸"]]},
  {"type":"text","text":"The noise does not shrink as cells get emptier, so from four attributes on it is larger than the average count. The chart draws the noise as a sea at a fixed level and each attribute count as a blue column of rows per cell on a log scale; columns below the surface are drowned. The slider sets the number of attributes from 1 to 10. The values follow the paper's example and formula; no dataset was measured."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, sensitivity
narrative-pattern: accumulation, contrast
techniques: bar-chart, custom:noise-sea
composition: single
animation: staged-transition
devices: reference-line, direct-labels, highlight

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: A one-million-row table with ten 20-valued attributes has about 20^10 cells, an average count near 10^-7, and noise of about 10 at ε = 0.1.
  locator: p. 1, §1
  note: Section "Introduction", bullet "Signal-to-noise ratio". Smaller attribute counts are derived with the same formula.
  display: footer

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 19b1f66a3c58
rubric: 3
ranked: 2026-12-29
why: Adjudicated: log bars from an arbitrary 10^-8 floor make bar length meaningless (H, and round-2 F); focus fair, not exceptional.
fix: data-stories.md threshold-crossing: drop the subtitle sentence (narrate it) and let the d=4 bar flash as it slips under the waterline; keep 'Add four columns and the noise wins'. / visual-language.md dot-on-log-scale: replace bars with sinking dots/markers that drop below the noise-sea line as d grows, keeping 'Add four columns and the noise wins'.
