# Attention is All You Need snapshot

## Source

- Primary: Vaswani et al., “Attention Is All You Need,” arXiv:1706.03762v7.
- Snapshot: 2026-12-22.
- Reported values: WMT 2014 newstest2014 BLEU from Table 2.

## Figures

| Use | Reported value | Locator |
|---|---:|---|
| Transformer big, English→German | 28.4 BLEU | Table 2 |
| Transformer big, English→French | 41.8 BLEU | Table 2 and abstract |
| Base model training | 100,000 steps / 12 hours | Section 5.1 |
| Big model training | 300,000 steps / 3.5 days | Section 5.1 |

Section 6 reports 41.0 BLEU for the English-to-French big model instead of
the 41.8 shown in Table 2 and the abstract; the slide discloses this conflict.

## Synthetic values

The attention matrices, route shapes, and architecture labels in this deck are
illustrative; they are not values measured by training or extracted from the paper.
