---
keywords: data story recipes, presenter steps, chart examples, comparisons, reveal
---

# Data story recipes

One state per presenter step. Follow [data-stories.md](data-stories.md).

- † = no gh-aw example yet.
- Record technique, narrative pattern and animation in `#### Visualization` (`visual-language.md`).
- [Plot recipes](visualizations/plot.md): histograms, violins, beeswarms, ridgelines,
  uncertainty bands and small multiples. For related views, start with the
  [engine catalog and lab](visualization-engines.md).
- Code evolution → [Git history build recipe](git-history-visualization.md): module activity across milestones → verified diff.

| Recipe | States (→ = next step) | gh-aw reference |
|---|---|---|
| **Distribution + median** | axes and bins → bars grow (staggered) → median and p90 ticks → origin split or highlight → takeaway annotation | `#how-prs-land`, `#how-workflows-evolve` (log bins, Mann–Whitney footnote) |
| **Hypothetical → measured morph** | every job at midnight → tween keyed marks to measured positions → annotate empty/busy zones | `#fuzzy-schedules` |
| **Threshold story** | values → labelled limits → flag outliers (shape + label, never colour alone) → tween fixes below limit | `#instructions-janitor` (7,500 and 8,000-byte lines), `#budget-steering` (80/90% steps) |
| **Milestone timeline** | stacked monthly series in grey → one series accented → milestone flag with date → perspective number | `#first-commit-to-ga` |
| **Heat map with playhead** | empty grid + legend → sweep time axis, fill cells → accumulate totals → annotate hot/cold zones | `#week-of-daily-runs` |
| **One in N (unit chart)** | N identical "blocked" cells → highlight exception with label/date → close via fix | `#continuous-red-teaming` (synthetic) |
| **Lockstep dashboard** | week 0 KPIs → drive charts with shared progress → `done` cue | `#turn-workflow-to-value` (synthetic); comparison → small multiples |
| **Event timeline with drill-in** | timeline dots (regressions dashed) → step/click opens finding card | `#continuous-web-accessibility` |
| **Funnel with evidence strip** | stage counts as sorted bars → conversion labels → measured strip (median time) | `#hunt-falsify-fix` |
| **Before / after slope** † | before/after axes, grey items → draw lines → accent subject, label delta | — |
| **Small multiples of runs** † | panel per model/repo, shared scales → highlight differing panel → annotate | — |
| **Run variance (HOPs or quantile dotplot)** † | mean → run strip or outcome loop → share above target ("17 of 20 runs under budget") | — |
| **Predict, then reveal** † | question + empty axes → pause for guesses → tween data → title answers | — |
| **Rescaled big number** † | raw number → unit chart or familiar ratio → takeaway | — |
| **Network overview → neighborhood** † | graph shape + node count → hub + neighbors → zoom to cluster/bridge → caption risk or takeaway | starter `#feature-graph` (synthetic; `graph.md`) |
