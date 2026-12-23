### Generative Adversarial Nets {#title}

#### Summary

Convincing prints can miss whole categories. A discriminator learns to tell real data from generated samples and supplies the generator’s training signal, but a realistic sample does not guarantee coverage.

#### Keywords

GAN, generator, discriminator, adversarial learning, Goodfellow, 2014

#### Captions

- Imagine inspecting two batches of prints. One has variety; the other keeps producing a convincing copy of one kind.
- A classifier learns what to look for and gives the generator a training signal. The question is whether the generator learns the whole mix, not just how to make a convincing print.

#### Steps

none

#### Reading

[{"type":"text","text":"Two labeled feeds bring tickets into a single inspection press. The real tickets carry three different stamps; the generator repeats just the diamond. Each generated print looks like one kind of real print, but the batch is missing the other kinds. This is a conceptual illustration, not a measured result. The reticle lining up with a stamp stands for a discriminator learning what to look for. The return arrow shows its score giving the generator a training signal. The talk follows the 2014 arXiv version of Generative Adversarial Nets."}]

#### Visualization

slide-type: title
techniques: flow-diagram
composition: sequential
animation: custom:reticle-calibration
devices: direct-labels

#### Bibliography

- ref: goodfellow-2014
  role: supporting
  claim: Adversarial training couples a generator with a learned classifier that distinguishes real samples from generated samples.
  locator: abstract
  display: footer

#### Rank

total: 73.7
scores: thesis 2, arc 3, focus 2, encoding 2, evidence -, voice 2, memorability 2
fingerprint: 09ea3cf72e4e
rubric: 3
ranked: 2026-12-23
why: Thesis: heading is the paper name; the finding lives only in the subtitle, and the judge machine's many mono labels dilute focus.
fix: Title-scene archetype with an extreme-contrast hero: one conveyor floods the judge with identical diamonds while empty triangle/circle slots glow; title 'A convincing fake can still miss whole categories.'
