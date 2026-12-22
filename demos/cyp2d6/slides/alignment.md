### One extra G, two names. PharmVar picks 3′. {#alignment}

#### Summary

The same insertion or deletion can be written at different positions, so PharmVar fixes one alignment rule and one reference sequence for every CYP2D6 variant.

#### Keywords

3-prime rule, HGVS, indel normalization, *20, rs72549354, *9, NG_008376.3, M33388, RefSeq, coordinates, dbSNP

#### Captions

- One extra G in a run of three. Where exactly did it go in?
- Nobody can say. You could write it before the first G.
- Or after the last one. The sequence comes out identical.
- So PharmVar always picks the right-most spot. Two names, one variant. And references shift too: star four's splice variant is 1846 on the old sequence, 1847 on the current one.

#### Steps

- The extra G drops into the gap before the first G: g.1974_1975insG under the 5′ rule. The result reads A G G G G A.
- The G slides right to the gap after the last G: g.1977_1978insG under the 3′ rule. The result is identical.
- The 5′ spot stays as a dashed ghost with an arrow to the 3′ spot, and a PharmVar 3′ badge pins the right-most name: two names, one sequence.

#### Reading

[{"type": "text", "text": "*20 carries one inserted G within the sequence A G G G A, illustrated at positions 1974 to 1978. Written by the 5′ rule, the insertion is g.1974_1975insG; by the 3′ rule it is g.1977_1978insG. Either way the result is A G G G G A, and the frameshift is the same. The last step keeps the 5′ position as a dashed ghost and pins the 3′ name with a PharmVar badge. PharmVar lists every indel with the HGVS 3′ rule; dbSNP describes this insertion as a G duplication. *9's 3-bp deletion has the same ambiguity: g.2616delAAG by the 3′ rule or g.2614delAGA by the 5′ rule. Reference sequences also shift positions: *4's splice variant is g.1846G>A on the legacy M33388 sequence and g.1847G>A on NG_008376.3, which PharmVar asks everyone to use."}]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: custom:sequence-tiles
composition: sequential
animation: morph
devices: direct-labels

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: PharmVar lists indels by the HGVS 3′ rule: *20 is g.1977_1978insG rather than g.1974_1975; *9 is g.2616delAAG rather than g.2614delAGA.
  locator: figure 3
  note: Panels A and B.
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: The *4 variant maps to g.1846G>A on M33388 and g.1847G>A on NG_008376.3.
  locator: pages 154–170
  note: The PharmVar CYP2D6 gene page.
  display: footer

#### Evidence

docs: references/nofziger-2020.json
