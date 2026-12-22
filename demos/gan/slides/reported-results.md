### The GAN’s lead didn’t carry over {#reported-results}

#### Summary

In the paper’s 2014 comparison, GAN has the higher reported mean on MNIST, while Stacked CAE has the higher reported mean on TFD; these are Gaussian Parzen estimates, not exact likelihoods.

#### Keywords

GAN, MNIST, TFD, Deep GSN, Stacked CAE, Gaussian Parzen window, standard error, test log-likelihood

#### Captions

- How did GAN compare with the strongest alternative listed for each dataset?
- On MNIST, GAN had the higher reported mean: 225 versus 214 for Deep GSN. The whiskers show one standard error across test examples.
- On the face dataset, the ordering flipped: Stacked CAE had the higher reported mean, 2110 versus 2057 for GAN. Here the standard errors are across folds. These are Parzen estimates, not exact likelihoods, significance tests, or proof of state of the art.

#### Steps

- Draw the MNIST means and uncertainty whiskers for GAN and Deep GSN on the MNIST scale.
- Draw the TFD means and uncertainty whiskers for GAN and Stacked CAE on the independent TFD scale; retain both comparisons and the estimation caveat.

#### Reading

[
  {"type":"text","text":"Table 1 (Goodfellow et al., 2014, arXiv:1406.2661v1, PDF p. 6) reports Gaussian Parzen-window estimates of mean test log-likelihood. This method fits a smoothed density to generated samples and evaluates it on test data; it does not give the generator’s exact likelihood. The slide compares GAN with the highest reported non-GAN mean separately for each dataset. Compare positions only within the same dataset: the two panels have independent scales."},
  {"type":"table","caption":"Reported 2014 · Table 1 · Gaussian Parzen estimate of mean test log-likelihood (mean ± SEM)","columns":["Model","Real-valued MNIST (SEM across test examples)","TFD (SEM across folds)"],"rows":[["DBN","138 ±2","1909 ±66"],["Stacked CAE","121 ±1.6","2110 ±50"],["Deep GSN","214 ±1.1","1890 ±29"],["GAN","225 ±2","2057 ±26"]]},
  {"type":"text","text":"MNIST: GAN ranks above Deep GSN by reported mean. TFD (Toronto Face Database): Stacked CAE ranks above GAN by reported mean. Whiskers extend one standard error of the mean (SEM) on either side; they are not a significance test, and the comparisons do not prove state of the art."}
]

#### Visualization

slide-type: data
analytical-intent: comparison, uncertainty
narrative-pattern: contrast, reveal
techniques: interval-plot, small-multiples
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
