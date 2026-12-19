# Data story APIs

Optional engine modules for numbers on data slides. Rules for using them: [data-stories.md](data-stories.md).

## Share measurements between stage and reading view

`CracktroMeasurements` builds the stage label, rows and reading table from one metrics config.

- Load `<script defer src="./measurements.js"></script>` after `runtime.js` and before slide scripts. The scaffold copies it when it sees the script or `CracktroMeasurements`, or with `--with measurements`.
- Set `#### Reading` to `deck` in the slide list.

Inside the slide's `build({ h })`:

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

- Use `kind: "measured"` only for sourced numbers with a refresh path.
- `snapshot` and `window` are optional display text from that data.
- For a supporting excerpt, include a literal `evidence: { ... }` in the config so the refresh checker can find it. `evidenceButton()` calls `CracktroDeck.evidence`, or returns `null` without an excerpt.
- `CracktroMeasurements.format({ value, unit, digits })` also works alone: `digits` sets fixed decimals and `unit` is a suffix, so `2.5` with `%` is `2.5%`, not `250%`. Keep raw numbers for plotting.
- Format every displayed number with it: `build/cli.mjs --lint` rejects `Intl.NumberFormat` and `toLocaleString()` in deck code (`deck/use-cracktro-formatter`). Dates keep `Intl.DateTimeFormat` or `toLocaleDateString()`.

## Shared coordinates for CSS and SVG

`CracktroPlot.linear(domain, range)` keeps marks, ticks and reference lines on one scale.

- The scaffold copies `plot.js` when it sees `CracktroPlot` or `plot.js`, or with `--with plot`; new indexes load it automatically when selected.
- In an existing index, add `<script defer src="./plot.js"></script>` after `runtime.js` and before slide scripts.

```js
const height = CracktroPlot.linear([0, 16], [0, 100]);
const bar = h("div", { style: { height: `${height.position(14)}%` } });
const y = CracktroPlot.linear([0, 16], [360, 40]); // SVG y increases downward
const median = y.reference(5.5);
const rule = s("line", { x1: 60, x2: 920, y1: median.position, y2: median.position, stroke: "currentColor" });
const labels = y.ticks(4).map(({ value, position }) => s("text", { x: 20, y: position }, String(value)));
```

- Both pairs need finite endpoints and may run in either direction; the domain must have nonzero span. Default range `[0, 1]`.
- Positions extrapolate outside the domain: choose limits that show all values.
- `reference(value)` returns `{ value, position }`. `ticks(n)` divides the domain into 1–1000 equal intervals and returns `n + 1` such records, both ends included.
- The slide owns units, rounding, annotations and accessible summaries.
- Examples: the starter's [bar chart](starter/deck/feature-data-story.js) and [strip plot](starter/deck/feature-visual-concepts.js).
