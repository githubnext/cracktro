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

total: 89.5
scores: thesis 3, arc 3, focus 3, encoding 2, evidence -, voice 3, memorability 2
fingerprint: dc1b5ebae5ae
rubric: 3
ranked: 2026-12-23
why: Encoding 2: the arc over the relay track maps the idea truthfully but is one still with no step motion.
fix: Motion carries the change: a baton crawls handoff by handoff while a spark crosses the arc in one jump; title "Self-attention arrives while recurrence is still passing the baton".
