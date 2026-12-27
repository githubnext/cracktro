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
enable sound and **Q** to toggle motion. The deck uses the workspace's shared
runtime and animation worker. The [bundle rotation](deck/rotate-bundles.js)
and [allocation rounds](deck/repeat-and-bound.js) show how to use
[`CracktroViz.story`](../../skills/cracktro/visualization-engines.md) with authored scenes.
