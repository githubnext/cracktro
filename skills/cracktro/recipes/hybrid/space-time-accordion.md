---
keywords: space time accordion, stacked floor plans, temporal recurrence, bottleneck, place by time grid, hybrid:space-time-accordion
---

# Space–time accordion · stack → expand → compress

1. **Question.** Does the bottleneck recur at the same doorway after the queue moves?
2. **2D source.** A floor plan at 09:00 labels doors D and E, with north fixed.
3. **3D explanation.** Stack registered plans for 09:00, 09:05 and 09:10. The extra axis means time, not building height.
4. **Identity.** Key observations by `(door, minute)`. D stays on one guide; the corresponding column becomes row D in the result.
5. **Graph phases.** `--reveal-1` tilt the plan; `-2` expand equal five-minute gaps; `-3` compress each door's samples onto its own strip; `-4` project the strips.
6. **Depth adds** simultaneous registration of changing locations across time, distinguishing a return to D from a nearby blockage at E.
7. **2D answer.** A door × time grid labels D blocked, clear, blocked and E clear, blocked, clear. Show all timestamps.
8. **Controls.** Next moves one phase. Back unfolds the same timestamped samples without running the simulation again.
9. **Reduced/export.** Q and reduced motion cut to held states. Export step 4 with “D blocks again after ten minutes” and the full grid.
10. **Why not flat?** Replacing the plan frame by frame hides the first location during the return. For a conventional time series use a line, not stacked planes.

[Graph contract](README.md#one-presenter-graph) · `3d:planar-spatial-morph, hybrid:space-time-accordion`
