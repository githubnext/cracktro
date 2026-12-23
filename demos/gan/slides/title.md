### A convincing fake can still miss whole categories. {#title}

#### Summary

The paper *Generative Adversarial Nets* (Goodfellow et al., 2014) trains a generator against a learned discriminator. A generated diamond can pass as real while the generator misses the triangle and circle entirely.

#### Keywords

GAN, generator, discriminator, adversarial learning, Goodfellow, 2014

#### Captions

- If I hand you a convincing diamond, what does it tell you about the rest of the batch?
- Almost nothing. The judge learns to classify individual prints and supplies a training signal; checking that the batch covers the real variety is a separate job.

#### Steps

none

#### Reading

[{"type":"text","text":"The real batch contains triangle, diamond, and circle tickets. A run of generated diamonds can contain a convincing individual print (the judge's stamp) while the slots for the triangle and circle stay empty. The batches are conceptual, not a measured result. In Generative Adversarial Nets, the discriminator learns to distinguish real and generated samples, and its score supplies a training signal to the generator."}]

#### Visualization

slide-type: title
techniques: custom:negative-space-slots
composition: single
animation: custom:judge-impression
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
