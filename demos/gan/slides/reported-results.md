### GAN ranks first on digits, second on faces {#reported-results}

#### Summary

GAN ranks first on real-valued MNIST and second behind Stacked CAE on the Toronto Face Database in the paper’s 2014 comparison. The ranks are based on Gaussian Parzen estimates fitted to generated samples, not the generator’s exact likelihood.

#### Keywords

GAN, MNIST, TFD, Deep GSN, Stacked CAE, Gaussian Parzen window, standard error, test log-likelihood

#### Captions

- Those selected samples looked plausible. How did the paper compare models on held-out data?
- They fit a smooth density to generated samples and scored held-out examples under it. By that estimate, GAN came first on the digits.
- The line drops to second on faces. Does that mean GAN failed to cover the variety of faces?
- Not necessarily. This score isn’t exact likelihood or a diagnosis. Next, we’ll separate missing variety from samples that are easy to tell apart.

#### Steps

- Reveal GAN first and Deep GSN second on MNIST, with means and standard errors across test examples.
- Trace GAN to second on faces, behind Stacked CAE, and reveal the separate TFD scale with standard errors across folds.

#### Reading

[
  {"type":"text","text":"Table 1 (Goodfellow et al., 2014, arXiv:1406.2661v1, PDF p. 6) reports Gaussian Parzen-window estimates of mean test log-likelihood. The authors fit a smoothed density to generated samples with a validation-selected bandwidth, then score held-out data under that density. This does not give the generator’s exact likelihood. The line connects GAN’s ranks among the listed models; it does not compare score magnitudes. The two interval plots use independent scales."},
  {"type":"table","caption":"Reported 2014 · Table 1 · Gaussian Parzen estimate of mean test log-likelihood (mean ± SEM)","columns":["Model","Real-valued MNIST (SEM across test examples)","TFD (SEM across folds)"],"rows":[["DBN","138 ±2","1909 ±66"],["Stacked CAE","121 ±1.6","2110 ±50"],["Deep GSN","214 ±1.1","1890 ±29"],["GAN","225 ±2","2057 ±26"]]},
  {"type":"text","text":"GAN ranks first on real-valued MNIST and second on TFD (Toronto Face Database). Whiskers extend one standard error of the mean (SEM) on either side. For TFD, the paper chose a bandwidth separately for each fold. The comparisons are not significance tests and do not establish a universal winner."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, reveal
techniques: custom:rank-slope, interval-plot
composition: juxtaposed
animation: progressive-reveal
devices: direct-labels, evidence-drill

#### Bibliography

- ref: goodfellow-2014
  role: data-source
  claim: Table 1 reports the four models’ Gaussian Parzen test estimates and the dataset-specific definitions of standard error.
  locator: table 1
  note: arXiv:1406.2661v1, PDF page 6; the estimation method is described in section 5.
  display: footer

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: aee58578f898
review: fbb03ef0-d066-4721-8474-1cda6bf432cc
rubric: 3
ranked: 2026-12-23
why: Across all six theme/step frames the rank slope is the large, single standout; the dense interval details sit below a separator and stay subordinate. The animated rank line is not a score line. Table 1, axes, SEM bases, method and limits are present; example and fold counts are not.
fix: Progressive reveal: ‘GAN leads on digits but trails Stacked CAE on faces.’ Keep the rank drop dominant and add only verified counts beside the SEM labels.
