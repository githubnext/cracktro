---
keywords: data stories, measurements, chart selection, encoding, attention, narrative
---

# Data stories: telling a story with measured data

Apply to presenter-stepped 1920×1080 slides with numbers: distributions, time series, heat maps, funnels, dashboards, fleet grids, cost meters.

| When you need | Load |
|---|---|
| `CracktroMeasurements` (shared stage/reading numbers, `format`) or `CracktroPlot` (shared CSS/SVG scales) | [data-story-apis.md](data-story-apis.md) |
| A step-by-step data story recipe (§8), incl. "Predict, then reveal" and Git history | [data-story-recipes.md](data-story-recipes.md) |
| Full citations | [data-story-sources.md](https://github.com/githubnext/cracktro/blob/main/docs/data-story-sources.md) |

- Load `slide-patterns.md` for archetypes, steppers and gh-aw `#id` examples ("Reference deck: gh-aw"). Reuse technique, never data.
- Take thesis and beats from `storytelling.md`; compare `#### Visualization` ids in `visual-language.md` against these rules.
- Follow `content-rules.md` (public data, Exceptions) and `data-refresh.md` (refresh every measurement).

## 1. Find the story before drawing

- **Explore → make → tell** (Lee et al. 2015). Show finding + supporting steps only.
- **Big Idea:** one-sentence action title with stakes (Knaflic 2015). Prefer "90% of PRs merge within 6 hours" over "Time to merge". Verify at reveal (Borkin et al. 2016; Kong et al. 2018, 2019).
- **Kicker names the feature.** `.kicker` above title: exact searchable feature, workflow, command or API (`Safe outputs · create-pull-request`, `/agentic-workflows · authoring loop`), not mood ("Trust, but verify"). Repeat in title if room.
- **What · why · how:** draft one line each (Munzner 2014): data (n, units, period, source), task (compare, rank, trend, outlier, threshold), idiom. "Notice X" → emphasize X most.
- **Optional arc:** choose at [band scale](adventure.md). Establisher (context, baseline, reading key) → build → Peak → Release (Amini et al. 2015, from Cohn 2013) or "what is" vs "what could be" (Duarte 2010).
- **Repeat the key number** in title, annotation and voice caption (Borkin et al. 2016; Amini et al. 2015).
- Show all relevant data; imply nothing extra. No lines between unordered categories (Mackinlay 1986).
- Share [`CracktroMeasurements`](data-story-apis.md#share-measurements-between-stage-and-reading-view) across stage/reading. Display every number via `CracktroMeasurements.format` (lint `deck/use-cracktro-formatter`).

## 2. Encode for the task

Magnitude channels, best first (Cleveland & McGill 1984; Heer & Bostock 2010; Munzner 2014): position on a common scale → position on non-aligned scales → length, direction, angle → area → volume, curvature → shading, saturation. Hue, shape and region encode identity only (Bertin 1967/1983); never use hue to mean "more". Keep marks, ticks and reference lines on one scale with [`CracktroPlot`](data-story-apis.md#shared-coordinates-for-css-and-svg).

Default idiom per audience task (alternatives per intent: `visual-language.md` §1, §3):

| Audience task | Default idiom | Notes |
|---|---|---|
| Compare category totals | Bars from zero, sorted by value | Horizontal bars or dot plot for long labels |
| Trend over time | Line; one accent series, rest grey | Lines read as trends, bars as discrete comparisons (Zacks & Tversky 1999) |
| Return, overshoot or divergence | [Phase portrait](dynamics/recipes.md) with a linked time cursor | Mark start and direction. A measured path is not a model for unexplored states. |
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

- **Bars start at zero.** Label truncated line/dot axes; exaggeration persists (Correll et al. 2020). Replace dual y-axes with shared-x panels (Isenberg et al. 2011).
- **Scale circles by area, not radius**; label key values (Stevens 1957; Teghtsoonian 1965). Avoid pie angles (Skau & Kosara 2016).
- **Choose by task, not taste** (Saket et al. 2019).
- Data-tied imagery → recall (Bateman et al. 2010; Borkin et al. 2013), slower search (Borgo et al. 2012). Skip on dense slides.

## 3. Direct attention

- Grey context, one accent subset, matching action title + annotation (Ajani et al. 2022; Knaflic 2015). Move spotlight, keep palette.
- Emphasize one feature (colour, size or motion); limit categories (Treisman & Gelade 1980; Healey & Enns 2012). Stop ambient motion during reveals (Haroz & Whitney 2012).
- At most about four additions per step (Cowan 2001). Hold earlier elements still (Mayer & Moreno 2003).
- Global pattern first → highlight or annotate subset comparisons (Franconeri et al. 2021).
- One layer per step: data → reference (axis, baseline, target) → statistic (median, p90, mean) → highlight → annotation (Kong & Agrawala 2012). Reuse labelled threshold line, milestone flag, median tick, callout bracket, "n = …", source (Ren et al. 2017).
- Label marks directly. Sort by value unless order matters. Remove gridlines, borders, gradients (Tufte 1983).
- Group by Gestalt, not boxes (Palmer & Rock 1994). Never move unrelated elements together.

## 4. Step and animate

Temporal charts: [research summary and offline demo](temporal-charts/research.md) (when playback helps, when static history is faster, showing both without inventing data).

- **One persistent chart, named states:** attach annotations to ordered scenes (Satyanarayan & Heer 2014; Wilkinson 2005; Wickham 2010). Change one layer, filter, scale or highlight per step via `data-lit` (`reveal`), a `tick` phase table or shared mark progress (`slide-patterns.md`).
- Keep axes and chart type. Change one variable per step (Hullman et al. 2013).
- **Animate inside every chart.** Full motion: ≥1 data mark, finite build ≥200 ms. Entrances, headings, decorative loops don't count. Name purpose: context, attention or data (Chevalier et al. 2016). Comparisons → hold axes/baseline, reveal marks, gaps or uncertainty. Transformations → actual time, sequence or cause (Tversky et al. 2002). Reduced motion → identical complete readings immediately.
- Reordering → brief transition. Discrete observations → recorded states + labelled change. Never tween missing samples or imply unmeasured paths.
- **Object constancy:** key marks by stable id; fade on enter/exit, tween updates (Bostock).
- **Stage compound changes:** scale, then position, then colour; every intermediate frame a valid chart; short simple tweens (Heer & Robertson 2007).
- "Which way did it move?" → fixed-map playback (Griffin et al. 2006). "Which peaked twice?" → visible history (trace, heat map, aligned panels). Start on request; label time; support pause/step. Reduced motion and reading → static answer.
- Click-to-step transitions allowed (McKenna et al. 2017).
- Sync reveals to speech. Never print narration (Mayer & Moreno 2003). Add short verbal anchor (Paivio 1986); voice captions (`slides.md`) name visible observation.
- **Predict, then reveal:** invite guesses before Peak once or twice per talk (Hullman et al. 2011).

## 5. Honesty and uncertainty

- Measured → show n, period, source; attach Show evidence excerpt (`refresh/evidence.md`); register refresh (`data-refresh.md`).
- Synthetic inputs → `SYNTHETIC` every step. Beside measurements → distinct outlined/dashed marks.
- Conceptual mechanism numbers → no label.
- Label reference line + origin (budget, limit, previous period, human time; Cleveland & McGill 1984; Correll et al. 2020).
- Show variation: run strip, quantile dotplot or hypothetical outcome loop over bare mean/error bars (Hullman et al. 2015; Kay et al. 2016; Padilla et al. 2021). Distinguish spread from uncertainty in the effect. A non-significant test doesn't establish no shift.
- [Show decision-changing assumptions](statistical-validity.md#show-the-turning-point)
  with the claim. Compare fixed and changing mixes, or reveal where a plausible
  baseline flips the recommendation. Keep the qualification visible without interaction.
- Framing = claim (Hullman & Diakopoulos 2011). Keep full dataset grey; disclose selected windows (Pandey et al. 2015; Cairo 2019).
- Contextualize large numbers via ratio, rank or units ("≈ 3× last quarter", "one run every 4 minutes"; Barrio et al. 2016).

## 6. Colour for data

`brand.md` decides hues; these rules decide the scale kind. For biology, medicine and chemistry decks, the [Science skin](theme-skins.md#science) supplies Okabe–Ito categorical, viridis sequential and blue–grey–vermillion diverging tokens.

- **Sequential** (low → high): one hue ramping in lightness, perceptually uniform (viridis-class); never rainbow or jet (Harrower & Brewer 2003; Borland & Taylor 2007; Moreland 2016; Kovesi 2015; Crameri et al. 2020).
- **Diverging** (meaningful midpoint): blue ↔ grey ↔ orange centred on the baseline (Moreland 2009; colour-blind-safe per `SKILL.md`).
- **Categorical:** at most 5–6 hues, direct-labelled; encode status redundantly with label, icon, dash or strike (Machado et al. 2009; Nuñez et al. 2018).
- **Small marks need more contrast:** separate dense grids and thin lines by lightness, not just hue (Stone et al. 2014; Szafir 2018); category swatches large enough to read.

## 7. Accessibility

- Set `role="img"`; update `aria-label` per state: type/axes/encodings, extremes/median/n, pattern, title-matched takeaway (Lundgard & Satyanarayan 2022).
- No colour-only encoding or flashing. `CracktroDeck.reducedMotion()` → start step one, show each step's final state immediately (Chartability; Elavsky et al. 2022).
- Sound redundant only: step ticks, threshold cues (Flowers et al. 2005).

## 8. Data story recipes

See [data-story-recipes.md](data-story-recipes.md) for distribution + median, threshold, heat map with playhead, unit chart, Predict-then-reveal, network overview, gh-aw references and Git history.

## Review checklist

1. Chart supports the action title on reveal.
2. Shared baseline; zero-based bars; labelled truncation; no dual axes.
3. Visible data and variance; marked medians and percentiles.
4. One accent and pop-out feature, grey context, at most about four additions per step.
5. Data → reference → statistic → highlight → annotation.
6. Named motion role, stable marks, staged changes, readable static end frames.
7. Check §5 labels and perspective. Unknown is not zero: show a bound (`≤ 2`) or `?` for unmeasured counts; explain in notes.
8. Uniform, colour-blind-safe scale suited to data; redundant status cues.
9. Four-level `aria-label` per state; reduced motion from step one; no flashing or sound-only facts.
10. Voice captions name the visible key number.

## Sources

Full citations: [data-story-sources.md](https://github.com/githubnext/cracktro/blob/main/docs/data-story-sources.md).
