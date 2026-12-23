### Only phasing tells *4 from a new allele. {#phasing}

#### Summary

Short-read genotypes can't tell which copy carries a new variant, and the answer decides whether it joins a known allele or defines a new one.

#### Keywords

phasing, haplotype, cis, trans, heterozygous, suballele, pedigree, allele-specific PCR, long-range PCR, SMRT, Nanopore, long reads

#### Captions

- Four heterozygous SNVs, and one of them is brand new. Does it matter which copy it's on?
- If one long read carries it together with the star four SNVs, it's just another star four suballele. Still no function.
- But if the read finds it alone on the other copy, it's a new haplotype, and nobody knows its function yet. You have to phase it.

#### Steps

- Left scenario: the purple SNV drops onto copy A, and a broad long read sweeps along it, ringing all four SNVs it carries: in cis, a *4 suballele, activity score 1.
- Right scenario, kept beside it: the SNV drops onto copy B, and the long read rings the novel SNV alone: in trans, a new haplotype of unknown function.

#### Reading

[{"type": "text", "text": "An illustrative sample is heterozygous for the three SNVs that define *4 and for one novel SNV. A short-read genotype cannot say whether the novel SNV is in cis (on the same copy as the *4 SNVs) or in trans (on the other copy). In cis, PharmVar's designation rules make it a *4 suballele: any haplotype carrying *4's splice defect stays *4 and nonfunctional, so the diplotype is a *4 suballele over *1 with activity score 1. In trans, it is a new haplotype on the other copy and its function is unknown until it is studied. Figure 5 shows ways to decide: inheritance in a pedigree, sequencing allele-specific long-range PCR products, and single-molecule long-read sequencing. The slide draws both placements side by side, each with an illustrative long read: along copy A it carries all four SNVs (cis); along copy B it carries the novel SNV alone (trans)."}]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:chromosome-phasing
composition: juxtaposed
animation: staged-transition
devices: annotation

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: For samples with two or more heterozygous SNVs, haplotype must be determined experimentally, for example by inheritance, allele-specific long-range PCR or single-molecule sequencing.
  locator: figure 5
  note: Panel C; Methods for CYP2D6 allele characterization.
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: New haplotypes carrying g.1847G>A are designated *4 suballeles and considered nonfunctional.
  locator: pages 154–170
  note: PharmVar nomenclature and CYP2D6 allele designation.
  display: footer

#### Evidence

docs: references/nofziger-2020.json

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 3f600856aa1b
rubric: 3
ranked: 2026-12-23
why: Weakest: focus, because the two scenarios get equal weight and the reader compares four bars of ticks.
fix: data-stories.md §8 fork recipe: animate one long read sweeping each copy and catching or missing the pink SNV. Title: 'One long read decides: *4 suballele or a brand-new allele.'
