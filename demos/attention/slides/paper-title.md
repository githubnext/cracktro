### Attention Is All You Need {#paper-title}

#### Summary

Title slide for Vaswani et al., Attention Is All You Need (NIPS 2017, arXiv:1706.03762v7): a network built solely on attention, with no recurrence or convolutions, can transduce one sequence into another.

#### Keywords

attention is all you need, transformer, vaswani, shazeer, parmar, uszkoreit, jones, gomez, kaiser, polosukhin, google brain, google research, university of toronto, nips 2017, neurips, arxiv 1706.03762

#### Captions

- Attention Is All You Need, by Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser and Polosukhin, at NIPS 2017.
- Its claim: drop recurrence and convolutions, and let every word attend directly to every other word.

#### Reading

[{"type":"text","text":"Attention Is All You Need, by Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Łukasz Kaiser and Illia Polosukhin. Affiliations as printed: Google Brain (Vaswani, Shazeer, Kaiser), Google Research (Parmar, Uszkoreit, Jones) and University of Toronto (Gomez); no affiliation is printed for Polosukhin. All eight are marked as equal contributors, listed in random order; Gomez's work was performed while at Google Brain and Polosukhin's while at Google Research. Published at the 31st Conference on Neural Information Processing Systems (NIPS 2017), Long Beach, CA, USA; this deck follows arXiv:1706.03762v7. The paper names its code at github.com/tensorflow/tensor2tensor. The visual fans links from each title word, as a query, to every title word as a key; link thickness is illustrative, not attention weights reported by the paper."}]

#### Visualization

slide-type: title
techniques: custom:query-key-fan
composition: custom:text-beside-figure
animation: progressive-reveal
devices: direct-labels

#### Bibliography

- ref: transformer-paper
  role: supporting
  claim: Title, authors, affiliations, venue and arXiv identifier of Attention Is All You Need.
  locator: page 1
  display: footer
- ref: transformer-paper
  role: supporting
  claim: The code used to train and evaluate the models is available at github.com/tensorflow/tensor2tensor.
  locator: section 7
  display: footer
