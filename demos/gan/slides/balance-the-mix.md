### Match the mixes and both scores land at 50%. {#balance-the-mix}

#### Notes

illustrative

#### Summary

With equal real and generated source priors and fixed 50/50 data, an uneven 75/25 generator yields optimal real scores of 40% and 66.7%. Matching the data makes both scores 50%.

#### Keywords

GAN, Bayes best response, equal priors, discriminator, distribution, equilibrium, Theorem 1, Proposition 2

#### Captions

- Draw equally often from real and generated tickets. In the real data, A and B occur equally often, but the generator overprints A.
- An A ticket is then more likely to have come from the generator. For B it’s the other way around. Watch the two scores when we remove that imbalance.
- The marks line up. On the shared support, the category no longer tells the optimal judge which stream a ticket came from.

#### Steps

- Move the generator from 75/25 to 50/50; the square and diamond slide toward the same 50% line on a shared optimal-real-score ruler.

#### Reading

[{"type":"text","text":"This synthetic example uses exact Bayes arithmetic, not neural-network training. The chance of drawing from each source is one half. For a category x, the equal priors cancel in Bayes' rule: the optimal real score D*(x) is the data share at x divided by the sum of the data share and the generator share at x (Equation 2, also the pointwise best response in Figure 1(b)). Data stays at A = 50% and B = 50%. The 75/25 generator gives A a real score of 50/(50+75) = 40% and B a real score of 50/(50+25) ≈ 66.7%. Changing the generator to 50/50 gives 50% for both. The keyboard-accessible range varies generated A from 0% to 100%; generated B is the remainder. Theorem 1 identifies equality of the distributions as the global optimum of the minimax criterion with an optimal D, and at equality D* is one half on the shared support (Figure 1(d)). Where both distributions assign no mass, the objective does not constrain D. Proposition 2 analyzes updates in distribution space with sufficient capacity, optimal discriminator responses, and improvement of the stated objective. It does not guarantee that finite neural networks or alternating parameter updates converge."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast, reveal
techniques: custom:aligned-score-ruler
composition: single
animation: staged-transition
devices: direct-labels

#### Bibliography

- ref: goodfellow-2014
  role: supporting
  claim: The optimal discriminator score is the data density divided by the sum of data and generator densities wherever their sum is positive.
  locator: section 4.1
  display: footer
- ref: goodfellow-2014
  role: supporting
  claim: The global optimum is distributional equality; the convergence argument assumes optimal discriminator responses and improving updates in distribution space.
  locator: pages 4–5
  display: footer

#### Rank

total: 79
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 1
fingerprint: 553d4e24cff3
rubric: 3
ranked: 2026-12-23
why: Memorability: two dots sliding onto a dashed line in a ruler chart is polished but predictable; swap labels and it fits any comparison slide.
fix: visual-language 'balance scale' technique: two pans of A/B tickets tilt as the generator overprints A, then level as the mix matches and the judge's needle freezes at ½; title 'When the fake mix matches the real one, the judge can only guess.'
