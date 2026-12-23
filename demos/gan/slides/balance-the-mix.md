### When the mixes match, the judge can only guess. {#balance-the-mix}

#### Notes

illustrative

#### Summary

With equal real and generated source priors and fixed 50/50 data, an uneven 75/25 generator yields optimal real scores of 40% and 66.7%. Matching the data makes both scores 50%.

#### Keywords

GAN, Bayes best response, equal priors, discriminator, distribution, equilibrium, Theorem 1, Proposition 2

#### Captions

- Draw equally often from real and generated tickets. There’s extra fake ink in the A pan. Would you trust an A ticket more or less?
- Less: fake A tickets outnumber real ones. Take that surplus away and the two ticket types stop giving the judge any clue about their source.

#### Steps

- Answer the opening question by moving the generator from 75/25 to 50/50. The pans level, both optimal real scores become 50%, and the headline reveals the result.

#### Reading

[{"type":"text","text":"This synthetic example uses exact Bayes arithmetic, not neural-network training. Each pan holds a fixed real stack and a variable fake stack for its ticket type. The beam tips toward the larger combined stack; the exact optimal real scores are separate readouts, not encoded by the angle. The chance of drawing from each source is one half. For a category x, the equal priors cancel in Bayes' rule: the optimal real score D*(x) is the data share at x divided by the sum of the data share and the generator share at x (Equation 2, also the pointwise best response in Figure 1(b)). Data stays at A = 50% and B = 50%. The 75/25 generator gives A a real score of 50/(50+75) = 40% and B a real score of 50/(50+25) ≈ 66.7%. Changing the generator to 50/50 gives 50% for both. The keyboard-accessible range varies generated A from 0% to 100%; generated B is the remainder. Theorem 1 identifies equality of the distributions as the global optimum of the minimax criterion with an optimal D, and at equality D* is one half on the shared support (Figure 1(d)). Where both distributions assign no mass, the objective does not constrain D. Proposition 2 analyzes updates in distribution space with sufficient capacity, optimal discriminator responses, and improvement of the stated objective. It does not guarantee that finite neural networks or alternating parameter updates converge."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast, reveal
techniques: custom:ticket-balance-scale, custom:proportional-stacks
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

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 7b5b188329e5
rubric: 3
ranked: 2026-12-23
why: The stable claim and staged synthetic 40%/66.7% to 50% demonstration land. Equal source priors and no training are visible. The beam represents total tickets, not the within-pan real share; the slider and formula compete with the score change.
fix: Aligned dot plots: animate both real-score markers toward one shared 50% line, leaving the tickets as context. Title: Matching mixes makes either ticket a coin flip.
