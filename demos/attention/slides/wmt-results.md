### Even Transformer base beats the German ensemble {#wmt-results}

#### Summary

Transformer big beats the prior ConvS2S ensemble on both WMT 2014 tests in Table 2, but the French result in section 6 would put it behind that ensemble.

#### Keywords

WMT 2014, newstest2014, BLEU, ConvS2S ensemble, Transformer base, Transformer big

#### Captions

- Did dropping recurrence mean giving up translation quality?
- Not on the German benchmark. Even the smaller Transformer clears the earlier ensemble there.
- So is the French lead just as clear?
- No. Which score you read in the paper changes who leads. Treat these as benchmark results, not a verdict on which translation a person would prefer.

#### Steps

- Reveal English-to-French: Table 2 places big ahead of the prior ensemble; section 6's score puts it behind.

#### Reading

[{"type":"text","text":"Each lane centers the prior ConvS2S ensemble for its WMT 2014 newstest2014 language direction and uses the same horizontal distance for a BLEU point. Compare scores within each direction. In Table 2 of Vaswani et al., arXiv:1706.03762v7, the prior ensemble, Transformer base and Transformer big score 26.36, 27.3 and 28.4 for English to German, and 41.29, 38.1 and 41.8 for English to French. The abstract also reports 41.8, while section 6 says 41.0, below the prior ensemble. BLEU measures reference overlap rather than directly judging meaning or fluency. These reported scores are not an independent replication."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast, reveal
techniques: custom:benchmark-dot-plot, small-multiples
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: data-source
  claim: Table 2 compares ConvS2S ensemble, Transformer base and Transformer big; section 6 gives a conflicting English-to-French big score.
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
