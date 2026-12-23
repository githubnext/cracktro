# How does an actor traverse the system?

Choose `3d:spatial-process` when elevation or a fork matters, as with
[a write sent to separate replicas](../examples/deck/replicas.js).
Reject for a list of function calls with no meaningful spatial constraints.

**Map and stage.** One parcel is the actor; the lift connects levels and the
lower track is the obstacle. (1) Establish both tracks. (2) Follow the lift
on `--reveal-1`. (3) Stop directly over the crossing on `--reveal-2`.
(4) Deliver on `--reveal-3`. Keep orthographic `[5,9,8]` aimed at the origin
throughout so clearance and both endpoints stay visible.

**Still and HTML.** Step 3, parcel at the far end, lift still up. “A lift
raises the parcel above the lower track. It crosses without entering the
traffic below.” No ambient parcel motion. Avoid a cut to a different actor,
an apparent collision in projection or a racing follow camera.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The crossing only works at a different elevation.",
  "recipe":"spatial-process", "camera-purpose":"Hold both levels in view to show that their paths do not collide.",
  "beats":["Locate both tracks","Ride the lift","Cross overhead","Reach the exit"],
  "description":"A lift raises the parcel above the lower track. It crosses without entering the traffic below.",
  "still":"Step 3: parcel at the exit, above the crossing."
}}
```

```text
techniques: 3d:spatial-process
animation: staged-transition
```

## [Run #spatial-process](index.html#spatial-process)

[Slide](deck/spatial-process.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "spatial-process",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Parcel route", "The upper belt clears the crossing.",
      "A lift raises the parcel above the lower track. It crosses without entering the traffic below.",
      ["Two crossing tracks", "Ride the lift", "Cross above traffic", "Reach the far side"]);
    const scene = {
      camera: { type: "orthographic", height: 8.6, position: [5, 9, 8] },
      objects: [
        { id: "track", color: "#6587a6", scale: [1.2, .2, 7], position: [0, -1.3, 0] },
        { id: "bridge", color: "#94afc5", scale: [4.8, .2, 1.2], position: [.6, .62, 0] },
        { id: "lift", color: "#567891", scale: [1.2, .2, 1.2], position: [-2.4, -1.3, 0] },
        { id: "parcel", color: "#ffc158", scale: [.9, .9, .9] },
      ],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes }, { values }) {
        const y = -1.3 + 1.92 * values["--reveal-1"];
        const x = -2.4 + 2.4 * (values["--reveal-2"] + values["--reveal-3"]);
        nodes.get("lift").position[1] = y;
        nodes.get("parcel").position.set([x, y + .55, 0]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Segel and Heer on narrative
sequence; Heer and Robertson on preserving correspondence.
