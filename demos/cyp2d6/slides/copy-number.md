### Same SNV result, three different calls. {#copy-number}

#### Summary

Three samples share the SNV result *1/*1; only the copy-number test tells a *5 deletion, two copies and a duplication apart, and with them intermediate, normal and ultrarapid.

#### Keywords

copy number variation, CNV, structural variants, gene deletion, *5, gene duplication, *1xN, hybrid gene, CYP2D7, *13, small multiples

#### Captions

- The SNV test says star one over star one for all three samples. Done, right?
- Only if each has two copies. The copy-number test finds one, two or three, so the same SNVs mean intermediate, normal or ultrarapid.
- And what can the tests still miss?
- CYP2D7 sits right next door and looks almost the same, so a copy assay can amplify it by mistake. Hybrids mixing the two genes, like star thirteen, can't be written as simple SNVs.

#### Steps

- Row 2 fills in: the copy-number test counts CYP2D6 genes. In sample A chromosome 2's gene lifts away and a dashed *5 outline reads “deleted” (1 copy); sample B keeps 2 copies; in sample C an outlined “extra copy” slides onto chromosome 1 (3 copies).
- Row 3 fills in: one +1 activity-score unit grows per working *1 copy (sample A shows an empty dashed slot for the deleted copy), and each column is labelled *1/*5 · AS 1 · Intermediate, *1/*1 · AS 2 · Normal and *1×2/*1 · AS 3 · Ultrarapid.
- A limits box spanning all three samples appears: SNV test alone can’t see deletions or duplications; CYP2D7 look-alike, similar enough to be co-amplified; hybrids such as *13 can’t be listed as simple SNVs.

#### Reading

[{"type": "text", "text": "Three samples sit side by side in columns, and each row shows one test's contribution (schematic, not to scale). Row 1, the SNV test, reads *1/*1 for all three. Row 2, the copy-number test, counts CYP2D6 genes on two chromosome tracks beside the look-alike CYP2D7: sample A has one copy because the second gene is a *5 deletion, sample B has two, sample C has three because of an extra copy. Row 3, the combined call, adds one activity-score unit per working *1 copy, as on the activity-score slide: *1/*5, AS 1, intermediate; *1/*1, AS 2, normal; *1×2/*1, AS 3, ultrarapid. These cases follow Figure 5A. A limits box that applies to every sample, from Figure 1, notes that an SNV test alone can't see deletions or duplications, that CYP2D7 is similar enough to be co-amplified, and that hybrids such as *13 can't be listed as simple SNVs."}]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:small-multiples, custom:gene-locus-tracks, custom:unit-stack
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

total: 68.2
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 2, voice 2, memorability 2
fingerprint: 743e3f179710
rubric: 3
ranked: 2026-12-23
why: Focus: 187 words, three-row grid plus a limits box make a wall of labels around the copy-count reveal.
fix: Small-multiples with unit-stack: show only chromosome tracks and copy units, move limits to the caption; title 'One SNV result, three phenotypes: copy number decides.'
