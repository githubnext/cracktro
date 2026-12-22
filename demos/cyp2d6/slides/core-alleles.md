### Read one SNV and *32 passes for *41. {#core-alleles}

#### Summary

Core alleles keep only function-changing SNVs shared by every suballele, and full-length sequencing can add a core SNV that blurs two alleles a test once told apart.

#### Keywords

core allele definition, suballele, *2, *32, *41, g.2989G>A, rs28371725, splice defect, E410K, evidence level, CAVE, Compare View

#### Captions

- Star two, star forty-one, star thirty-two. Why line them up?
- Because they share SNVs. Forty-one adds a splice defect in an intron, and that's what lowers its function.
- Star thirty-two was first read from exons only. Nobody looked at the introns.
- When they did, the same splice defect was there, and star thirty-two got a new PharmVar ID.
- So a test that reads only that SNV sees forty-one and thirty-two as the same allele.
- Only E410K tells them apart, and the same splice SNV is core in six more alleles, so a panel without them can report the wrong allele.

#### Steps

- *41 appears with the same two SNVs plus a vermillion splice-defect lollipop in intron 6.
- *32 appears with hatched, unread introns; it shows g.2851, g.3854 and g.4181 only.
- A full-length read sweeps along *32; the hatching clears, g.2989G>A drops onto *32 too, its PharmVar ID changes from PV00141 to PV00456, and the g.2989 column highlights both *41 and *32.
- An opaque grey cover marked “not read by this test” shuts over the alleles, leaving one window on the splice SNV: through it, *41 and *32 look identical.
- A second window opens in the cover on E410K, marked in blue: the only SNV that tells *41 from *32, which this test never reads. Inside the cover, six more alleles that share the splice SNV as a core SNV appear: *69, *91, *119, *123, *132 and *138.

#### Reading

[{"type": "text", "text": "Three CYP2D6 core alleles are drawn as nine schematic exons with SNV lollipops. *2 (normal function) carries g.2851C>T (R296C) and g.4181G>C (S486T). *41 (decreased function) adds g.2989G>A, a splice defect in intron 6. *32 also carries g.3854G>A (E410K). A core allele includes only SNVs that change an amino acid, expression or splicing and that appear on every suballele. *32 was first defined by exon sequencing only (evidence level Lim); a full-length sequence revealed g.2989G>A on it, which was added to its core definition, and its evidence was raised to Def. A test that reads g.2989G>A without g.3854G>A could therefore call *41 when the allele is *32. Whether E410K changes function further is unknown. An opaque grey cover then leaves a single window on g.2989G>A, through which *41 and *32 look identical, before a second window opens on E410K, the SNV that separates them. g.2989G>A is also part of the core definitions of *69, *91, *119, *123, *132 and *138, and *32 received a new PharmVar ID (PV00141 retired, PV00456 assigned) when its definition changed."}]

#### Visualization

slide-type: diagram
narrative-pattern: reveal
techniques: custom:lollipop-tracks
composition: juxtaposed
animation: progressive-reveal
devices: highlight, annotation

#### Bibliography

- ref: nofziger-2020
  role: supporting
  claim: Core definitions: *2 = g.2851C>T and g.4181G>C; g.2989G>A is on *32 and *41; g.3854G>A only on *32; *32's full-length sequence added g.2989G>A.
  locator: figure 4
  note: Panels B and C; Core allele definitions; CYP2D6 haplotype evidence levels.
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: g.2989G>A is the core SNV of *41 and is also part of the core definitions of *32, *69, *91, *119, *123, *132 and *138; *32's PVID PV00141 was retired and PV00456 assigned after its haplotype was updated.
  locator: figure 4
  note: Text sections Core allele definitions and PharmVar ID (PVID).
  display: footer
- ref: nofziger-2020
  role: supporting
  claim: *32.001 is among alleles whose evidence level was revised to Definitive after full-length sequencing.
  locator: table 2
  note: Footnote 1.
  display: footer

#### Evidence

docs: references/nofziger-2020.json
