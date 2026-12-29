### PrivBayes: Private Data Release via Bayesian Networks {#title}

#### Summary

PrivBayes, by Jun Zhang, Graham Cormode, Cecilia M. Procopiuc, Divesh Srivastava and Xiaokui Xiao (SIGMOD 2014), releases private synthetic data by adding noise to the few small tables a Bayesian network needs instead of to the full joint distribution.

#### Keywords

PrivBayes, differential privacy, synthetic data, Bayesian network, SIGMOD 2014, Zhang, Cormode, Procopiuc, Srivastava, Xiao

#### Captions

- Here's a paper about sharing a dataset without exposing anyone in it, by researchers from Singapore, Warwick and AT&T.
- That grey slab is every combination at once; noise strong enough to hide people sends it under, leaving only ripples and bubbles. The five little pieces linked by arrows ride the waves, still legible, and fresh rows get drawn from them.

#### Reading

[{"type":"text","text":"PrivBayes: Private Data Release via Bayesian Networks. Jun Zhang (1), Graham Cormode (2), Cecilia M. Procopiuc (3), Divesh Srivastava (3) and Xiaokui Xiao (1). Affiliations: (1) Nanyang Technological University; (2) University of Warwick; (3) AT&T Labs – Research. SIGMOD'14, June 22–27, 2014, Snowbird, UT, USA. DOI 10.1145/2588555.2588573. The paper names no companion code; the repository discussed later in this deck is an unofficial third-party reimplementation. The illustration rhymes with the deck's noise sea: the full joint table (20¹⁰ cells in the paper's §1 example) sinks under the noise (ripples, a bubble trail and a depth marker show where it went), while five small tables of the paper's Figure 1 network over age, education, workclass, title and income float above the waterline. It shows no data."}]

#### Visualization

slide-type: title
techniques: illustration, custom:noise-sea
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: Title, authors, affiliations and venue of the paper.
  locator: page 1
  note: Front matter and first-page footer "SIGMOD'14, June 22–27, 2014, Snowbird, UT, USA."; the DOI comes from the ACM record.
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 66c931258742
rubric: 3
ranked: 2026-12-29
why: Adjudicated G/H split: the paper-title heading is mandated front matter and the tagline states the thesis (H); the illustration is apt but not a data encoding (G).
fix: visual-language.md noise-sea: enlarge the sinking slab vs floating five tables, trim affiliations to one line, and promote the subtitle 'Blur a few small tables, not the whole joint' to the second-largest type. / Keep the noise-sea title illustration; trim the caption to the stake ('noise that hides people sinks the full table; small tables survive') instead of describing the slab and arrows.
