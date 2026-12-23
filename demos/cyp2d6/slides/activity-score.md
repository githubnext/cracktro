### Halving *10 put *1/*10 on the edge of normal. {#activity-score}

#### Summary

Each allele contributes a value, their sum is the activity score, and fixed cut-offs turn that score into a metabolizer phenotype, so changing one allele's value can move the call.

#### Keywords

activity score calculator, allele function, gene duplication, *10 downgrade, CPIC, DPWG, genotype to phenotype

#### Captions

- Star one over star ten: one plus a half lands at one and a half, comfortably normal.
- Then the consensus cut star ten to a quarter. Same patient, same genotype, now sitting right on the line: one more small loss and they drop to intermediate.

#### Steps

- The consensus downgrade: the *10 bar shrinks to 0.25, and the stack's end slides to 1.25, the lower edge of normal.

#### Reading

[{"type": "text", "text": "Choose one allele for each chromosome. Each allele is drawn as a bar whose length is its value: 1 for normal function (*1, *2), 2 for a duplicated normal gene (*1×2), 0.5 or 0.25 for decreased function (*41, *10), and 0 for no function (*4) or a gene deletion (*5). The bars stack end to end, and the end of the stack is the activity score. The consensus cut-offs are PM at 0, IM above 0 and below 1.25, NM from 1.25 to 2.25 and UM above 2.25. *1/*5 sums to 1 (IM). The consensus downgraded *10 from 0.5 to 0.25, so *1/*10 moves from 1.5 to 1.25, the lower edge of NM; values for other decreased-function alleles such as *41 are to be reviewed. The calculator illustrates the published rules; it is not prescribing advice."}]

#### Visualization

slide-type: concept
narrative-pattern: transformation
techniques: custom:stacked-allele-bars
composition: juxtaposed
animation: staged-transition
devices: reference-line, direct-labels

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: Allele values (0, 0.25, 0.5, 1) are summed into an activity score; *10 was downgraded to 0.25; consensus cut-offs define PM, IM, NM and UM.
  locator: pages 154–170
  note: Genotype to phenotype translation.
  display: footer

#### Evidence

docs: references/nofziger-2020.json

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: ec410819c2ad
rubric: 3
ranked: 2026-12-23
why: Weakest: focus, because two full-width dropdowns and a dense zone footnote compete with the shrinking bar.
fix: data-stories.md §8 before/after recipe: hide the selectors until after the reveal and enlarge the ghost 'was 0.5'. Title: 'Halving *10 slid *1/*10 to the brink of intermediate.'
