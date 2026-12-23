# What is happening inside?

Choose `3d:cutaway-peel` for a stuck internal stage behind a shell. Reject
for throughput by stage; a flat comparison isolates the slowest rate.

**Map and stage.** Belt = flow direction, vertical gate = block, three
parcels = pending work. (1) Establish the closed housing. (2) Raise the
front and lid as one on `--reveal-1`. (3) Inspect the parcels on `--reveal-2`.
Hold orthographic `[2,2,9]` on `[0,.6,0]` throughout: the stationary bed
shows the queue was already there.

**Still and HTML.** Step 2, housing parked overhead; no ambient belt motion.
“Three parcels are stuck to the left of the gate. The outgoing belt on the
right is empty.” Avoid transparent clutter, a lid still covering the gate
or animating parcels through the supposed blockage.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The housing hides a blocked stage.",
  "recipe":"cutaway-peel", "camera-purpose":"Keep the belt fixed so lifting the cover exposes the existing queue.",
  "beats":["Establish the housing","Lift the cover","Inspect the queue"],
  "description":"Three parcels are stuck to the left of the gate. The outgoing belt on the right is empty.",
  "still":"Step 2: cover up, three parcels exposed."
}}
```

```text
techniques: 3d:cutaway-peel
animation: staged-transition
```

## [Run #cutaway-peel](index.html#cutaway-peel)

[Slide](deck/cutaway-peel.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "cutaway-peel",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Inside the feeder", "The gate is shut.",
      "Three parcels are stuck to the left of the gate. The outgoing belt on the right is empty.",
      ["Closed housing", "Lift the cover", "Inspect the three waiting parcels"]);
    const scene = {
      camera: { type: "orthographic", position: [2, 2, 9], height: 6.3, target: [0, .6, 0] },
      objects: [
        { id: "belt", position: [0, -.85, 0], scale: [6, .32, 2], color: "#57728c" },
        { id: "gate", position: [.72, 0, 0], scale: [.22, 1.42, 1.95], color: "#a5bed3" },
        ...[0, 1, 2].map(i => ({
          id: `parcel${i}`, position: [-2.1 + i, -.25, 0],
          scale: [.88, .88, .88], color: "#ffc158",
        })),
        { id: "cover", color: "#799ab6", position: [0, .28, 1.1], scale: [6.1, 2, .2] },
        { id: "lid", color: "#92b0cb", position: [0, 1.2, 0], scale: [6.1, .16, 2.2] },
      ],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes }, { values }) {
        const lift = 1.67 * values["--reveal-1"];
        nodes.get("cover").position[1] = .28 + lift;
        nodes.get("lid").position[1] = 1.2 + lift;
        const focus = values["--reveal-2"];
        for (let i = 0; i < 3; i++)
          nodes.get(`parcel${i}`).color.set([.6 + .4 * focus, .76, .86 - .56 * focus]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Li et al. on preserving
context in cutaways; Conlen et al. on staging the reveal.
