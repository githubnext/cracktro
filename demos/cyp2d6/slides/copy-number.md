### Count the copies, or the score is wrong. {#copy-number}

#### Summary

An SNV test alone can't see deletions, duplications or CYP2D6–CYP2D7 hybrids, so copy number decides what the same SNV result means.

#### Keywords

copy number variation, CNV, structural variants, gene deletion, *5, gene duplication, *1xN, hybrid gene, CYP2D7, *13

#### Captions

- The SNV test says star one over star one. Done, right?
- Only if there are two copies. If the copy test finds one, it's star one over a star five deletion: intermediate.
- Find three copies and it's a duplication. Same SNVs, now ultrarapid.
- And some copies are stitched together from the look-alike neighbour, so they can't even be written as a list of SNVs.

#### Steps

- One copy: chromosome 2's CYP2D6 lifts away, a *5 deletion. *1/*5, activity score 1, intermediate.
- Three copies: a duplicate CYP2D6 slides onto chromosome 1. *1×2/*1, activity score 3, ultrarapid.
- A third track shows a hybrid gene, half CYP2D7 and half CYP2D6, like *13.

#### Reading

[{"type": "text", "text": "Two chromosome tracks show the CYP2D6 locus with its look-alike neighbour CYP2D7 and the CYP2D8 pseudogene (schematic, not to scale). The SNV result is *1/*1 throughout; only the copy-number result changes. Two copies: *1/*1, AS 2, normal. One copy: the second CYP2D6 is deleted (*5), giving *1/*5, AS 1, intermediate. Three copies: a duplicated gene gives *1×2/*1, AS 3, ultrarapid. These cases follow Figure 5A. Figure 1 also shows hybrid genes built from CYP2D7 and CYP2D6 sequence, such as *13; PharmVar annotates them as hybrids because they can't be listed as nucleotide differences. Because CYP2D7 is so similar, tests must avoid co-amplifying it."}]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:gene-locus-tracks
composition: juxtaposed
animation: staged-transition
devices: direct-labels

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
