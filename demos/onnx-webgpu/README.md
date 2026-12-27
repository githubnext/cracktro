# Inside the token factory

An interactive Cracktro demo about six merged ONNX Runtime WebGPU improvements:
accurate long-context prefill, shared cache reads, chunked GatedDeltaNet,
workgroup TopK, and small-batch INT4 verification.
All six pull requests were authored by [Rithik Sharma](https://github.com/SharmaRithik);
the cover credits him using his public GitHub avatar.

From the repository root, run:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/onnx-webgpu --serve . --port 0
```

Open the printed URL. Use **Right** or **Space** to change the kernel, reveal
the benchmark, and advance; **G** opens the slide map and **I** switches to two-page spreads
(**Enter** opens a panel, **Esc** zooms out). Each benchmark slide
has a **Show evidence** button with its upstream source.
Open `#ontology&concept=prefill` to follow the prompt through the inference path.

The opening and closing animation traces intake, prefill, token output and
the return to decode. On each technical slide, the first advance traces the
changed route and explains it with a factory analogy; the second shows the
reported measurement. The diagrams are illustrations, not GPU simulations.
Reduced-motion viewers see the complete diagram at each step.
On the finale, an outlined **END** ring marks the last token's trailing edge;
the accessible description identifies it as the end of the schematic reply.

**Return Path** starts on the first click or keypress unless muted.
A soft melody turns back over a steady motor. On the attention and GatedDeltaNet
slides it moves across the stereo field as a second pitch joins the motor.
The music fades out for the benchmark and returns more slowly at the exit.
The two side-by-side comparisons and the ontology stay silent.

The slide experiences own the factory and reveal graphs and the local score
layers. The synth and shared band music stay in `deck.js`.

The deck uses the shared Cracktro engine from this checkout and doesn't change
the repository's generated starter demo. [Slide notes and captions](slides.md)
explain the mechanism and [the benchmark refresh plan](refresh/onnx-webgpu-benchmarks.md)
documents how to check the published numbers against their sources. The
drawings are schematics, not GPU traces; the benchmarks are PR-reported
snapshots, not measurements rerun for this demo.
