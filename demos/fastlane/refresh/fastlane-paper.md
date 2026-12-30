# FastLane paper: source snapshot and evidence map

The deck will cite Philip, Bhagwan, Kumar, Maddila and Nagappan,
[“FastLane: Test Minimization for Rapidly Deployed Large-scale Online Services”](https://doi.org/10.1109/ICSE.2019.00054),
ICSE 2019, pp. 408–418 ([dblp](https://dblp.org/rec/conf/icse/PhilipBKMN19)).

The [author-hosted snapshot](https://www.microsoft.com/en-us/research/wp-content/uploads/2018/12/PID5783051.pdf)
was downloaded on 2026-12-30 and has SHA-256
`1f29263afb7dbdce91c53db0887395e2ae35d6c9b31006725a27b3e80cf65fb0`.
It is an IEEE PDF eXpress–certified camera-ready copy with 11 page objects.
Locators below are PDF pages; the mapping to printed pages has not been
verified. The PDF, its figures and its prose are not bundled: `source/` is a
gitignored local working copy. All deck artwork must be original.

## Section map

| PDF page | Content |
|---|---|
| 1 | Abstract; §I Introduction |
| 2 | §II Overview: O365 context, problem statement, Table I |
| 3–4 | §III Algorithm: data, commit risk prediction (CommRisk), test outcome correlation (TestCorr), runtime-based outcome prediction (RunPred); Table II |
| 5 | §IV System design; §V Implementation |
| 6–8 | §VI Evaluation: data setup (Table III), per-model results (Figs. 1–3, Tables IV–VI) |
| 8–9 | §VI-E Overall gains (Tables VII–VIII); §VII Threats to validity; §VIII Related work |
| 10 | Related work (cont.); §IX Conclusion |

## Headline evidence (to verify in page renders before use)

| Claim | Locator | Scope |
|---|---|---|
| Combined models save 18.04% of test time at 99.99% overall outcome accuracy | p. 1 abstract; p. 8 §VI-E; p. 9 Table VIII | One O365 email and collaboration service; the paper's own evaluation, not a replication |
| Alone, CommRisk saves 8.63%, TestCorr 10.38% and RunPred 1.57% of test time | p. 9 Table VIII | Same dataset; the savings overlap, so they are not additive |
| CommRisk with TestCorr saves 17.84%, against 19.01% if the tested sets were disjoint | p. 8 §VI-E | Authors' interpretation: the two techniques are largely independent |
| TestCorr and RunPred overlap heavily: 10.60% combined against 10.38% for TestCorr alone | p. 8 §VI-E | The authors caution this may not hold in other environments |
| RunPred trades the fraction of time saved against pass precision across thresholds 1 to 0.80 | p. 9 Table VII | Includes a random-baseline comparison; individual threshold rows must be transcribed exactly |

## Refresh plan

Keep this edition pinned. If the URL changes, compare the digest and confirm
that the DOI record still matches the title, authors and pages. Transcribe
table values only from page renders, never from the extracted text in
`source/`. Label any interactive model of test skipping as a synthetic
illustration, not O365 data.
