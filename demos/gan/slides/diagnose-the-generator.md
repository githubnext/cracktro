### A chance score can’t diagnose the generator {#diagnose-the-generator}

#### Notes

illustrative

#### Summary

In a synthetic telemetry exercise, check whether fresh GAN samples cover real regimes independently of testing whether a fresh discriminator can distinguish the two sources.

#### Keywords

coverage, telemetry, mode collapse, fresh discriminator, held-out data, forward-pass sampling, likelihood

#### Captions

- Real telemetry has steady runs and bursts. This generator makes plausible bursts but no steady runs in the examples shown, and its weak discriminator scores near chance on a balanced test. What would you check first?
- Count regimes without using the judge. Use the same steady-versus-bursty rule on lots of fresh output and held-out real traces. If steady runs keep missing from the generated batch, you have evidence of a coverage problem.
- To probe the judge separately, train a new discriminator, then test on another balanced set it has never seen. Reliably above chance suggests the old judge missed a difference. Chance again doesn’t prove the generator has coverage.
- A forward pass gives you a sample, without a Markov chain. It doesn’t tell you which modes you’re missing, or provide an explicit likelihood. Coordinating the two networks matters; the theory doesn’t guarantee practical convergence.

#### Steps

- Compare regime coverage on fresh G samples and held-out real data using an independent labeling rule; highlight the missing steady traces.
- Keep that coverage gap in view while revealing a separately trained discriminator and its own balanced holdout.
- Leave the diagnostic examples visible and distinguish sampling, coverage, and likelihood in the take-home strip.

#### Reading

[
  {"type":"text","text":"Original synthetic transfer exercise: real telemetry includes steady and bursty runs. G emits plausible bursts, but there are no steady runs among the example outputs. Its weak training discriminator scores near 50% accuracy on a balanced real-versus-generated test. That accuracy alone does not distinguish an inadequate judge from similar sample distributions."},
  {"type":"text","text":"First check coverage without D. Define steady versus bursty with a fixed rule, such as a minimum spike amplitude and duration. Apply it to many fresh outputs from the frozen generator and to held-out real runs, and compare the regime frequencies. A persistent shortage of steady runs is evidence of low diversity even if the judge is at chance; a few traces by themselves are not enough."},
  {"type":"text","text":"Separately, train a fresh discriminator to classify real versus generated traces using data not used for its evaluation. Score it on a new balanced holdout of real and generated samples. Reliable above-chance accuracy suggests the old judge missed a difference; it does not by itself identify the missing regime. Chance again is inconclusive, and weak discrimination and low diversity can coexist. This is a proposed diagnostic, not a result from the paper or a trained demo."},
  {"type":"text","text":"Sampling asks how to draw another example: draw new noise and run a forward pass, without a Markov chain. Coverage asks whether those samples represent the relevant real regimes. Likelihood asks what density the model assigns to an observation; the original GAN does not represent that density explicitly. Goodfellow et al. (2014), §6 and Table 2, emphasize the need to coordinate D and G during training. The convergence result in §4.2 is conditional, not a guarantee for finite neural network training."}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast, reveal
techniques: sparkline, illustration
composition: panels, sequential
animation: staged-transition
devices: direct-labels, predict-reveal

#### Bibliography

- ref: goodfellow-2014
  role: supporting
  claim: Section 6 contrasts sampling without Markov chains with no explicit generator density and the need to coordinate D and G.
  locator: section 6
  note: arXiv:1406.2661v1, PDF page 7; the transfer exercise is synthetic.
  display: footer
- ref: goodfellow-2014
  role: supporting
  claim: Table 2 distinguishes sampling, density evaluation, and training; ease of sampling does not supply an explicit likelihood.
  locator: table 2
  note: PDF page 7.
  display: footer
- ref: goodfellow-2014
  role: counterpoint
  claim: The assumptions of the convergence result do not provide a practical guarantee for finite neural network training.
  locator: section 4.2
  note: Proposition 2 and its practical qualification, PDF page 5.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: a3ef04843a4d
review: fbb03ef0-d066-4721-8474-1cda6bf432cc
rubric: 3
ranked: 2026-12-23
why: The visible ‘check this gap’ and ‘train a fresh D’ are two separate actions, and the final strip explicitly separates sampling, coverage and likelihood. Equal-scale traces and a hatched absence carry the main finding through moving reveals; the oversize 50% still competes with the gap.
fix: Aligned small multiples: ‘Check coverage before trusting a chance score.’ Make the missing steady channel the hero and shrink the old discriminator score.
