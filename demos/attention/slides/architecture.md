### The decoder sees the source, not the future {#architecture}

#### Summary

The Transformer can look back at the entire encoded source, but it cannot peek ahead in the output. Masked self-attention reads the generated prefix; cross-attention uses it to pull context from the source before the next-token prediction.

#### Keywords

encoder, decoder, generated prefix, shift right, masking, cross-attention, next-token prediction

#### Captions

- We’re translating “je suis ici” and have “I am.” What can the decoder look at without cheating?
- It feeds back earlier outputs after the start token. That's shift right. The shutter marks the target positions that masking keeps out of view.
- The shutter is down. Can the decoder still look back at the whole French sentence?
- Yes. Its query matches keys from the encoder, then blends their values. The mask on future output positions doesn’t hide any of the source.
- Does that make “here” the answer?
- It's one candidate. The output layer assigns probabilities across the vocabulary; we haven’t run the model or measured those probabilities.

#### Steps

- Masked self-attention reads the start token and “I am,” without looking at future output positions.
- Cross-attention matches the decoder query to encoder keys and blends the source values.
- The output projection and softmax give next-token probabilities; “here” is one possible next token.

#### Reading

[{"type":"text","text":"The translation is illustrative, not a model run. In Figure 1, source embeddings with positional encodings pass through six encoder layers, each with self-attention and a position-wise feed-forward network. The target embeddings are shifted right: each position receives the preceding output token (or a start token at the first position) and has a positional encoding. In each of six decoder layers, masked self-attention blocks future output positions. Cross-attention then takes queries from the decoder and keys and values from the encoder output. As in the preceding slide, scaled dot products between queries and keys become weights over the values, and the heads' outputs are combined and projected. A position-wise feed-forward network follows. Each sublayer has a residual connection followed by layer normalization. A final linear projection and softmax produce next-token probabilities."}]

#### Visualization

slide-type: diagram
techniques: custom:translation-strip, custom:causal-shutter, custom:query-frame
composition: custom:subtitle-cutaway
animation: custom:mask-scan-and-print

#### Bibliography

- ref: transformer-paper
  role: methodology
  claim: The Transformer uses six encoder and six decoder layers, masked decoder self-attention, encoder-decoder attention, positional encodings, and residual connections with layer normalization.
  locator: figure 1
  display: footer
