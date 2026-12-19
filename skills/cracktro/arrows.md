# Arrows

A broken arrow reads as a mistake from the back row: a head bent off its line,
floating beside it, or pointing somewhere the line does not go. Use this guide
whenever a slide draws an arrow, wire, jump arc or callout pointer in SVG.
Node-link graphs beyond a handful of nodes are not drawn by hand: `graph.js`
routes their edges and draws their arrowheads (`graph.md`).

## Prefer markers

Let the browser orient the head. A `marker-end` (or `marker-start`) with
`orient="auto"` (`auto-start-reverse` for start heads) always follows the
path's end tangent, including on curves, and moves with it when the path changes:

```html
<defs><marker id="ct-x-ah" viewBox="0 0 10 10" refX="8" refY="5"
  markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>
<path class="wire" d="M392 146C470 20 902 20 980 146" marker-end="url(#ct-x-ah)"/>
```

Use the shared `aw.arrow`/`aw.arrows` builders (`mechanics-diagrams.md`) where they fit.
Give each slide's marker ids a slide prefix so they stay unique in the deck.

## Hand-drawn heads

Draw a separate head only when a marker cannot do the job, for example to
fade or delay the head while the line draws on. Then:

- Put the apex exactly on the shaft's end point.
- Point it along the end tangent, not along the chord or "roughly down".
  For a line it is the last segment; for `C` it is end minus the second
  control point; for `Q` it is end minus the control point.
- Make the two wings equal in length and symmetric around that tangent
  (about 25–35° each side).
- Recompute the head whenever you move the end point or a control point.

`arrowHead(apex, dir, size, spread)` in `verify/arrows.mjs` returns a correct
`M wing L apex L wing` path for a tangent `dir`; copy its maths into slide code
that generates heads at runtime.

## Lint

Run the dependency-free linter on the deck's slide sources before review:

```bash
node <skill-dir>/verify/arrows.mjs <deck>
```

It finds three-point chevron heads in literal `<path d="…">` markup and
`s("path", { d: "…" })` calls, pairs each
with the shaft that starts or ends at its apex, and reports:

- **skewed**: the wings' bisector is more than `--max-skew` degrees (default 8)
  off the shaft's end tangent, or both wings sit on one side. The message
  includes a symmetric replacement `d`.
- **detached**: the apex lies on the shaft's line but more than `--join` pixels
  (default 6) past or short of its end.

Exit codes: **0** no broken arrows, **1** broken arrows found, **2** tool error.
Paths with `${…}` placeholders or a `transform`, and arc (`A`) shaft ends, are
skipped: check generated arrows by calling `lintArrows([{ d }])` on their path
data in a test, and still review arrows on the rendered slide. Mark a deliberate
exception with `data-cracktro-arrow="ignore"` on the head's `<path>`.
