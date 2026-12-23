### Recurrence makes the last word wait in line {#bottleneck}

#### Summary

In a unidirectional recurrent model, context reaches a later state through sequential updates; one self-attention layer can connect permitted positions directly.

#### Keywords

recurrence, hidden state, self-attention, sequential dependency, parallelism

#### Captions

- Add two positions. Which route needs more handoffs to reach the end?
- Recurrence picks up two handoffs: each hidden state depends on the one before it.
- How does the last query skip those extra updates?
- It can read the first position directly when the mask permits it. Attention still has to compute and store its comparisons.

#### Steps

- Trace successive hidden states from first to last.
- Race the same dependency through one direct attention connection.

#### Reading

[{"type":"text","text":"Compare four or six positions using the buttons. From first to last, a unidirectional recurrent model passes information through three or five sequential handoffs, respectively. The same endpoints connect in one hop in a self-attention layer if the first position is permitted by the mask. Only this first-to-last path is drawn. The race compares dependency depth, not measured runtime; attention has computation and memory costs, and autoregressive generation remains sequential."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram
composition: juxtaposed
animation: progressive-reveal, custom:path-trace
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
