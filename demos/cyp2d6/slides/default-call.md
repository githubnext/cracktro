### A one-probe *10 call can hide a no-function *4. {#default-call}

#### Summary

When a panel tests only a few common SNVs, the star allele is assigned by default, and alleles with very different function can hide behind the same call.

#### Keywords

default assignment, genotyping panel, g.100C>T, rs1065852, *10, *4, *36, *49, test limitations, allele frequency bias

#### Captions

- The panel lights up one SNV, and the report says star ten. How sure should we be?
- Not very. That same SNV sits on star four, thirty-six, forty-nine, a hundred and others.
- Add one more probe and it can flip completely: decreased function becomes no function at all.

#### Steps

- The probe becomes the hub: *10 moves out to join six more alleles that all carry g.100C>T.
- A second probe lights up g.1847G>A. *10 is struck out, untested alleles fade with a question mark, and the report flips from *10, decreased, to *4, no function.

#### Reading

[{"type": "text", "text": "A fictional panel tests g.100C>T and finds it. With nothing else tested, the allele is called *10 (decreased function, value 0.25) by default. Figure 2 shows that g.100C>T is also part of *36, *37, *47, *49, *100 and others, which can be nonfunctional, decreased, uncertain or awaiting curation; the review adds that the vast majority of *4 alleles carry it too. Only testing each allele's other defining SNVs rules them out. In the last step a second probe finds g.1847G>A, the splice defect that defines *4, and the call flips to *4 (no function, value 0). The review notes that default calls, including assigning *1 when no SNVs are found, also distort published allele frequencies."}]

#### Visualization

slide-type: diagram
narrative-pattern: reveal
techniques: custom:allele-fan
composition: panels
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

total: 78.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 2, memorability 2
fingerprint: c8e5afbff9ed
rubric: 3
ranked: 2026-12-23
why: Weakest: encoding, because the radial fan places alleles arbitrarily and the probe panel, fan and report card split attention.
fix: slide-patterns.md predict-reveal: hold the *10 card as the probe lights up, then flip it over to show *4. Title: 'One probe says *10; a second probe finds a no-function *4.'
