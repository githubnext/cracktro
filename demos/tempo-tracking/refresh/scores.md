---
name: cracktro-refresh-scores
description: Check matched Table 1 cells in deck/scores.js and the closing counterexample in deck/transfer.js.
---

## Workflows mined

None. The measurements are published benchmark scores.

## 1. Slide

Only one of 33 main scores fell (`deck/scores.js`, `train` in table order and `pairs` in thousandths). The final
synthetic clock (`deck/transfer.js`) recalls the measured Ballroom exception.

## 2. Window & snapshot

Fixed ISMIR 2015 evaluation on six datasets, checked 2026-12-26.
Snapshot only: rerunning a contemporary tracker would change the comparison.

## 3. Sources

Krebs, Böck and Widmer (2015), [ISMIR proceedings](https://archives.ismir.net/ismir2015/paper/000239.pdf),
§3.2 p. 75, §4.2 pp. 76–77 and Table 1 with caption p. 77. PDF SHA-256:
`10530227d7692d448e62b94b010d27942c9286c989c77af09bcc8413ca2eee12`.

## 4. Queries

Read the rendered sixth PDF page, not extracted text. Compare original
to the next row within each dataset: RNN 20→82, GMM 18→35.
Columns in order: F, Cem, CMLt, AMLt, D, then DB-F where reported.
Recount directions and list non-increases in thousandths:

```sh
node <<'JS'
const groups = [
  ["Ballroom",[910,845,830,924,3469],[919,880,854,922,3552]],
  ["Hainsworth",[840,707,803,881,2268],[851,730,805,885,2337]],
  ["SMC",[529,415,428,567,1460],[540,430,460,613,1579]],
  ["Greek",[916,810,778,952,2420,777],[956,850,935,965,2625,812]],
  ["Indian",[799,684,613,845,1988,476],[850,737,703,942,2415,515]],
  ["Turkish",[861,679,694,840,1431,617],[877,689,732,877,1575,632]]
];
let up=0,total=0;
for (const [name,a,b] of groups) a.forEach((v,i) => {
  total++;
  if (b[i]>v) up++; else console.log(name,i+1,v,b[i]);
});
console.log(up,total);
JS
```

Expected: Ballroom column 4, 924→922; 32 of 33 rise. Separate Hainsworth
RNN 55 CMLt: 0.791 vs 0.803 original and 0.805 main. Read printed pluses
visually: Ballroom Cem, Greek CMLt, Indian F, Cem, AMLt and D only.
The caption specifies one-way ANOVA p < .05 versus the preceding row.

## 5. Update steps

Recheck the exact metric definitions, original and proposed columns, displayed
differences, marker text and auxiliary exclusion. Revise both slides, notes,
Reading, captions, math and dossiers together.

## 6. Validation

Run `node --check` on both scripts. Verify all four selected pairs and
the final held fork. Count 5, 5, 5, 6, 6, 6 spikes in dataset order. Only
Ballroom spike four points down. Height does not encode magnitude. Predict
either test with the keyboard or use Next; reveal the exact pair only then.
Subtract original thousandths from proposed and divide by ten for percentage
points: strict +2.4; flexible −0.2. Reset must hide the pair. Check that the
Greek significance mark identifies its original 0.778 baseline, not a signed
difference, and the extra Hainsworth run stays outside the plot.

## 7. Pitfalls

Dashes are unavailable, not zeros. No significance tally. Cells share
recordings. No isolated gate intervention, confidence intervals or reported
multiplicity adjustment. The synthetic clock is not a seventh dataset.

## Story

Canonical dossiers: [scores.json](../stories/scores.json) and
[transfer.json](../stories/transfer.json).
