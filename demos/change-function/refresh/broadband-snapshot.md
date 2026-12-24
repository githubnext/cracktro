---
name: cracktro-refresh-broadband-snapshot
description: Verify the historical broadband snapshot in the presentation.
---

## 1. Slide

`snapshot`: 33% of US adults had home broadband; 53% of home internet users had broadband.

## 2. Window & snapshot

Data delivery: snapshot. The survey was conducted in May 2005; the findings were published September 21, 2005. This is a fixed historical survey population, not a live statistic.

## 3. Sources

Pew Research Center, Findings, September 21, 2005: https://www.pewresearch.org/internet/2005/09/21/findings/

## 4. Queries

Read the source's May 2005 figures and denominators directly. Baseline: 33% of US adults; 53% of home internet users. This is not a calculation from one figure to the other.

## 5. Update steps

Correct the slide, notes, captions and this plan if the source is corrected; preserve the distinct populations and historical date.

## 6. Validation

Run `node --check demos/change-function/public/deck/snapshot.js`; preview the slide and inspect the labels and source link.

## 7. Pitfalls

Do not treat this cross-sectional snapshot as evidence of what caused adoption or as a current estimate.
