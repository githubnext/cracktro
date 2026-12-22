# Evidence snapshot: the original GAN paper

**Source:** Goodfellow et al., *Generative Adversarial Nets*,
[arXiv:1406.2661v1](https://arxiv.org/pdf/1406.2661v1), Figure 1 (p. 3),
Algorithm 1 (p. 4), Table 1 and Figure 2 (p. 6), Figure 3 and Table 2 (p. 7).
**Snapshot:** 2026-12-22. **PDF SHA-256:**
`ff5819e3a7b713c3bd3107b7de3d51fe0a347aa5d8444f0efdcf2345ef0a8b63`.

## Reported estimates

Transcribed from Table 1. These are mean test log-likelihoods under a
Gaussian Parzen density fitted to generated samples, not exact likelihoods
under the generator.

| Model | Real-valued MNIST (mean ± SEM) | Toronto Face Database (mean ± SEM) |
|---|---:|---:|
| DBN | 138 ± 2 | 1909 ± 66 |
| Stacked CAE | 121 ± 1.6 | 2110 ± 50 |
| Deep GSN | 214 ± 1.1 | 1890 ± 29 |
| Adversarial nets | 225 ± 2 | 2057 ± 26 |

MNIST SEM uses test examples; TFD SEM uses folds and a validation-selected
bandwidth for each fold. These are not confidence intervals or training-run
standard deviations. CIFAR-10 is qualitative only in this paper. No model or
metric was rerun for this deck. The paper warns about variance and behavior in
high dimensions; [Theis et al., arXiv:1511.01844v3, §3.5](https://arxiv.org/pdf/1511.01844v3#page=7)
give a later example where Parzen scores rank a centroid sampler above a
sampler that draws from the MNIST training set.

## Refresh

Keep the paper edition pinned. Download its PDF from arXiv, compare its
SHA-256, then check Table 1 and its caption visually on p. 6. Do not silently
substitute counts from a later training run. If intentionally changing the
edition, check the dataset splits, metric and standard errors before updating
the plot, Reading, bibliography and this snapshot together. Figure 2's nearest
neighbors and Figure 3's interpolation paths are qualitative, not counts.
