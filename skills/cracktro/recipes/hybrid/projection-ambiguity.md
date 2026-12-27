---
keywords: projection ambiguity, footprint extrusion, elevation profile, orthographic projection, connected ridge, hybrid:projection-ambiguity
---

# Projection ambiguity · extrude → project

1. **Question.** Are the two highlighted map strips isolated summits or part of a connected ridge?
2. **2D source.** Nine adjacent footprints, read left to right. Strips 3 and 7 are highlighted.
3. **3D explanation.** Lift each footprint by its illustrative elevation, keeping the shared baseline.
4. **Identity.** `cell0` through `cell8` keep x, order and accent. `cell4` is the middle strip in all three views.
5. **Graph phases.** `--reveal-1` tilt the unraised map; `-2` extrude with camera locked; `-3` project the fixed ridge straight on.
6. **Depth adds** the height and continuity of the intervening saddle, invisible from directly above.
7. **2D answer.** A front orthographic profile and HTML report elevations 4, 2, 4 at strips 3, 5, 7 respectively.
8. **Controls.** Next advances each phase. Back restores the oblique ridge before lowering it and restoring the map.
9. **Reduced/export.** Q and reduced motion snap to the same samples. Export step 3: “The two 4-unit peaks share a 2-unit saddle.”
10. **Why not flat?** A direct swap to a profile loses which map footprint became the saddle. If the task is only height comparison, start with the profile.

[Run the study](../../cracktro3d/recipes/planar-spatial-morph.md) · [Graph contract](README.md#one-presenter-graph) · `3d:planar-spatial-morph, hybrid:projection-ambiguity`
