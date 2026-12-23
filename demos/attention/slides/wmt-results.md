### Transformer big outscored base on both tests {#wmt-results}

#### Summary

Table 2 reports higher BLEU for Transformer big than base on both WMT 2014 translation tests.

#### Keywords

WMT 2014, newstest2014, BLEU, Transformer base, Transformer big

#### Captions

- How did the two Transformer sizes compare on the translation tests?
- Table 2 reports 27.3 BLEU for base and 28.4 for big on English to German: a 1.1-point difference.
- What about English to French?
- Table 2 reports 38.1 for base and 41.8 for big, a 3.7-point difference. The abstract also says 41.8; section 6 instead says 41.0 for big.

#### Steps

- Reveal the English-to-French base and big results.

#### Reading

[{"type":"text","text":"On WMT 2014 newstest2014, Table 2 of Vaswani et al., arXiv:1706.03762v7, reports English-to-German BLEU of 27.3 for Transformer base and 28.4 for Transformer big, a difference of 1.1 points. For English-to-French it reports 38.1 for base and 41.8 for big, a difference of 3.7 points. BLEU is a translation overlap score; higher is better. The abstract also reports 41.8, while section 6 instead reports 41.0 for the French big model. These are reported results, not an independent replication; the comparison is within each language direction."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast, reveal
techniques: bar-chart, small-multiples
composition: sequential
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: data-source
  claim: Table 2 and the abstract report 41.8 for English-to-French big; section 6 gives 41.0.
  locator: table 2
  display: footer

#### Evidence

docs: references/transformer-paper.json

#### Rank

total: 71.2
scores: thesis 2, arc 2, focus 3, encoding 3, evidence 2, voice 1, memorability 1
fingerprint: 258cb2e1b4c6
rubric: 3
ranked: 2026-12-23
why: Voice 1: captions read the printed BLEU values aloud. Boringness 2: standard paired bars. Evidence 2: no prior-best baseline or BLEU limits.
fix: Dot-plot/slope recipe on a zoomed BLEU axis with prior published systems as context dots and BLEU limits stated; title "Transformer big beat prior results on both WMT tests".
