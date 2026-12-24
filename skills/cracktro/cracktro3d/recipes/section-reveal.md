---
keywords: section-reveal, 3D, cross section, sliceY, shell, hidden paths
---

# Do the hidden paths connect?

Use `3d:section-reveal` to connect shell and cross section; otherwise prefer a flat plan.

**Map and stage.** Use one evidence object. (1) Show the sealed exterior.
(2) Lock the view and lower `sliceY` from 1 to .5 to expose layer 8 of 16
and the channel separators. (3) Emphasize channels, not walls. Preserve
the authored palette, spacing and data.

**Still and HTML.** Step 2, halfway cut. Trace unbroken separators.
Name three separate bands in HTML. No transparency, camera motion or color-only cues.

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
