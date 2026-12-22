### Same four SNVs: still *4, or a brand-new allele. {#phasing}

#### Summary

Short-read genotypes can't tell which copy carries a new variant, and the answer decides whether it joins a known allele or defines a new one.

#### Keywords

phasing, haplotype, cis, trans, heterozygous, suballele, pedigree, allele-specific PCR, long-range PCR, SMRT, Nanopore, long reads

#### Captions

- Four heterozygous SNVs, and one of them is brand new. Does it matter which copy it's on?
- If it rides with the star four SNVs, it's just another star four suballele. Still no function.
- On the other copy it's a new haplotype, and nobody knows its function yet.
- So you have to phase it. One long read across the whole gene settles it; so can the family, or amplifying one copy at a time.

#### Steps

- The purple SNV drops onto copy A beside the *4 SNVs: a *4 suballele, activity score 1.
- The purple SNV moves to copy B: a new haplotype of unknown function, so the score can't be completed.
- A long read draws along copy B: it carries the novel SNV but none of the *4 SNVs, so the variant is in trans. Pedigree, long-range PCR and long reads can each settle it.

#### Reading

[{"type": "text", "text": "An illustrative sample is heterozygous for the three SNVs that define *4 and for one novel SNV. A short-read genotype cannot say whether the novel SNV is in cis (on the same copy as the *4 SNVs) or in trans (on the other copy). In cis, PharmVar's designation rules make it a *4 suballele: any haplotype carrying *4's splice defect stays *4 and nonfunctional, so the diplotype is a *4 suballele over *1 with activity score 1. In trans, it is a new haplotype on the other copy and its function is unknown until it is studied. Figure 5 shows ways to decide: inheritance in a pedigree, sequencing allele-specific long-range PCR products, and single-molecule long-read sequencing. The last step shows an illustrative long read along copy B that carries the novel SNV but none of the *4 SNVs, which places it in trans."}]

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
