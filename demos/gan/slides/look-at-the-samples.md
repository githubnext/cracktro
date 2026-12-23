### What do the samples actually show? {#look-at-the-samples}

#### Notes

illustrative

#### Summary

The paper compares generated images to nearby training examples and shows two walks between MNIST latent inputs. These are local qualitative checks, not guarantees against memorization or missing modes.

#### Keywords

GAN, qualitative evaluation, nearest training neighbor, MNIST, Toronto Face Database, TFD, CIFAR-10, latent interpolation, memorization, mode coverage

#### Captions

- Figure 2 shows generated digits, faces, and two versions of CIFAR-10: fully connected, then a convolutional judge with an upsampling generator. The tiles here show the protocol, not the paper’s images.
- In each panel, look at the rightmost column. That’s the nearest training example to the generated sample immediately to its left. Those comparisons alone don’t rule out memorization.
- For Figure 3, mix two noise inputs, not two pictures. Run the generator at each point between the inputs. The authors show two digit strips; two paths don’t tell us which parts of the whole distribution the generator covers.

#### Steps

- Highlight the same nearest-neighbor comparison in all four Figure 2 panels, from the last generated sample to the training example at the far right.
- Move along a straight line between two latent inputs in each Figure 3 strip and reveal freshly generated intermediate outputs, not blends of the endpoint pixels.

#### Reading

[
  {"type":"text","text":"Figure 2 (Goodfellow et al., 2014, arXiv:1406.2661v1, PDF page 6) has four panels: (a) MNIST handwritten digits, (b) Toronto Face Database faces, (c) CIFAR-10 from a fully connected model, and (d) CIFAR-10 from a convolutional discriminator and an upsampling generator. The authors describe the generated images as random draws. For each row, the far-right cell is the training example nearest to the generated image immediately to its left. The deck illustrates that protocol with original symbols, not reproduced images or measured distances. Comparisons for the displayed examples cannot establish that the model never memorizes."},
  {"type":"text","text":"Figure 3 (PDF page 7) shows two strips of MNIST outputs from linear interpolation in z, the generator input rather than image space. For inputs z₀ and z₁, at any t between 0 and 1 form z(t) = (1 − t)z₀ + tz₁, then compute G(z(t)). This is not a weighted blend of two output images. The original schematic marks show how to read the two strips; they are not generated digits or a rerun of an experiment. A smooth local path is not a measurement of global coverage."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: overview-to-detail
techniques: small-multiples, custom:latent-contact-sheet
composition: juxtaposed
animation: progressive-reveal, playhead
devices: direct-labels, evidence-drill

#### Bibliography

- ref: goodfellow-2014
  role: methodology
  claim: Figure 2 shows four settings and displays each training neighbor directly to the right of the compared generated sample.
  locator: figure 2
  note: Section 5, PDF page 6. The paper’s visual comparison is not a general test of nonmemorization.
  display: footer
- ref: goodfellow-2014
  role: methodology
  claim: Figure 3 shows two digit strips from linear interpolation in the generator’s latent input.
  locator: figure 3
  note: Section 5, PDF page 7. These paths do not measure global coverage.
  display: footer

#### Rank

total: 77.3
scores: thesis 2, arc 2, focus 2, encoding 3, evidence 3, voice 3, memorability 1
fingerprint: 55ddf4adb8d3
review: fbb03ef0-d066-4721-8474-1cda6bf432cc
rubric: 3
ranked: 2026-12-23
why: The question title delays the clear, visible bottom-line assertion. Separate panels and sequential reveals keep pairings and ordered paths comprehensible, though they compete at hold. Both moving reveals carry their respective protocols; the finished grid offers no strong silhouette for the unmeasured global coverage.
fix: Overview-to-detail: ‘Sample checks reveal local behavior, not global coverage.’ Reveal one sample/training pair, then zoom out from two short paths into a mostly untested latent field.
