### Recurrence makes context travel through time {#bottleneck}

#### Summary

Recurrent sequence models force context to pass through a chain of handoffs.

#### Keywords

recurrence, sequence model, context, parallelism

#### Captions

- RNN and convolutional sequence models handled dependencies differently, but recurrence kept positions serialized.
- The Transformer removes that recurrent handoff chain and gives every position direct access to the layer's positions.

#### Reading

[{"type":"text","text":"Six word nodes lead into a chain of recurrent handoffs. The highlighted “sat” node receives information through earlier positions, while the coral path emphasizes that direct distant context is lost behind the chain."}]

#### Visualization

slide-type: diagram

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: The Transformer replaces recurrence and convolutions with attention.
  locator: section 2
  display: footer
