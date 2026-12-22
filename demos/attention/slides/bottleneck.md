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
