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

total: 79
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 1
fingerprint: 741a62fc1adc
rubric: 3
ranked: 2026-12-23
why: Boringness 2: a clean but stock benchmark dot plot; the §6 41.0 and Table 2 41.8 labels collide at the ensemble line, and the title covers only the German half.
fix: Finish-line contrast reveal: the French Big dot slides between 41.8 and 41.0 across the ensemble line with separated labels; title "German is a clear win; on French, the paper own figures split".
