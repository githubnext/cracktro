### Attention is all you need {#title}

#### Summary

The Transformer replaces recurrent handoffs between sequence positions with direct attention links, while autoregressive generation remains sequential.

#### Keywords

transformer, self-attention, recurrence, parallelism, vaswani, 2017

#### Captions

- Why did the authors look beyond recurrent networks for sequence transduction?
- Each recurrent state waits for the previous one; direct attention shortens the path. Autoregressive output generation still proceeds token by token.

#### Reading

[{"type":"text","text":"The title slide shows one query in unmasked self-attention connected directly to five input positions, with a smaller recurrent chain for comparison. The direct links begin drawing first, then the recurrent chain begins; with reduced motion both are shown complete. The Transformer replaces recurrent layers with attention, allowing direct communication between positions without recurrent state handoffs. Decoder self-attention masks future positions, and autoregressive output generation remains sequential. This talk follows Vaswani et al.'s 2017 paper, using the arXiv version dated 2 August 2023."}]

#### Visualization

slide-type: diagram
techniques: network-graph
composition: juxtaposed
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
