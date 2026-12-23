# Do the hidden paths connect?

Choose `3d:section-reveal` to relate a visible shell to a hidden cross
section. Prefer a flat plan if the outer shape adds no information.

**Map and stage.** Treat the block as one evidence object, not thousands
of marks. (1) Establish the sealed exterior. (2) Hold the view fixed and
lower `sliceY` from 1 to .5. The surface now shows layer 8 of 16, with
lining between the channels. (3) Emphasize the channel material, not the
walls. The palette and spacing are authored; the cut changes no data.

**Still and HTML.** Step 2, halfway through the block. Count all three
bands and follow the unbroken separators. State the count and what stays
separate in HTML. Don't use transparency, a moving camera or color alone.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The exterior conceals the paths and the material between them.",
  "recipe":"section-reveal", "camera-purpose":"Keep the same outline while cutting to the channel centers.",
  "beats":["Establish the sealed block","Slice to layer eight","Trace the three paths"],
  "description":"Three separate channels run through the block. None connects to its neighbor.",
  "still":"Step 2: all three paths visible in the same half section."
}}
```

```text
techniques: 3d:section-reveal
animation: staged-transition
```

## [Run #section-reveal](index.html#section-reveal)

[Slide](deck/section-reveal.js) · [plate and graph](deck.js) · [art direction](../../art-direction.md)

```js
CracktroDeck.slide({
  id: "section-reveal",
  build({ h, plate }) {
    const conclusion = "Three separate channels run through the block. None connects to its neighbor.";
    const { el, host, mount } = plate(h, "Half section", "Three paths stay separate.", conclusion,
      ["Inspect the sealed block", "Cut down to layer 8 of 16", "Trace the three channels"]);
    const size = [44,16,28], data = new Uint8Array(44*16*28);
    for (let z = 0; z < 28; z++) for (let y = 0; y < 16; y++) for (let x = 0; x < 44; x++) {
      const distance = Math.hypot(y - 7.5, (z + 1) % 10 - 4.5);
      const inside = x >= 2 && x < 42;
      data[x + 44*(y + 16*z)] = !inside || distance > 3.5 ? 2 : distance > 2.5 ? 3 : 1;
    }
    const { scene, options } = CracktroArt.compile({
      id: "section", seed: 4, intent: { claim: conclusion, question: "Do the paths meet?", model: "explanatory" },
      cast: [{ id: "block", role: "evidence", visual: "voxels", position: [0,0,0], volume: {
        size, cellSize: .15, source: { type: "dense", size, format: "R8UI", data }, render: { quality: "low" },
        palette: { channel: { color: "#ffbd63", emission: .15 }, block: { color: "#7196ad" }, lining: { color: "#bee5ef" } },
        bind: { sliceY: { channel: "--reveal-1", from: 1, to: .5 }, emphasis: "--reveal-2" },
      } }],
      composition: { pattern: "layered-cutaway", focus: "block", depth: ["lining","channel"], height: 6.5 },
      relationships: [], style: { family: "technical-ink", motif: "parallel-lines" },
      staging: [{ id: "sealed", view: "structure" }, { id: "cut", kind: "encoding", cameraLocked: true },
        { id: "trace", hold: true }],
      accessibility: { conclusion, redundantCues: ["count","shape"] }, export: { stage: "trace", ambient: "neutral" },
    });
    return mount(CracktroDeck.scene3D(el, scene, { ...options, host }));
  },
});
```
