# Data story recipes

Each recipe lists its states in step order; one state is one presenter step. Rules: [data-stories.md](data-stories.md).

- † marks recipes with no gh-aw reference yet: good candidates for a new slide.
- A recipe combines a technique, a visual narrative pattern and an animation (`visual-language.md`); classify the built slide in its `#### Visualization` field.
- Source-code evolution: use the [Git history build recipe](git-history-visualization.md) (module activity across milestones, then a verified code diff).

| Recipe | States (→ = next step) | gh-aw reference |
|---|---|---|
| **Distribution + median** | axes and bins → bars grow (staggered) → median and p90 ticks → origin split or highlight → takeaway annotation | `#how-prs-land`, `#how-workflows-evolve` (log bins, Mann–Whitney footnote) |
| **Hypothetical → measured morph** | naive state (every job at midnight) → marks tween, keyed, to measured positions → annotate the empty and busy zones | `#fuzzy-schedules` |
| **Threshold story** | values → labelled limit line(s) → outliers past the line flagged (shape and label, not colour alone) → after-fix values tween under the line | `#instructions-janitor` (7,500 and 8,000-byte lines), `#budget-steering` (80/90% steps) |
| **Milestone timeline** | stacked monthly series in grey → one series accented → milestone flag with date → perspective number | `#first-commit-to-ga` |
| **Heat map with playhead** | empty grid and legend → playhead sweeps the time axis, filling cells → totals accumulate → annotate the hot and cold zones | `#week-of-daily-runs` |
| **One in N (unit chart)** | N identical cells, all "blocked" → the exception lights with a label and date → the fix closes it | `#continuous-red-teaming` (synthetic) |
| **Lockstep dashboard** | KPIs at week 0 → one progress variable advances every chart → land on the final state with a `done` cue | `#turn-workflow-to-value` (synthetic); add small multiples if the audience must compare |
| **Event timeline with drill-in** | dots on a time axis (regressions dashed) → step or click opens one finding's card | `#continuous-web-accessibility` |
| **Funnel with evidence strip** | stage counts as sorted bars → conversion labels → measured strip (median time) | `#hunt-falsify-fix` |
| **Before / after slope** † | two axes (before, after), items in grey → lines draw → the story item accented and labelled with its delta | — |
| **Small multiples of runs** † | one panel per model or repository, shared scales → highlight the panel that differs → annotation | — |
| **Run variance (HOPs or quantile dotplot)** † | the mean alone → the strip of runs or the outcome loop → the share above the target ("17 of 20 runs under budget") | — |
| **Predict, then reveal** † | the question with an empty chart and axes → pause for guesses → data tweens in → the answer in the title | — |
| **Rescaled big number** † | the raw number → unit chart or ratio to a familiar quantity → takeaway | — |
| **Network overview → neighborhood** † | the whole graph, its shape and node count → focus the hub with its neighbors → zoom to a cluster or bridge → caption the risk or takeaway | starter `#feature-graph` (synthetic; `graph.md`) |
