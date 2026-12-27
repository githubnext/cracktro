---
name: cracktro-refresh-cost
description: Recompute the two Viterbi budgets in deck/cost.js from the pinned paper.
---

## Workflows mined

None. Published graph counts, not repository activity.

## 1. Slide

More tempos, fewer moves to check (`deck/cost.js`, `budget`, `rows`).

## 2. Window & snapshot

Fixed 2015 model configurations, checked 2026-12-26. Snapshot only:
a live benchmark would not measure the paper’s graphs.

## 3. Sources

Krebs, Böck and Widmer (2015), [ISMIR proceedings](https://archives.ismir.net/ismir2015/paper/000239.pdf),
§2.4 pp. 74–75, Table 1 and §4.2 p. 77. PDF SHA-256:
`10530227d7692d448e62b94b010d27942c9286c989c77af09bcc8413ca2eee12`.

## 4. Queries

Visually compare the original and immediately following proposed rows
in each tracker block. Read tempos, states and transitions in that order.
Exclude the 55-tempo variant. Regenerate ID and move totals:

```sh
node -e 'for (const [n,s,e] of [[20,11520,33280],[82,5617,8343],[18,133200,376800],[35,26716,41708]]) for (const k of [100,200]) console.log(n,k,s*k,e*k)'
```

| Tempos | IDs at 100 | Moves at 100 | IDs at 200 | Moves at 200 |
|---:|---:|---:|---:|---:|
|20|1152000|3328000|2304000|6656000|
|82|561700|834300|1123400|1668600|
|18|13320000|37680000|26640000|75360000|
|35|2671600|4170800|5343200|8341600|

## 5. Update steps

Update the source pin, `rows`, labels, panel, notes, Reading and story together.

## 6. Validation

Run `node --check demos/tempo-tracking/deck/cost.js`. Compare all four settings
with the table. Divide original by proposed transitions and round to choose
the strip count (4 or 9). Each full strip represents the original 200-frame
checks divided by that count. Keep fractional fills: the proposed beat graph
uses slightly more than one strip at 200 frames, the bar graph slightly less.
Check that all fills halve on return to 100 frames and the scale stays fixed.

## 7. Pitfalls

States and edges are not bytes or elapsed time. Do not infer the number of
unpruned transitions from the theoretical rule. Exclude feature and observation costs.

## Story

Canonical dossier: [cost.json](../stories/cost.json).
