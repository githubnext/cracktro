### Recurrence serializes the path to context {#bottleneck}

#### Summary

In a unidirectional recurrent model, context reaches a later state through sequential updates; one self-attention layer can connect permitted positions directly.

#### Keywords

recurrence, hidden state, self-attention, sequential dependency, parallelism

#### Captions

- How does information from the first position reach the last in a recurrent model?
- A hidden state carries running context; each state depends on the preceding one, so information follows a chain of sequential updates.
- What changes when we compare the same positions with self-attention?
- In self-attention, the last position's query compares positions to decide what to read. The same endpoint is one hop away, not a chain. Path depth is not runtime; attention has computation and memory costs too.

#### Steps

- Reveal the chain of successive recurrent hidden states.
- Reveal direct connections from the shown positions to the last self-attention query.

#### Reading

[{"type":"text","text":"Compare four or six positions using the buttons. In a unidirectional recurrent model, information from the first position reaches the last hidden state through three or five sequential handoffs, respectively. In one self-attention layer the last position's query can directly attend to every shown position, including itself. The diagram compares dependency path depth, not measured runtime; attention has its own computation and memory costs. Masking restricts which positions are permitted, and autoregressive generation remains sequential."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: The Transformer replaces recurrence with attention, reducing the maximum path length between positions.
  locator: section 4
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 3725d31d2b69
rubric: 3
ranked: 2026-12-23
why: Encoding/focus 2: six dashed arrows converge into one bundle at the last-query pill and the not-runtime caveat is printed twice.
fix: Animated path-trace race: a pulse crawls h1→h6 while another jumps straight to the last query, and the 4/6 toggle stretches only the chain; title "Recurrence makes the last word wait in line".
