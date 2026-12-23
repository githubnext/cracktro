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

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 669124faebe9
rubric: 3
ranked: 2026-12-23
why: Aligned real and generated slots and repeated stamped diamonds distinguish a convincing example from batch coverage. The dashed outlines and MISSING labels correctly distinguish absent shapes, although their glow competes with the stamped ticket.
fix: Negative space: leave the absent slots as plain cutouts and spotlight the stamped diamond. Title: One convincing fake tells you little about the batch.
