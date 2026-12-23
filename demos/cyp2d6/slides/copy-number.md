### One SNV result, three phenotypes {#copy-number}

#### Summary

Three examples share the SNV result *1/*1. Counting the working *1 copies separates a *5 deletion, two copies and a duplication, yielding intermediate, normal and ultrarapid phenotypes, respectively.

#### Keywords

copy number variation, CNV, structural variants, gene deletion, *5, gene duplication, *1xN, hybrid gene, CYP2D7, *13, small multiples

#### Captions

- The sequence result looks identical across these samples. What is it leaving out?
- A sequence-only result doesn't count copies. Here each working star one adds one activity-score point, so a missing or extra copy changes the phenotype.
- Does counting copies tell the whole story?
- Not always. The nearby look-alike CYP2D7 can be co-amplified, and hybrid alleles such as star thirteen can't be described as simple SNVs.

#### Steps

- CYP2D6 copy tiles slide in: A has one solid *1 tile and a dashed deletion slot, B has two solid tiles, and C stacks a third tile on one track.
- The combined genotypes appear beneath the counts: *1/*5, *1/*1 and *1×2/*1.
- The phenotype and activity score appear for each sample: intermediate (AS 1), normal (AS 2) and ultrarapid (AS 3).

#### Reading

[{"type":"text","text":"Three schematic examples start with the same SNV result, *1/*1. Solid tiles represent working *1 copies on two chromosome tracks. A dashed outline marks the *5 deletion in sample A; a stacked tile marks the duplication in C. Each working *1 adds one activity-score point: A is *1/*5, AS 1, intermediate; B is *1/*1, AS 2, normal; C is *1×2/*1, AS 3, ultrarapid. Figures 1 and 5A give the structural context and examples. A sequence-only call cannot tell these copy states apart; CYP2D7 can be co-amplified and hybrids such as *13 are not simple SNVs."}]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:unit-stack, custom:small-multiples, custom:gene-locus-tracks
composition: juxtaposed
animation: staged-transition
devices: direct-labels, annotation

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: Deletions, duplications and CYP2D6–CYP2D7 hybrids cause copy-number variation; hybrids such as *13 can't be listed as nucleotide differences.
  locator: figure 1
  note: The CYP2D6 gene locus.
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: A *1/*1 SNV result becomes *1/*5 with one copy and *1×2/*1 with three copies.
  locator: figure 5
  note: Panel A.
  display: footer

#### Evidence

docs: references/nofziger-2020.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: e40fce92aeb5
rubric: 3
ranked: 2026-12-23
why: The visible subtitle states the causal comparison. Identical readouts become countable 1/2/3-copy examples and then calls; the end frame retains the premise in the heading but drops the shared readout and stacks several label levels. The caption adds the scoring rule and limits.
fix: Aligned small multiples: retain a shared sequence-only result strip, then spotlight the missing or extra tile. Title: Counting working copies can change the metabolizer label.
