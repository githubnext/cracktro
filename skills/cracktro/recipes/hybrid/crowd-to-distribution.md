---
keywords: crowd to distribution, overlapping queues, population counts, floor bins, unit strips, hybrid:crowd-to-distribution
---

# Crowd to distribution · partition → compress

1. **Question.** Which deck accounts for the apparent crowd at the exit?
2. **2D source.** A concourse plan shows overlapping queue positions at the shared exit.
3. **3D explanation.** Lift the mezzanine to reveal people directly above the ground-floor queue.
4. **Identity.** Key each person by anonymous simulation ID. Keep the same ID in one floor bin and one ordered slot; never count a shadow.
5. **Graph phases.** `--reveal-1` tilt; `-2` separate floors; `-3` partition the people by floor into unit rows; `-4` project the rows face on.
6. **Depth adds** which queue occupies each level at the same instant. Freeze simulation time before regrouping.
7. **2D answer.** Aligned unit strips show 12 ground and 6 mezzanine, 18 total. Keep the same highlighted person in their bin.
8. **Controls.** Next regroups without spawning arrivals. Back expands each slot to its saved coordinate, not a random crowd.
9. **Reduced/export.** Q and reduced motion snap between snapshots. Export step 4 with labelled counts, total and “Two thirds wait downstairs.”
10. **Why not flat?** Coincident positions conceal two populations. If the question is just their proportions, show the unit strips immediately.

[Graph contract](README.md#one-presenter-graph) · `3d:data-diorama, hybrid:crowd-to-distribution`
