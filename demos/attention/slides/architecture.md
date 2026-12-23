### The decoder reads both inputs {#architecture}

#### Summary

The Transformer predicts the next token from two inputs: the generated prefix, read by masked self-attention, and the encoded source, read by cross-attention.

#### Keywords

encoder, decoder, generated prefix, shift right, masking, cross-attention, next-token prediction

#### Captions

- We started translating “je suis ici” and have “I am.” What goes into the next prediction?
- Feed “I am” back after the start token. That's shift right: each prediction gets the outputs before it, and the mask blocks future output positions.
- That prefix tells us we're missing something. How does the decoder look back at the French?
- Cross-attention matches a decoder query to keys from the encoder and blends the corresponding source values.
- So what could come next?
- The output layer turns the decoder state into token probabilities. “Here” is one possible next token; we haven't measured the model's probabilities.

#### Steps

- Masked self-attention reads the start token and “I am,” without looking at future output positions.
- Cross-attention matches the decoder query to encoder keys and blends the source values.
- The output projection and softmax give next-token probabilities; “here” is one possible next token.

#### Reading

[{"type":"text","text":"The translation is illustrative, not a model run. In Figure 1, source embeddings with positional encodings pass through six encoder layers, each with self-attention and a position-wise feed-forward network. The target embeddings are shifted right: each position receives the preceding output token (or a start token at the first position) and has a positional encoding. In each of six decoder layers, masked self-attention blocks future output positions. Cross-attention then takes queries from the decoder and keys and values from the encoder output. As in the preceding slide, scaled dot products between queries and keys become weights over the values, and the heads' outputs are combined and projected. A position-wise feed-forward network follows. Each sublayer has a residual connection followed by layer normalization. A final linear projection and softmax produce next-token probabilities."}]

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
