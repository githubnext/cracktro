### Generative Adversarial Nets {#title}

#### Summary

What if the judge is also learning? A generator produces samples, and a discriminator learns to tell those samples from real data.

#### Keywords

GAN, generator, discriminator, adversarial learning, Goodfellow, 2014

#### Captions

- What if the judge is also learning?
- One stream comes from real data and the other comes from a generator. A single classifier learns to tell them apart.

#### Steps

none

#### Reading

[{"type":"text","text":"Mint tickets with circular marks represent real data. Coral tickets with diamond marks represent samples from the generator. Both feed a single gold inspection press: the discriminator, a learned binary classifier. Its score gives the generator a training signal. The ticket colors and marks identify the streams for this diagram; the real discriminator receives the samples themselves, not these origin marks. The talk follows the 2014 arXiv version of Generative Adversarial Nets."}]

#### Visualization

slide-type: title
techniques: flow-diagram
composition: sequential
animation: custom:ticket-feed
devices: direct-labels

#### Bibliography

- ref: goodfellow-2014
  role: supporting
  claim: Adversarial training couples a generator with a learned classifier that distinguishes real samples from generated samples.
  locator: abstract
  display: footer
