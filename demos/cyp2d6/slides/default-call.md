### One detected variant can fit several star alleles. {#default-call}

#### Summary

The fictional panel reports *10, but its first detected variant fits several alleles. A second finding, the *4 core splice variant, changes this example call to *4. A default is not evidence that the panel ruled out the other matches.

#### Keywords

default assignment, genotyping panel, g.100C>T, rs1065852, *10, *4, *36, *49, test limitations, allele frequency bias

#### Captions

- Why does this result look more certain than it is?
- The report names an allele, but the first signal is shared. The call tells you what the panel assumed, not what it ruled out.

#### Steps

- The first detected variant, g.100C>T, branches to several possible matches. The test has not distinguished them, even though its provisional report says *10.
- The second test detects g.1847G>A, the *4 core splice variant. The two paths meet at *4, changing the example call to *4, no function.

#### Reading

[{"type":"text","text":"A fictional panel finds g.100C>T and defaults to *10 (decreased function). A path from that first finding forks to *10, *4 and a group of additional matches; Figure 2 shows that *36, *37, *47, *49, *100 and others also carry the variant, and the review says most *4 alleles carry it too. A second path connects the detected *4 core splice variant g.1847G>A to *4. With both findings, this example revises the call to *4 (no function). Other matches remain labelled as fitting the first finding only. This is not a complete genotype or an exhaustive interpretation rule."}]

#### Visualization

slide-type: diagram
narrative-pattern: reveal
techniques: custom:variant-evidence-routing
composition: custom:assay-to-allele
animation: custom:path-draw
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

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 087957ddac0a
rubric: 3
ranked: 2026-12-23
why: The headline states a finding without claiming that the opening panel has tested or shown all candidates: *10 is visibly provisional. The first hit fans out, then both findings visibly converge on *4. The full-width result banner competes with the junction. The fictional-panel label, reference and full-genotype caveat bound the example, and the caption explains assumption versus exclusion.
fix: Direct annotation: move the result banner into the convergence node and name the first and second findings on their paths. Action title: One finding leaves several matches; a second can change the call.
