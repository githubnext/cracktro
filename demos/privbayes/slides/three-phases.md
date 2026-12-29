### Pay twice for the model, then every row is free {#three-phases}

#### Notes

illustrative

#### Summary

PrivBayes spends ε/2 learning a Bayesian network and ε/2 adding Laplace noise to its low-dimensional marginals; sampling synthetic rows from the noisy conditionals reads no data and costs no privacy.

#### Keywords

privacy budget, composition, Laplace mechanism, noisy marginals, ancestral sampling, post-processing, synthetic data

#### Captions

- Picture a fuel tank of privacy. Choosing each arrow of the network burns a sixth of it, and the first arrow is already in.
- Two more choices finish the network, and the tank is down to half.
- The second half buys blur, so each bar drifts a little from the truth.
- Now the line is dry and the original records are sealed off, yet fresh rows keep flowing. They come from the blurred model, never from the people.

#### Steps

- Phase 1 ends: two more ε/6 picks draw A → C, B → C, then A → D, C → D, and the tank drops to its half-way mark.
- Phase 2: the fuel flows on to the noise stage and the tank empties while noisy bars rise beside the dashed true shares.
- Phase 3: the fuel line runs dry at a shut valve and the data tap closes, yet the sampler keeps pumping rows; reads of real data stay 0.

#### Reading

[
  {
   "type": "text",
   "text": "PrivBayes runs in three phases (PDF pp. 4–5, §3). Phase 1 learns a k-degree Bayesian network with d − 1 exponential-mechanism picks; the scale Δ = 2(d − 1)S/ε (PDF p. 6, §4.2) means each pick spends ε/(2(d − 1)), ε/2 in total. Phase 2 adds Laplace noise of scale 4(d − k)/(nε) to each (k+1)-attribute joint distribution, clips negative values and renormalizes (Algorithm 1). Phase 3 samples synthetic rows attribute by attribute from the noisy conditionals. Only phases 1 and 2 read the data, so the whole method is ε-differentially private (Theorem 1)."
  },
  {
   "type": "table",
   "caption": "Privacy cost by phase",
   "columns": [
    "Phase",
    "Mechanism",
    "Cost"
   ],
   "rows": [
    [
     "1 · learn network",
     "exponential mechanism, d − 1 picks",
     "ε/2"
    ],
    [
     "2 · noisy marginals",
     "Laplace mechanism",
     "ε/2"
    ],
    [
     "3 · sample rows",
     "no data access",
     "0"
    ]
   ]
  },
  {
   "type": "text",
   "text": "The simulation uses the paper’s Example 1 network over four binary attributes: A; B given A; C given A and B; D given A and C. Synthetic true marginals for 200 rows receive seeded Laplace noise at ε = 1, giving a scale of 0.04. The slide is one metered pipeline: an ε tank pays ε/6 for each of the three edge picks (d = 4), then ε/2 for the noisy marginals, after which the fuel line is dry, the valve is shut and the real-data tap is closed. Phase 3 then samples 600 rows from the noisy conditionals; the share of each combination among the sampled rows, shown as dots on both Pr*[A, B, C] and Pr*[A, C, D], converges to the noisy marginal, not to the true one. Reads of the real data during sampling: 0. All numbers are synthetic."
  }
]

#### Visualization

slide-type: data
analytical-intent: flow, distribution
narrative-pattern: journey, transformation
techniques: flow-diagram, bar-chart, network-graph, custom:metered-pipeline, custom:live-simulation
composition: sequential
animation: staged-transition
devices: reference-line, direct-labels, highlight

#### Bibliography

- ref: privbayes-2014
  role: supporting
  claim: PrivBayes spends ε/2 on network learning (ε/(2(d − 1)) per exponential-mechanism pick) and ε/2 on Laplace-noised marginals of scale 4(d − k)/(nε); sampling from the noisy conditionals needs no data access, so the method is ε-differentially private.
  locator: pages 4-6
  note: Section 3 and Algorithm 1 on PDF p. 4; per-pick budget from the exponential-mechanism scale in section 4.2 on PDF p. 6; Example 1, data synthesis and Theorem 1 on PDF p. 5. The simulated counts and rows are synthetic.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 5e25bdc34b93
rubric: 3
ranked: 2026-12-29
why: Adjudicated: metered pipeline maps budget to fuel truthfully (H); final frame is busy, captured in focus 2 (G).
fix: visual-language.md metered pipeline: fade phases 1-2 to grey at the last step so only the dry valve, '0 reads of real data' and the flowing synthetic rows stay lit; drop the dot layer from the marginal bars; keep the title. / data-stories.md metered pipeline: dim finished phases each step so only the active phase and tank are saturated; keep 'Pay twice for the model, then every row is free'.
