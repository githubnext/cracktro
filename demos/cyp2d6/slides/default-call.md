### A shared hit cannot distinguish *10 from other alleles. {#default-call}

#### Summary

In this fictional panel, the first hit is shared and the report defaults to *10. A second hit specific to a *4 core variant changes the report to *4 in this example. The flip from decreased to no function shows why a default is not a definitive call.

#### Keywords

default assignment, genotyping panel, g.100C>T, rs1065852, *10, *4, *36, *49, test limitations, allele frequency bias

#### Captions

- Why does this result look more certain than it is?
- The report names an allele, but the first signal is shared. The call tells you what the panel assumed, not what it ruled out.

#### Steps

- The first hit is shared across alleles. The report still holds the provisional *10 call, with decreased function.
- The second probe detects the *4 core splice variant. The same report flips to *4 in this example, and the gate blocks the path to show no function.

#### Reading

[{"type":"text","text":"A fictional panel finds g.100C>T and defaults to *10 (decreased function). Figure 2 shows that *36, *37, *47, *49, *100 and others also carry the variant; the review says most *4 alleles carry it too. The first hit cannot distinguish these alleles. When the second probe detects the *4 core splice variant g.1847G>A in this example, the same report flips to *4 (no function). The card depicts a partly open path for decreased function and a blocked path for absent function. The example is not a complete genotype or an exhaustive interpretation rule."}]

#### Visualization

slide-type: diagram
narrative-pattern: reveal
techniques: custom:reversible-report-card, custom:function-gate
composition: custom:evidence-and-report
animation: progressive-reveal
devices: highlight, predict-reveal

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: Platforms that test a subset of SNVs assign alleles by default; g.100C>T occurs on *10, *36, *37, *47, *49, *100 and others.
  locator: figure 2
  note: Panels A and B; see also CYP2D6 allele, genotype and phenotype frequencies across populations.
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: The vast majority of *4 alleles carry g.100C>T; g.1847G>A is the *4 core splice variant.
  locator: pages 154–170
  note: The PharmVar Comparative Allele ViewEr; Core allele definitions.
  display: footer

#### Evidence

docs: references/nofziger-2020.json

#### Rank

total: 80.3
scores: thesis 2, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 871d24b62d90
rubric: 3
ranked: 2026-12-23
why: The provisional-to-revised report works, but shared hit assumes jargon and the closing gate shows loss of function rather than why one variant fits several candidates. The fictional case is explicitly bounded and cited.
fix: Predict-reveal funnel: branch from the first detected variant, then narrow the options when the second arrives. Title: One detected variant can fit more than one star allele.
