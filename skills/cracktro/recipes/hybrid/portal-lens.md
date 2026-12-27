---
keywords: portal lens, map inset, route crossing, vertical separation, transit transfer, hybrid:portal-lens
---

# Portal lens · portal → project

1. **Question.** Why can't a passenger transfer where the lines cross?
2. **2D source.** A street map marks crossing C and the nearest station S.
3. **3D explanation.** A fixed inset at C shows one track in a tunnel and the other on a bridge. Keep the surrounding map visible.
4. **Identity.** Carry route IDs, travel arrows and C from the map into the inset. The border references C, not a new station.
5. **Graph phases.** `--reveal-1` frame C; `-2` open the inset with both routes registered; `-3` separate their elevations at a fixed angle; `-4` close to the marked map.
6. **Depth adds** a vertical separation and the absence of a platform between tracks.
7. **2D answer.** Use a bridge symbol at C, a transfer symbol at S and an exact walking distance of 300 m to S in this example.
8. **Controls.** Next opens and resolves the lens without panning the map. Back reopens it at C, never at the pointer.
9. **Reduced/export.** Q or reduced motion cuts between fixed views. Export step 4 with “No transfer at C; walk 300 m to S.”
10. **Why not flat?** A line crossing looks like a junction to a novice. If a familiar bridge symbol suffices, omit the portal.

[Graph contract](README.md#one-presenter-graph) · `3d:guided-spatial-tour, hybrid:portal-lens`
