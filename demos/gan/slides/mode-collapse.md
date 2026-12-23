### Good samples can hide a missing mode {#mode-collapse}

#### Notes

illustrative

#### Summary

On the same half-circle, half-diamond target, a generator that makes only plausible circles misses half the target’s mass. A blind judge still scores 50%; an optimal judge scores 75% against that very same generator.

#### Keywords

GAN, mode collapse, diversity, missing mode, latent input, optimal discriminator, balanced classes, coverage

#### Captions

- Keep the same target: half circles, half diamonds. At first the generator matches it, so even the optimal judge is at chance.
- Now several different noise inputs all turn into circles. A blind judge guessing on balanced draws is still right half the time, but the generator has lost the entire diamond category.
- Keep that generator fixed. The optimal judge calls circles fake and diamonds real. That gets three quarters right. Realistic circles still leave half the target’s probability mass uncovered.

#### Steps

- Redirect the lower latent routes to circles; the generated mix becomes 100% circles and 0% diamonds, while a blind judge guesses for 50% accuracy.
- Hold the collapsed generator fixed and switch to the optimal judge: circle score 1/3, diamond score 1, and 75% hard-label accuracy.

#### Reading

[
  {"type":"text","text":"Synthetic example, not a result of a training run: the real target is 50% circles and 50% diamonds. With a matching generator, knowing the shape tells you nothing about the source, so even an optimal judge is at 50% accuracy when half the draws come from each source."},
  {"type":"text","text":"Section 6 of Goodfellow et al. (2014), arXiv:1406.2661v1, PDF page 7, warns about a loss of diversity when too many latent inputs map to the same output. Here different input vectors z produce the same circle shape. Circles can look exactly like real circles, but there are no generated diamonds, so a category carrying 50% of the target probability is missing. A deliberately blind judge that guesses the source equally often still gets 50% right."},
  {"type":"text","text":"Section 4.1, Proposition 1 (PDF page 4), gives the optimal discriminator for fixed G: real mass divided by real plus generated mass at the given output shape, with equal source priors. For circles this is 0.5 divided by 1.5, or 1/3; for diamonds it is 0.5 divided by 0.5, or 1. In four equal-probability portions of the balanced mixture, one is real circles, one is real diamonds, and two are generated circles. With a 1/2 cutoff the optimal judge calls all circles fake and all diamonds real, correctly classifying three of those four portions. The generator does not change between judge checks."}
]

#### Visualization

slide-type: diagram
analytical-intent: distribution, comparison
narrative-pattern: contrast
techniques: custom:latent-routing, flow-diagram
composition: sequential
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: goodfellow-2014
  role: supporting
  claim: The paper describes a failure mode in which too many latent inputs produce the same output, reducing diversity.
  locator: section 6
  note: PDF page 7. The two-shape distribution and accuracy calculations are illustrative, not paper measurements.
  display: footer
- ref: goodfellow-2014
  role: methodology
  claim: For fixed G the optimal discriminator returns the ratio of real mass to the sum of real and generated mass.
  locator: section 4.1
  note: Proposition 1, equation 2, PDF page 4.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: be925620ca76
review: fbb03ef0-d066-4721-8474-1cda6bf432cc
rubric: 3
ranked: 2026-12-23
why: The meaningful moving event is the routes converging and leaving a hollow diamond; the static judge comparison is supporting evidence, not the encoding of collapse itself. Narration distinguishes why a blind judge can stay at chance. The large 75% competes with the empty diamond.
fix: Contrast reveal: ‘Plausible circles can hide half the target.’ Keep the hollow diamond dominant and make the judge’s improvement a smaller follow-up readout.
