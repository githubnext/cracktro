### Self-attention skips the relay race {#title}

#### Summary

Vaswani et al.'s Transformer replaces position-by-position recurrent handoffs with direct attention links; the shortcut does not make autoregressive output parallel.

#### Keywords

transformer, self-attention, recurrence, relay, path length, vaswani, 2017

#### Captions

- If a word needs context from far away, why make that context stop at every word in between?
- That was the recurrent route. The Transformer gives positions a direct link where masking allows it. That's a shortcut inside a layer, not a way to write the whole answer at once.

#### Reading

[{"type":"text","text":"A single attention arc jumps from the source position to the destination over the recurrent route's intermediate handoffs. The race is a metaphor for path length, not measured speed. Decoder attention cannot read future positions, and autoregressive output is still generated token by token. The walkthrough follows Vaswani et al., Attention Is All You Need, NeurIPS 2017, arXiv:1706.03762v7."}]

#### Visualization

slide-type: diagram
techniques: custom:relay-track, network-graph
composition: custom:shared-endpoints
animation: custom:draw-links
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: The Transformer replaces recurrent layers with self-attention while generating output autoregressively.
  locator: section 3
  display: footer

#### Rank

total: 63.2
scores: thesis 2, arc 2, focus 2, encoding 2, evidence -, voice 2, memorability 1
fingerprint: 9cce31733801
rubric: 3
ranked: 2026-12-23
why: Boringness 2: the Q fan above a small chain is a neat but predictable diagram card that recurs on bottleneck, tradeoffs and finale; the heading is the paper name.
fix: Hero contrast metaphor: a strained relay chain against one attention arc snapping across in a stroke; title "One hop replaces a relay race".
