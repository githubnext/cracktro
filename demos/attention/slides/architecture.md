### Six attention stacks changed what sequence networks repeat {#architecture}

#### Summary

The Transformer stacks six encoder and six decoder layers around residual attention and feed-forward sublayers.

#### Keywords

encoder, decoder, residual, positional encoding

#### Captions

- Positional encodings preserve order, and residual connections plus layer normalization connect every sub-layer.
- The encoder is six identical blocks. The decoder adds masked self-attention and attention over the encoder output.

#### Reading

[{"type":"text","text":"The input and positional embeddings enter six encoder blocks. Each encoder passes state to six decoder blocks, which use masked self-attention and encoder-decoder attention before linear projection and softmax."}]

#### Visualization

slide-type: diagram

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: The base Transformer uses six encoder and six decoder layers with 512-dimensional representations.
  locator: section 3.1
  display: footer
