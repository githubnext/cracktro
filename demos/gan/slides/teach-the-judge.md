### Teach the judge, then the press {#teach-the-judge}

#### Summary

Give D one or more updates to classify real and generated samples with G held fixed. Then use the gradient through fixed D to update G once, toward outputs D is more likely to call real. Repeat both turns. After training, G alone turns fresh noise into samples.

#### Keywords

GAN, discriminator, generator, alternating optimization, gradients, non-saturating loss, sampling, Algorithm 1

#### Captions

- On the judge's turn, train it with examples from both sources. The generator makes the fake batch but does not change its weights.
- Swap roles. Follow the judge's gradient back to the generator so its outputs look more real to the fixed judge. Repeat the two turns over training.
- After training, draw new noise and run the generator forward. You no longer need the judge to make samples.

#### Steps

- Keep D fixed and backpropagate through its input to update G only.
- After training, draw fresh noise and make a batch in one forward pass through G, with no discriminator.

#### Reading

[{"type":"text","text":"Algorithm 1 alternates one or more discriminator updates with a generator update. In the D phase, a fixed G maps fresh noise z to generated samples, and D learns binary classification on those samples and real data. In the G phase, D is evaluated on generated samples. Its derivative with respect to the sample is chained back through G; only G's weights change. Figure 1(b) sketches D learning to distinguish the sources, and Figure 1(c) sketches how its gradients guide G's update. In the original minimax game, G minimizes the expected log(1 − D(G(z))). Early in training, D can easily reject poor samples and this loss can give G very little gradient. The paper suggests instead maximizing the expected log D(G(z)) (equivalently minimizing its negative). This non-saturating objective gives a stronger early signal and has the same intended fixed point, but is a different objective with different gradients. After training, draw new z and run G forward once for each sample or batch; neither D nor an iterative sampling chain is needed."}]

#### Visualization

slide-type: diagram
techniques: flow-diagram, swimlane
composition: sequential
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: goodfellow-2014
  role: methodology
  claim: The training procedure alternates classification updates to D and updates to G that differentiate through D.
  locator: pages 3–4
  display: footer
- ref: goodfellow-2014
  role: supporting
  claim: The non-saturating alternative provides stronger early gradients, and generating samples after training requires only a forward pass through G.
  locator: section 3
  display: footer

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 5d5e849a83dd
review: fbb03ef0-d066-4721-8474-1cda6bf432cc
rubric: 3
ranked: 2026-12-23
why: The two moving transitions explain alternate updates and then sampling with G alone. When G updates, the large illuminated fixed D competes with the much smaller dashed return path, so focus is not top-tier. Update counts are an Algorithm 1 procedure, not empirical observations.
fix: Focus-and-context swimlane: ‘Alternate updates, then sample with G alone.’ Dim the fixed network and make the live gradient the focal mark.
