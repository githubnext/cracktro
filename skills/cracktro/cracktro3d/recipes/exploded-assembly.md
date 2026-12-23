# How do the parts form the whole?

Choose `3d:exploded-assembly` for a shared connector, stacked chip or
[layers composing a cube](../../starter/deck/feature-cracktro3d.js).
Reject for a bill of materials: readers need an exact lookup table.

**Map and stage.** Three plates are the parts, one pin the constraint.
(1) Establish contact. (2) Separate along the pin (`--reveal-1`).
(3) Highlight the shared corner (`--reveal-2`); Back restores the fit.
Lock orthographic `[4,3,8]` to the origin from start to finish so the aligned
holes, not perspective or a spinning assembly, explain the join.

**Still and HTML.** Step 2, two clear gaps between the three plates,
no ambient movement. “The guide pin passes through the same corner of each
plate, keeping the holes aligned as the plates separate.” Avoid detaching
the pin, claiming the gaps are real clearances, or replacing the parts.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The contact points are hidden in the stack.",
  "recipe":"exploded-assembly", "camera-purpose":"Hold the common corner in view while separating the plates.",
  "beats":["Show the stack","Separate the plates","Trace the guide pin"],
  "description":"The guide pin passes through the same corner of each plate, keeping the holes aligned as the plates separate.",
  "still":"Step 2: three plates apart on one highlighted pin."
}}
```

```text
techniques: 3d:exploded-assembly
animation: staged-transition
```

## [Run #exploded-assembly](index.html#exploded-assembly)

[Slide](deck/exploded-assembly.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "exploded-assembly",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Assembly", "One pin aligns all three plates.",
      "The guide pin passes through the same corner of each plate, keeping the holes aligned as the plates separate.",
      ["Assembled", "Separate along the pin", "Find the shared corner"]);
    const plates = [-1, 0, 1].map(i => ({
      id: `plate${i}`, position: [0, i * .38, 0],
      scale: [3.6, .36, 2.4], color: "#86a6c2",
    }));
    const scene = {
      camera: { type: "orthographic", height: 6.6, position: [4, 3, 8] },
      objects: [...plates, {
        id: "pin", geometry: "cylinder", position: [-1.4, 0, .85],
        scale: [.28, 5.25, .28], color: "#ffc158",
      }],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes }, { values }) {
        const gap = .38 + 1.55 * values["--reveal-1"];
        nodes.get("plate-1").position[1] = -gap;
        nodes.get("plate1").position[1] = gap;
        const focus = values["--reveal-2"];
        nodes.get("pin").color.set([.6 + .4 * focus, .76, .86 - .56 * focus]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Bruckner and Gröller on
occlusion; Heer and Robertson on staged correspondence; Autodesk Fusion.
