---
title: "PrivBayes: Noise where the signal lives"
description: Watch a million-row table drown in privacy noise, then rebuild it from a few noisy low-dimensional marginals stitched together by a private Bayesian network.
category: Privacy
tags: PrivBayes, differential privacy, Bayesian network, synthetic data
deck: public
slides: slides.md
stories: stories
paper: on
url: https://githubnext.github.io/cracktro/demos/privbayes/
social-title: "PrivBayes: Noise where the signal lives"
social-description: Release private synthetic data by adding noise to small marginals of a Bayesian network, not to the full table.
social-image: https://githubnext.github.io/cracktro/demos/privbayes/og.png
social-image-alt: A huge grey grid dissolving into noise beside a small blue Bayesian network whose marginals stay readable.
audience: Software and data engineers comfortable with basic probability and tables of counts, but new to differential privacy and Bayesian networks.
imageGeneration: off
thumbnailGeneration: off
visualization: analytical
---

# PrivBayes: Noise where the signal lives

## Audience

Software and data engineers who know joint and conditional probability and can
read a contingency table. They have heard of differential privacy but have not
calibrated Laplace noise, and they have not built a Bayesian network. They want
to know when private synthetic data is usable and what to check in an
implementation.

## Creative direction

Transfer goal: given n, d and ε, a reader can predict whether PrivBayes will
keep the noise below the signal, which network degree k it picks, and why the
same budget would drown a full contingency table.

Bookend the talk with the paper's own example (one million rows, ten attributes
of twenty values). Open on the full table, whose average cell holds 10⁻⁷ rows
against noise of about 10. Close on the same table, binary-encoded into 50
attributes and modelled by the degree-6 network that Lemma 3 picks at θ = 4,
whose marginals hold thousands of rows per cell. Between the two,
factor a five-attribute network, split the privacy budget across the three
phases, compare the F and I score functions in the exponential mechanism,
choose k by θ-usefulness, then confront the published marginal and SVM results
and the third-party Python reimplementation.

## Contract

- Scope: short playable draft (Paper2Cracktro draft path), nine authored slides.
- Source: SIGMOD 2014 PDF from the second author's site, SHA-256
  `fbf67d7cafa8434c2d8b1846372afd5e1524c83ed5538a467de2749016dbb0f2`.
- Repository: `0hex7/Privbayes-Implementation` at `af171364aedd74021dcadb40d89db51d234de090`,
  a third-party reimplementation without a license. Read only; never executed.
- Evidence: reported values come from the paper's text, equations and tables.
  Curve values in Figures 4 and 5 are approximate readings of the plotted
  points and are labelled ≈. Every interactive example is synthetic or derived
  from the paper's formulas and is labelled as such.
- Playback: GitHub Pages over HTTPS through the shared gallery runtime.
- People: none. Images: no generated raster art; vector diagrams only.
- Rights: the paper is ACM copyright; no PDF crops are bundled. Figures are
  redrawn and cite the exact figure and page.
