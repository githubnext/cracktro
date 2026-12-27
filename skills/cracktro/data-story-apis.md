---
keywords: data story APIs, reading view, shared measurements, CSS, SVG coordinates
---

# Data story APIs

Optional modules. Follow [data-stories.md](data-stories.md).

## Share measurements between stage and reading view

One `CracktroMeasurements` config → stage label, rows, reading table.

- Scaffold detects `measurements.js` or `CracktroMeasurements`; force with `--with measurements`. Load order: `runtime.js`, module, slides.
- Slide list: `#### Reading` → `deck`.

In `build({ h })`:

```js
const report = window.CracktroMeasurements.create({
  kind: "illustrative",
  snapshot: "2026-06-01 UTC",
  window: "Previous 30 days",
  metrics: [
    { label: "Runs", value: 1200 },
    { label: "Failure rate", value: 2.5, unit: "%", digits: 1 },
  ],
});
const el = h("section", { class: "slide" },
  h("h2", {}, "Run outcomes"),
  h("p", {}, report.label, report.evidenceButton()),
  report.rows.map(([name, value]) => h("p", {}, `${name}: ${value}`)));
return { group: "build", el, reading: report.reading };
```

- `kind: "measured"` requires source + refresh path. Optional labels: `snapshot`, `window`.
- Excerpt → literal `evidence: { ... }` for refresh checker. `evidenceButton()` calls `CracktroDeck.evidence`; absent → `null`.
- Display numbers via `CracktroMeasurements.format({ value, unit, digits })`: fixed decimals, suffix only (`2.5` + `%` → `2.5%`, not `250%`). Plot raw values.
- `build/cli.mjs --lint` rejects `Intl.NumberFormat`, `toLocaleString()` in decks (`deck/use-cracktro-formatter`). Dates: `Intl.DateTimeFormat` or `toLocaleDateString()`.

## Shared coordinates for CSS and SVG

Share `CracktroPlot.linear(domain, range)` across marks, ticks, reference lines.
See [Plot](visualizations/plot.md) for nonlinear, UTC, band, color and polar
scales, automatic domains and axes, statistics, portable marks and label placement.

- Scaffold detects `CracktroPlot` or `plot.js`; force with `--with plot`. Load after `runtime.js`, before slides.

```js
const height = CracktroPlot.linear([0, 16], [0, 100]);
const bar = h("div", { style: { height: `${height.position(14)}%` } });
const y = CracktroPlot.linear([0, 16], [360, 40]); // SVG y increases downward
const median = y.reference(5.5);
const rule = s("line", { x1: 60, x2: 920, y1: median.position, y2: median.position, stroke: "currentColor" });
const labels = y.ticks(4).map(({ value, position }) => s("text", { x: 20, y: position }, String(value)));
```

- Finite endpoints, either direction. Default range `[0, 1]`. Nonzero domain covering all values; outside → extrapolation.
- `reference(value)` → `{ value, position }`. `ticks(n)` → `n + 1` records including endpoints (1–1000 equal intervals).
- Supply units, rounding, annotations, accessible summaries.
- Examples: [bar chart](starter/deck/feature-data-story.js), [strip plot](starter/deck/feature-visual-concepts.js).
