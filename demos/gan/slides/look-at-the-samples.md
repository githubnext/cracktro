### Two paths leave the rest of the map unseen. {#look-at-the-samples}

#### Summary

Figure 3 draws new MNIST outputs along two straight paths between generator inputs. Smooth changes along those paths cannot establish coverage elsewhere. Figure 2’s nearest-neighbor comparison is a separate local check, not a guarantee against memorization.

#### Keywords

GAN, qualitative evaluation, nearest training neighbor, MNIST, Toronto Face Database, TFD, CIFAR-10, latent interpolation, memorization, mode coverage

#### Captions

- Follow a lit path: if two inputs make recognizable digits, what happens at the stops in between?
- Each stop mixes inputs and runs the generator again. That makes a smooth change interesting, but only for the inputs you tried.
- Pull back and ask what a third path would show. Neither strip tells you what you’d find away from its route.

#### Steps

- Pull back from the two lit input paths. Their sample stops stay in place on the schematic map; the surrounding inputs were not probed by the paths.

#### Reading

[
  {"type":"text","text":"Figure 3 (Goodfellow et al., 2014, arXiv:1406.2661v1, PDF page 7) shows two strips of MNIST outputs from linear interpolation in z, the generator input rather than image space. For inputs z₀ and z₁, at any t between 0 and 1 form z(t) = (1 − t)z₀ + tz₁, then compute G(z(t)). The lit stops illustrate that computation; the drawn digits are not paper images. The path lengths, positions, surrounding contours, and number of drawn stops are illustrative, not measurements. Unprobed does not mean the generator fails there; it means these paths cannot tell us."},
  {"type":"text","text":"In the separate Figure 2 check (PDF page 6), the rightmost tile in each row is the training example nearest to the generated image just to its left. The four settings are MNIST, Toronto Face Database, and two versions of CIFAR-10. This comparison checks the displayed examples for resemblance, not whether the model ever memorizes."}
]

#### Visualization

slide-type: diagram
analytical-intent: comparison, flow
narrative-pattern: reveal
techniques: custom:flashlight-transects, custom:latent-field-pullback
composition: single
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

total: 69.7
scores: thesis 3, arc 2, focus 1, encoding 2, evidence 3, voice 2, memorability 1
fingerprint: 7951b5e40e69
rubric: 3
ranked: 2026-12-23
why: Weakest: focus/memorability — two juxtaposed panels (memorization pair vs latent paths) compete, and the pull-back lands on two tiny lines in an empty dotted grid that shows no missing outputs.
fix: slide-patterns.md zoom-out reveal on one canvas: pull back from the two interpolation strips to a latent map with shaded unvisited regions labelled as unknown outputs, move the nearest-neighbor pair to its own beat; title 'Two walks through latent space leave most of the map unseen.'
