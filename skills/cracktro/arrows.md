---
keywords: arrows, SVG markers, arrowheads, connectors, lint
---

# Arrows

Align SVG arrow, wire, jump arc and callout heads with the shaft endpoint and tangent.
Beyond a handful of nodes, let `graph.js` route edges and draw heads (`graph.md`).

## Prefer markers

Use `marker-end` (or `marker-start`) with `orient="auto"` (`auto-start-reverse` for start heads): the head
follows the path's end tangent, including on curves, and moves with the path.

```html
<defs><marker id="ct-x-ah" viewBox="0 0 10 10" refX="8" refY="5"
  markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>
<path class="wire" d="M392 146C470 20 902 20 980 146" marker-end="url(#ct-x-ah)"/>
```

- Use the shared `aw.arrow`/`aw.arrows` builders (`mechanics-diagrams.md`) where they fit.
- Prefix marker ids per slide so they stay unique in the deck.

## Hand-drawn heads

Only when a marker cannot do the job (for example, fading or delaying the head while the line draws on):

- Put the apex exactly on the shaft's end point.
- Point along the end tangent, not the chord: the last segment for a line, end minus the second control
  point for `C`, end minus the control point for `Q`.
- Make the wings equal and symmetric around the tangent, about 25–35° each side.
- Recompute the head whenever the end point or a control point moves.
- `arrowHead(apex, dir, size, spread)` in `verify/arrows.mjs` returns a correct `M wing L apex L wing` path;
  copy its maths into slide code that generates heads at runtime.

## Lint

Run on the deck's slide sources before review (dependency-free):

```bash
node <skill-dir>/verify/arrows.mjs <deck>
```

Three-point chevron (literal `<path d="…">` or `s("path", { d: "…" })`) → shaft starting/ending at apex:

- **skewed**: bisector deviates from end tangent by > `--max-skew` degrees (default 8)
  or both wings on same side. Use suggested symmetric `d`.
- **detached**: apex on shaft line, > `--join` pixels (default 6) past or short of endpoint.

Exit **0** clean, **1** broken arrows, **2** tool error. Paths with `${…}` placeholders or a `transform`, and
arc (`A`) shaft ends, are skipped: test generated arrows with `lintArrows([{ d }])` and still review the
rendered slide. Mark a deliberate exception with `data-cracktro-arrow="ignore"` on the head's `<path>`.
