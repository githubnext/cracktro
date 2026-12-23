# Inside the token factory

An interactive Cracktro demo about six merged ONNX Runtime WebGPU improvements:
accurate long-context prefill, shared cache reads, chunked GatedDeltaNet,
workgroup TopK, and small-batch INT4 verification.
All six pull requests were authored by [Rithik Sharma](https://github.com/SharmaRithik);
the cover credits him using his public GitHub avatar.

From the repository root, run:

```sh
node skills/cracktro/serve.mjs --dir demos/onnx-webgpu --serve . --port 0
```

Open the printed URL. Use **Right** or **Space** to change the kernel, reveal
the benchmark, and advance; **G** opens the slide map. Each benchmark slide
has a **Show evidence** button with its upstream source.
Open `#ontology&concept=prefill` to follow the prompt through the inference path.

The opening and closing animation traces intake, prefill, token output and
the return to decode. On each technical slide, the first advance traces the
changed route and explains it with a factory analogy; the second shows the
reported measurement. The diagrams are illustrations, not GPU simulations.
Reduced-motion viewers see the complete diagram at each step.

**Return Path** is an optional soundtrack. Add `?score=1` before the slide
hash, then click **Score** or press **M** to start or mute it. The ordinary
URL has no score. A short plucked phrase follows the factory output and
returns as two glass notes at the exit. On the attention and GatedDeltaNet
slides, a second pitch joins the motor as the new route hands off its work.
Both fade out for the benchmark. The two side-by-side comparisons and the
ontology stay silent.

The slide experiences own the factory and reveal graphs and the local score
layers. The same `?score=1` gate controls both the synth and those layers;
the shared band music stays in `deck.js`.

The deck uses the shared Cracktro engine from this checkout and doesn't change
the repository's generated starter demo. [Slide notes and captions](slides.md)
explain the mechanism and [the benchmark refresh plan](refresh/onnx-webgpu-benchmarks.md)
documents how to check the published numbers against their sources. The
drawings are schematics, not GPU traces; the benchmarks are PR-reported
snapshots, not measurements rerun for this demo.
