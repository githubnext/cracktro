### Two paths can’t establish global coverage. {#look-at-the-samples}

#### Notes

illustrative

#### Summary

The paper compares generated images to nearby training examples and shows two walks between MNIST latent inputs. These are local qualitative checks, not guarantees against memorization or missing modes.

#### Keywords

GAN, qualitative evaluation, nearest training neighbor, MNIST, Toronto Face Database, TFD, CIFAR-10, latent interpolation, memorization, mode coverage

#### Captions

- Here’s one schematic pair. In the paper, the same check appears for digits, faces, and two versions of CIFAR-10.
- The training tile is the closest example to this particular output. That tells us about one neighbor, not whether other outputs were memorized.
- The digit strips ask a different question: what happens between two inputs? Each stop runs the generator anew. Pull back to see why those strips can’t establish coverage.

#### Steps

- Pull back from Figure 3’s two straight input paths into a schematic latent field. The same paths stay visible; the field is not to scale.

#### Reading

[
  {"type":"text","text":"Figure 2 (Goodfellow et al., 2014, arXiv:1406.2661v1, PDF page 6) has four panels: (a) MNIST handwritten digits, (b) Toronto Face Database faces, (c) CIFAR-10 from a fully connected model, and (d) CIFAR-10 from a convolutional discriminator and an upsampling generator. The authors describe the generated images as random draws. For each row, the far-right cell is the training example nearest to the generated image immediately to its left. The deck illustrates that protocol with original symbols, not reproduced images or measured distances. Comparisons for the displayed examples cannot establish that the model never memorizes."},
  {"type":"text","text":"Figure 3 (PDF page 7) shows two strips of MNIST outputs from linear interpolation in z, the generator input rather than image space. For inputs z₀ and z₁, at any t between 0 and 1 form z(t) = (1 − t)z₀ + tz₁, then compute G(z(t)). This is not a weighted blend of two output images. The two paths and surrounding field are schematic and not to scale; neither the size nor the position of the paths is a measured quantity. A smooth local path is not a measurement of global coverage."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: overview-to-detail
techniques: custom:latent-field-pullback, custom:neighbor-pair
composition: juxtaposed
animation: staged-transition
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
