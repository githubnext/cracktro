### The decoder looks back—and attends to the source {#architecture}

#### Summary

The Transformer encodes source tokens, then decodes shifted output tokens using masked self-attention and attention over the encoder output.

#### Keywords

encoder, decoder, masking, cross-attention, positional encoding, residual

#### Captions

- How does a decoder use both the source and what it has already generated?
- The encoder builds source representations. The decoder sees shifted output tokens, and its self-attention mask blocks future positions.
- Where does the source enter the decoder?
- Cross-attention uses decoder queries with keys and values from the encoder output. Feed-forward sublayers, residual connections and layer normalization complete the stacks.

#### Steps

- Shifted output tokens enter masked self-attention, which cannot see future output positions.
- Decoder queries attend to keys and values from the encoder output.
- Position-wise feed-forward sublayers and the output projection complete the path; each sublayer uses a residual connection and layer normalization.

#### Reading

[{"type":"text","text":"Source tokens become embeddings with positional encodings and enter six encoder layers. Each encoder layer contains self-attention and a position-wise feed-forward network. Shifted output tokens become embeddings with positional encodings and enter six decoder layers. Each decoder layer contains masked self-attention, which prevents access to future output positions, followed by cross-attention: decoder states supply queries and the encoder output supplies keys and values. A position-wise feed-forward network follows. Each sublayer has a residual connection followed by layer normalization. A linear projection and softmax produce next-token probabilities."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, swimlane
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: The Transformer uses six encoder and six decoder layers, masked decoder self-attention, encoder-decoder attention, positional encodings, and residual connections with layer normalization.
  locator: figure 1
  display: footer
