### One node with three parents costs 95% of the network {#five-attributes}

#### Notes

illustrative

#### Summary

Illustrative sizes at 20 values per attribute: a Bayesian network over five attributes replaces one 3,200,000-cell joint table with five conditional tables totalling 168,820 cells, 5.3% or about a twentieth; title, the node with three parents, holds 95% of them, and every table gets at least 20 times more rows per cell.

#### Keywords

Bayesian network, conditional independence, parent set, degree, factorization, attribute-parent pair, conditional table, contingency table, domain size, cell count

#### Captions

- Picture every combination of age, schooling, employer type, job and pay, each with twenty options. That grey square is what you would have to fill in.
- Now let every column remember only what its arrows point in from. Each one swells into its own little ledger, and one swells far more than the rest.
- Pack them all into the corner and they barely dent it. Nearly the whole dent is the job column with three arrows in, and the same people now crowd far fewer boxes, so noise hurts less.

#### Steps

- Each node grows into its own table over itself and its parents, to the same area scale: title, with three parents, is the giant; the rest are specks.
- Title is 95% of the network's 168,820 cells; all five fill 5.3% of the joint table, so every table holds at least 20× more rows per cell.

#### Reading

[
  {
   "type": "text",
   "text": "Figure 1 and Table 1 of the paper define a network N1 over age, education, workclass, title and income. Its attribute-parent pairs are: age with no parents; education given age; workclass given age; title given age, education and workclass; income given workclass and title. The largest parent set has three attributes, so the degree is 3 (PDF pp. 3–4, §2.2)."
  },
  {
   "type": "text",
   "text": "The paper gives no domain sizes for N1, so the sizes here are illustrative: they borrow the §1 assumption that every attribute takes 20 values (PDF p. 1). The joint table then has 20⁵ = 3,200,000 cells. A conditional table for an attribute with parent set Π has 20^(1+|Π|) cells."
  },
  {
   "type": "table",
   "caption": "Cells per table at 20 values per attribute (illustrative)",
   "columns": [
    "Table",
    "Parents",
    "Cells"
   ],
   "rows": [
    ["Pr[age]", "0", "20"],
    ["Pr[education | age]", "1", "400"],
    ["Pr[workclass | age]", "1", "400"],
    ["Pr[title | age, education, workclass]", "3", "160,000"],
    ["Pr[income | workclass, title]", "2", "8,000"],
    ["All five (Eq. 4)", "", "168,820"],
    ["Joint table", "", "3,200,000"]
   ]
  },
  {
   "type": "text",
   "text": "The five tables hold 168,820 cells, 5.3% of the joint table: 3,200,000 / 168,820 ≈ 18.96 times fewer cells in total. Title's table alone is 160,000 cells, 95% of them. Every table counts all the rows, so even title's table averages 3,200,000 / 160,000 = 20 times more rows per cell than the joint table, and the smaller tables more still; noise of a fixed scale per cell is smaller relative to each count. The slide draws each node as its own table to one area scale (the joint block is 520 px on a side, about 11.8 cells per px²), then packs all five into the joint block's corner. Equation 4 multiplies the five conditionals; the product is exact when each attribute is independent of its non-descendants given its parents."
  }
]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast, transformation
techniques: network-graph, custom:area-scaled-network
composition: juxtaposed
animation: staged-transition
devices: direct-labels, highlight, annotation

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: A Bayesian network N1 over age, education, workclass, title and income has degree 3, and its attribute-parent pairs approximate the joint distribution as a product of conditionals.
  locator: pages 3-4
  note: Figure 1 and Table 1 on PDF p. 3; Equation 4 in §2.2 on PDF p. 4. The 20-values-per-attribute assumption comes from the §1 example on PDF p. 1.
  display: footer

#### Rank

total: 86.4
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 034f126059d2
rubric: 3
ranked: 2026-12-29
why: Both: heading spotlights the 95% node rather than the 5.3%/20x-rows point; the reveal sequence works (G).
fix: slide-patterns.md before/after: title 'Five small tables fill a twentieth of the joint, so each cell gets 20x the rows', keep the 95% node as the highlighted sub-finding. / slide-patterns.md before/after shrink: animate the five node squares flying into the joint table corner as the main beat; retitle 'Five small tables replace the joint at a twentieth the size' and demote 95% to an annotation.
