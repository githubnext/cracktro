# Data stories: telling a story with measured data

Rules for any slide that carries numbers (distributions, time series, heat maps, funnels, dashboards, fleet grids, cost meters) on author-driven, presenter-stepped, animated 1920×1080 slides. Each rule cites its source (author year; see [data-story-sources.md](https://github.com/githubnext/cracktro/blob/main/docs/data-story-sources.md)).

| When you need | Load |
|---|---|
| `CracktroMeasurements` (shared stage/reading numbers, `format`) or `CracktroPlot` (shared CSS/SVG scales) | [data-story-apis.md](data-story-apis.md) |
| A step-by-step data story recipe (§8), incl. "Predict, then reveal" and Git history | [data-story-recipes.md](data-story-recipes.md) |
| Full citations | [data-story-sources.md](https://github.com/githubnext/cracktro/blob/main/docs/data-story-sources.md) |

- Load with `slide-patterns.md` (archetypes, step engines). Examples (`#id`) are gh-aw reference deck slides (`slide-patterns.md` "Reference deck: gh-aw"): reuse the technique, never the data.
- Thesis and beats come from `storytelling.md`; this file shapes how the numbers are drawn.
- `visual-language.md` names intents, patterns, techniques and animation (the `#### Visualization` ids) and compares alternatives; every option must pass the rules here.
- Data rules still apply: `content-rules.md` (public data, Exceptions) and `data-refresh.md` (a refresh path for every measured number).

## 1. Find the story before drawing

- **Explore, make, tell** are separate stages (Lee et al. 2015). Present the finding and only the steps that support it.
- **Big Idea:** one sentence with a point of view and a stake (Knaflic 2015) becomes the heading: an action title stating the finding, ideally with the number ("90% of PRs merge within 6 hours", not "Time to merge"). Readers recall titles and trust the chart even when the title is slanted (Borkin et al. 2016; Kong et al. 2018, 2019), so the title must be true at the step it appears.
- **Kicker names the feature.** The title tells the story; the kicker (`.kicker`, the line above it) carries search keywords. For a feature, workflow, command or API, the kicker states its exact name as users search for it (`Safe outputs · create-pull-request`, `/agentic-workflows · authoring loop`), not a mood ("Trust, but verify"). Keep the name out of the title only when it would crowd the finding; never drop it from both.
- **What · why · how:** before drawing, write one line each (Munzner 2014): data (n, units, period, source), audience task (compare, rank, trend, outlier, threshold) and idiom. If the task is "notice X", X must be the most salient pattern.
- **Optional arc:** Establisher (context, baseline, how to read) → build → Peak → Release (Amini et al. 2015, from Cohn 2013). Or contrast "what is" with "what could be" (Duarte 2010). Choose at [band scale](adventure.md).
- **Repeat the key number** in title, annotation and voice caption (Borkin et al. 2016; Amini et al. 2015).
- **Expressive and effective:** show all the data that matters and nothing it does not imply, e.g. no line between unordered categories (Mackinlay 1986).
- Use [`CracktroMeasurements`](data-story-apis.md#share-measurements-between-stage-and-reading-view) so stage and reading view show the same numbers; format every displayed number with `CracktroMeasurements.format` (lint `deck/use-cracktro-formatter`).

## 2. Encode for the task

Magnitude channels, best first (Cleveland & McGill 1984; Heer & Bostock 2010; Munzner 2014): position on a common scale → position on non-aligned scales → length, direction, angle → area → volume, curvature → shading, saturation. Hue, shape and region encode identity only (Bertin 1967/1983); never use hue to mean "more". Keep marks, ticks and reference lines on one scale with [`CracktroPlot`](data-story-apis.md#shared-coordinates-for-css-and-svg).

Default idiom per audience task (alternatives per intent: `visual-language.md` §1, §3):

| Audience task | Default idiom | Notes |
|---|---|---|
| Compare category totals | Bars from zero, sorted by value | Horizontal bars or dot plot for long labels |
| Trend over time | Line; one accent series, rest grey | Lines read as trends, bars as discrete comparisons (Zacks & Tversky 1999) |
| Distribution | Strip, beeswarm or histogram with median; quantile dotplot (20–50 dots) for "how likely" | Data, not a bar of means (Weissgerber et al. 2015; Kay et al. 2016). Heavy tails: log bins, labelled |
| Before vs after | Slope chart or dumbbell | Design judgement |
| Rank changes over time | Bump chart | Design judgement |
| Part-to-whole build-up | Waterfall (costs) or stacked bar | Design judgement |
| Activity by day or hour | Calendar or weekday×hour heat map, sequential ramp, legend | van Wijk & van Selow 1999 |
| Flow through stages | Sorted horizontal bars with conversion labels; alluvial only if outcomes branch | Rosvall & Bergstrom 2010 |
| Counts people should feel | Unit chart (one identical icon per item) | Haroz et al. 2015 |
| Compare several states precisely | Small multiples or overlaid traces, not playback | Robertson et al. 2008 |
| Who depends on, calls or owns what | Network graph with `focus` steps (`graph.md`); static diagram (`diagram-layout.md`) below about 40 nodes | Position carries no value; put the measure on group, size or caption |
| Trend shape in a sentence | Sparkline | Has a minimum useful height (Heer et al. 2009) |

- **Bars start at zero.** Truncated line or dot axes must say so; the cue does not remove the exaggeration (Correll et al. 2020). No dual y-axes: two panels on a shared x-axis (Isenberg et al. 2011).
- **Circles scale by area, not radius**; label key values, as area is underestimated (Stevens 1957; Teghtsoonian 1965). Pie angles read worst (Skau & Kosara 2016).
- **Choose by task, not taste** (Saket et al. 2019).
- **Embellish only with meaning:** data-tied imagery aids recall (Bateman et al. 2010; Borkin et al. 2013) but slows search (Borgo et al. 2012); use it on the slide meant to be remembered, not dense ones.

## 3. Direct attention

- **Mute the context, accent the story:** context grey, story subset in one accent hue, action title, annotation tied to the subset (Ajani et al. 2022; Knaflic 2015). Move the spotlight with the story; never change the palette.
- **Pop out on one feature** (colour, size or motion); combinations need serial search (Treisman & Gelade 1980; Healey & Enns 2012). Few visual categories per slide. Stop ambient motion during a reveal (Haroz & Whitney 2012).
- **At most about four new things per step** (Cowan 2001). Segment the build; keep earlier elements still (Mayer & Moreno 2003).
- **Global pattern first:** shapes are read fast, subset comparisons slowly; make each subset comparison explicit with a highlight or annotation (Franconeri et al. 2021).
- **Build in layers, one per step:** data → reference structure (axis, baseline, target) → summary statistic (median, p90, mean) → highlight → annotation (Kong & Agrawala 2012). Reuse a small annotation set (Ren et al. 2017): labelled threshold line, milestone flag, median tick, callout bracket, "n = …" and source.
- **Label directly, remove non-data ink:** labels beside marks, not legends; sort by value unless order means something; no gridlines, borders or gradients (Tufte 1983).
- **Group by Gestalt, not boxes** (Palmer & Rock 1994). Things that move together read as one group: never move unrelated elements in the same step.

## 4. Step and animate

Temporal charts: [research summary and offline demo](temporal-charts/research.md) (when playback helps, when static history is faster, showing both without inventing data).

- **One persistent chart, named states:** an ordered list of scenes over one chart spec, annotations attached to scenes (Satyanarayan & Heer 2014; Wilkinson 2005; Wickham 2010). Each step is a small spec change (add a layer, change a filter, scale or highlight). Fitting engines (`slide-patterns.md`): the `data-lit` focus stepper (`reveal`), a phase table driven from `tick`, one progress variable driving every mark.
- **Keep consecutive states close:** same axes and chart type, one variable changed at a time (Hullman et al. 2013).
- **Animate inside every chart.** In full motion, give at least one data mark a purposeful, finite build of at least 200 ms. For a static comparison, hold the axes and baseline while revealing the marks, the gap or its uncertainty. For a chart about time or transformation, motion may encode actual time, sequence or cause (Tversky et al. 2002). Name its job (keep context, direct attention or encode data; Chevalier et al. 2016); don't count the slide entrance, heading or a decorative loop. Preserve the final readings and render the same complete state without animation in reduced motion.
- **View transition ≠ data change:** a short transition may follow reordered marks; between discrete observations show the recorded states and label the change. Never tween across missing samples or imply an unmeasured path.
- **Object constancy:** key marks by stable id; fade on enter/exit, tween updates (Bostock).
- **Stage compound changes:** scale, then position, then colour; every intermediate frame a valid chart; short simple tweens (Heer & Robertson 2007).
- **Choose motion by the question:** "which way did it move?" may use playback on a fixed map (Griffin et al. 2006); "which peaked twice?" needs visible history (trace, heat map, aligned panels). Playback starts on request, labels the time, and can pause or step. In reduced motion and reading view the static chart still answers the question.
- Discrete click-to-step navigation with animated transitions is fine (McKenna et al. 2017).
- **Reveal when you say it:** time each reveal to the spoken line; never print the narration on the slide (Mayer & Moreno 2003); pair the visual with a short verbal anchor (Paivio 1986); voice captions (`slides.md`) name the key observation when visible.
- **Predict, then reveal:** once or twice per talk, ask for a guess before the Peak (Hullman et al. 2011). Use sparingly.

## 5. Honesty and uncertainty

- **Every data value says what it is** (house policy):
  - Measured: n, period and source on the slide, a Show evidence excerpt (`refresh/evidence.md`) and a registered refresh (`data-refresh.md`).
  - Derived from synthetic inputs: a `SYNTHETIC` label visible at every step, and a distinct mark style (outlined or dashed) when sharing a frame with measured data.
  - Conceptual numbers that only explain a mechanism are not data and need no label.
- **Show a baseline or target:** a labelled reference line (budget, limit, previous period, human time) with its origin (Cleveland & McGill 1984; Correll et al. 2020).
- **Show variance, not a bare mean:** a strip of runs, quantile dotplot or hypothetical outcome loop (HOPs beat error bars; Hullman et al. 2015; Kay et al. 2016; Padilla et al. 2021). A claimed difference states its test and result in a mono footnote ("Mann–Whitney, p = 0.22: no shift").
- **Framing is a claim** (Hullman & Diakopoulos 2011): keep the whole dataset visible in grey; never cherry-pick a window without saying so (Pandey et al. 2015; Cairo 2019).
- **Give big numbers a perspective:** a ratio, rank or unit change ("≈ 3× last quarter", "one run every 4 minutes"; Barrio et al. 2016).

## 6. Colour for data

`brand.md` decides hues; these rules decide the scale kind. For biology, medicine and chemistry decks, the [Science skin](theme-skins.md#science) supplies Okabe–Ito categorical, viridis sequential and blue–grey–vermillion diverging tokens.

- **Sequential** (low → high): one hue ramping in lightness, perceptually uniform (viridis-class); never rainbow or jet (Harrower & Brewer 2003; Borland & Taylor 2007; Moreland 2016; Kovesi 2015; Crameri et al. 2020).
- **Diverging** (meaningful midpoint): blue ↔ grey ↔ orange centred on the baseline (Moreland 2009; colour-blind-safe per `SKILL.md`).
- **Categorical:** at most 5–6 hues, direct-labelled; encode status redundantly with label, icon, dash or strike (Machado et al. 2009; Nuñez et al. 2018).
- **Small marks need more contrast:** separate dense grids and thin lines by lightness, not just hue (Stone et al. 2014; Szafir 2018); category swatches large enough to read.

## 7. Accessibility

- **Describe each state:** `role="img"` and an `aria-label` updated per state, covering construction (type, axes, encodings), statistics (extremes, median, n), perceptual pattern, and the domain takeaway matching the title (Lundgard & Satyanarayan 2022).
- **Motion and colour** (Chartability; Elavsky et al. 2022): no colour-only encoding, no flashing; reduced motion (`CracktroDeck.reducedMotion()`) renders each step's final state without transition and still starts at the first step.
- **Sound is only redundant:** a tick per step or threshold cue is fine; never a fact only in sound (Flowers et al. 2005).

## 8. Data story recipes

Step-by-step recipes (distribution + median, threshold, heat map with playhead, unit chart, Predict-then-reveal, network overview and more) with gh-aw references, and the Git history recipe: [data-story-recipes.md](data-story-recipes.md).

## Review checklist

1. The action title states the finding, true at the step where it appears, and the chart agrees.
2. Compared quantities share a baseline; bars start at zero; truncation is labelled; no dual axes.
3. It shows the data, not only the summary; medians and percentiles are marked; variance is visible.
4. One accent, grey context, highlights pop out on one feature, at most about four new things per step.
5. Layers appear in order: data → reference → statistic → highlight → annotation.
6. Animation has a named role; marks keep identity across steps; compound changes are staged; every step ends on a readable static frame.
7. Each data value is labelled measured (n, period, source, evidence, refresh) or `SYNTHETIC` (persistent); big numbers have a perspective; conceptual numbers need no label. Unknown is not zero: a count no query measured shows as a bound (`≤ 2`) or `?`, with the reason in the notes, never as 0.
8. Scale kind matches the data (sequential, diverging, categorical), is uniform and colour-blind safe; status is never colour-only.
9. Each chart state has a four-level `aria-label`; reduced motion shows each step's final state from the first step; nothing flashes; sound is redundant.
10. Voice captions name the key number when visible, if applicable.

## Sources

Full citations: [data-story-sources.md](https://github.com/githubnext/cracktro/blob/main/docs/data-story-sources.md).
