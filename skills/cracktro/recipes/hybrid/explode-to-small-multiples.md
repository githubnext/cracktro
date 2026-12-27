---
keywords: explode to small multiples, exploded view, aligned panels, layer comparison, registered cells, hybrid:explode-to-small-multiples
---

# Explode to small multiples · partition → expand → align

1. **Question.** Which of three overlapping filters contains the obstruction?
2. **2D source.** The intake plan shows one dark patch at grid D4 and a corner pin.
3. **3D explanation.** Separate the three physical filters along the pin while keeping D4 registered.
4. **Identity.** A cell's key is `(filter, row, column)`; its filter ID becomes its panel heading. Preserve upstream order.
5. **Graph phases.** `--reveal-1` tilt to show edges; `-2` expand gaps; `-3` partition into adjacent panels; `-4` project all panels face on.
6. **Depth adds** upstream versus downstream ownership of the overlapping patch.
7. **2D answer.** Three equal-scale maps, all with D4 outlined. Only filter B has a blocked D4.
8. **Controls.** Next per phase. Back reassembles panels on their original pin, not in order of severity.
9. **Reduced/export.** Q or reduced motion snaps to separated and aligned poses. Export step 4 with A/B/C labels and “B alone blocks D4.”
10. **Why not flat?** Starting with three maps drops their position in the intake. If that order is already known, show the maps directly.

[Graph contract](README.md#one-presenter-graph) · `3d:exploded-assembly, hybrid:explode-to-small-multiples`
