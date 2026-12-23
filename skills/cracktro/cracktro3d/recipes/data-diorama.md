# How does the simulated system behave?

Choose `3d:data-diorama` when a population fills a space. Reject for comparing
waiting-time probabilities: use aligned distributions. For live or stochastic
models use [accepted worker snapshots](../examples/deck/backlog.js), not a
second simulation in the renderer.

**Map and stage.** One cylinder = one waiting passenger; a movable barrier =
the second gate. (1) Establish 18 waiting. (2) Open the barrier on `--reveal-1`.
(3) Inspect the next discrete snapshot at the end of `--reveal-2`, not a
fractional passenger count. Fixed orthographic `[3,8,6]` targeting the hall
center throughout keeps floor occupancy comparable.

**Still and HTML.** Step 2, six at the gates, rear aisle clear. “In this
illustrative run, two gates each serve six people. With no arrivals, 18
waiting become 6.” No ambient displacement. Avoid mistaking this worked
example for a forecast, accumulating deltas or sampling wall time.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The point is how much of the aisle becomes usable.",
  "recipe":"data-diorama", "camera-purpose":"Hold the floor outline steady to compare occupied space.",
  "beats":["Show 18 waiting","Open the second gate","Inspect the clear aisle"],
  "description":"In this illustrative run, two gates each serve six people. With no arrivals, 18 waiting become 6.",
  "still":"Step 2: six waiting at two gates, rear aisle clear."
}}
```

```text
techniques: 3d:data-diorama
animation: staged-transition
```

## [Run #data-diorama](index.html#data-diorama)

[Slide](deck/data-diorama.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "data-diorama",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Queue model", "A second gate clears the aisle.",
      "In this illustrative run, two gates each serve six people. With no arrivals, 18 waiting become 6.",
      ["18 waiting", "Open the second gate", "After one round  /  6 waiting"]);
    const scene = {
      camera: { type: "orthographic", height: 7.4, position: [3, 8, 6] },
      objects: [
        { id: "hall", scale: [4.4, .16, 7], position: [0, -.1, 0], color: "#486783" },
        { id: "gate", scale: [1.7, .85, .18], position: [.98, .43, -2.85], color: "#abc2d6" },
        { id: "divider", scale: [.2, .9, 1.25], position: [0, .45, -2.85], color: "#abc2d6" },
        { id: "people", geometry: "cylinder", instances: 18, color: "#ffffff" },
      ],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host, antialias: false,
      update({ nodes }, { values }) {
        nodes.get("gate").position[0] = .98 + 1.7 * values["--reveal-1"];
        const queue = nodes.get("people");
        const served = values["--reveal-2"] === 1 ? 2 * 6 : 0;
        queue.count = 18 - served;
        for (let i = 0; i < queue.count; i++)
          queue.instance(i, [(i % 3 - 1) * 1.14, .42, Math.floor(i / 3) - 2],
            [1, .76, .32], [.68, .84, .68]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Segel and Heer on staging;
Yang et al. on interpreting spatial data videos.
