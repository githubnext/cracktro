# Allocation Lab

[Who gets the next good?](https://githubnext.github.io/cracktro/demos/allocation-lab/)
explores [Lipton et al. (EC 2004)](https://doi.org/10.1145/988772.988792)
through original examples. Rotate bundles, try both recipients, and predict
how a swap changes the largest envy gap. **Show the math** connects each
example to the paper.

Preview from the repository root:

```sh
node skills/cracktro/workspace.mjs preview demos/allocation-lab --port 0
```

Open the printed URL. Use the arrow keys to step forward and back, **M** to
enable sound and **Q** to toggle motion. Grid is the default. Press **I** to
switch layouts, **Esc** to zoom out to the illustrated spread, and **Enter**
to open the highlighted slide. In spatial mode, **Left/Right** zoom out and select slides
without advancing any reveal. The diagrams show the same opening scenes used
by the live slides.

The deck uses the workspace's shared runtime and animation worker. The
[prize](deck/title.js), [score comparison](deck/choose-the-score.js)
and [misreport](deck/try-a-misreport.js) use [frame-sampled step tweens](../../skills/cracktro/animation-graph.md#choose-the-smallest-clock)
so motion follows the presenter controls. The [bundle rotation](deck/rotate-bundles.js)
and [allocation rounds](deck/repeat-and-bound.js) show how to use
[`CracktroViz.story`](../../skills/cracktro/visualization-engines.md) with authored scenes.
