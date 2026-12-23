# Visualization: analytical intents and narrative patterns

Before implementation, name the subject, evidence and the directed relationship
that answers the question. Try the [flat alternative](art-direction.md) first.

§1 and §2 of the [visualization pattern language](visual-language.md) (layers, evidence tags). Load when naming
what a data slide must show and how its states unfold.

## 1. Analytical intents

Name the relationship before the chart. Intents follow the Financial Times Visual Vocabulary [H] (a
relationship-first chooser, neither exhaustive nor a wizard); Cracktro adds `hierarchy` and `uncertainty`.
Keep one primary intent per slide; list a second only when the slide also answers it.

| Id | The audience must see | FT category | Strong first options (§3) |
|---|---|---|---|
| `comparison` | how values differ (magnitude, deviation, before/after) | Magnitude, Deviation | bar-chart, dot-plot, dumbbell, slope-chart |
| `ranking` | order, and changes of order | Ranking | dot-plot, bar-chart (sorted), bump-chart, slope-chart |
| `distribution` | spread, shape, outliers | Distribution | strip-plot, beeswarm, histogram, box-plot, quantile-dotplot |
| `correlation` | whether two measures move together | Correlation | scatter-plot, connected-scatter, heatmap |
| `part-to-whole` | shares of a total | Part-to-whole | stacked-bar, unit-chart, treemap, waterfall, pie-chart |
| `temporal` | change over time | Change over time | line-chart, timeline, calendar-heatmap, small-multiples, sparkline |
| `flow` | movement between states or stages | Flow | sankey, funnel, flow-diagram, swimlane, waterfall |
| `hierarchy` | nesting, containment and dependency | (Part-to-whole) | treemap, tree-diagram, network-graph |
| `uncertainty` | how sure we are, run-to-run variance | (Todo section) | quantile-dotplot, hops, interval-plot, strip-plot |
| `spatial` | where things are | Spatial | map, heatmap |

- **Exact comparison uses position on a common scale.** [E] Position beat length (length errors 40–250% larger)
  and was about twice as accurate as angle (Cleveland & McGill 1984); their full channel ranking is [H]. [A] For
  "A is larger than B by this much", put both on one aligned axis, close together, and label the difference.
- **Relational comparisons are slow and few.** [E] Means and extremes read at a glance, but each comparison takes
  hundreds of ms and holds about four items (Franconeri et al. 2021). [A] Build each step around one
  comparison; group its items (line, proximity, shared colour) and encode the delta rather than making viewers
  compute it.
- **Correlation invites causal reading.** [H] Say so, or show the mechanism, when the slide claims only
  co-movement.
- **Uncertainty needs outcomes, not bars.** [E] Lay viewers misread error bars as the data range (Franconeri et
  al. 2021); animated hypothetical outcomes improved judgements about two or three quantities (Hullman et al.
  2015); quantile dotplots beat density plots for probability estimates (Kay et al. 2016).

## 2. Visual narrative patterns

How visual states unfold across a slide's steps. Sources (Bach et al. narrative design patterns and data-comics
patterns, Segel & Heer tactics) are descriptive design spaces [H]; none measured effectiveness. Pick the pattern
that serves the takeaway, then find a §3 technique that carries it.

| Id | States unfold as | Serves | Source patterns | Pitfall |
|---|---|---|---|---|
| `contrast` | two states, groups or options set against each other | a difference the audience must feel | Compare; contrast, before/after (comics) | comparing what was never comparable |
| `reveal` | the frame first, then the answer | a surprising value or a guess | Gradual reveal; Make a guess | a reveal that only delays the obvious |
| `accumulation` | marks add up, step by step, to a total or density | scale, persistence, many small events | Repetition; build-up (comics) | a long build with no peak |
| `transformation` | the same marks move from one arrangement to another | change, cause, normalization | annotated transition (comics); object continuity (Segel & Heer) | morphs that change scale and position at once |
| `journey` | one item followed through stages | a process, hand-off or funnel | time-sequence, space-walkthrough (comics) | following an item that is not typical |
| `anomaly` | the norm is established, then one exception breaks it | an outlier, an incident, a catch | Convention breaking | calling noise an anomaly |
| `contextualization` | the number, then what to compare it with | a big or abstract number | Concretize; Familiarization; the-larger-picture | a misleading comparator |
| `rhythm` | the same frame repeats, changing one variable | cadence, regularity, schedules | Repetition; Speed-up/slow-down; Silent data | monotony when nothing changes |
| `overview-to-detail` | the whole, then zoom into the part that matters | a fleet, catalogue or long period | overview+detail, zoom (comics); drill-down story (Segel & Heer) | losing the overview after the zoom |

- [H] A presenter-driven deck is author-driven (Segel & Heer): linear order, heavy messaging (headlines,
  annotations, summary). Martini-glass and drill-down endings are optional; the martini glass was the most common
  hybrid in their corpus, not a proven best.
- [H] Repetition: keep everything constant except one variable. Silent data: a pause. Speed-up/slow-down: time
  for reflection or urgency (Bach et al.).
- [A] One visual narrative pattern per slide; two only when one frames the other (contextualization then
  reveal). Across a band, vary the pattern before varying the technique.
