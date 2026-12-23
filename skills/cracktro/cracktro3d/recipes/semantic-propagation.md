# How far does one alert travel?

Choose `3d:semantic-propagation` when adjacency explains *which* sites
change. If only the total matters, use an HTML count or a flat series.

**Map and stage.** This is a bounded illustrative model, not live data.
Each site has four possible neighbors; diagonal hops are forbidden.
Compute all three accepted states once. (1) Start at the center. (2) Reach
the four neighbors. (3) Reach eight more sites. The StepRise sample selects
an absolute revision in either direction. Height and the alert material
encode the same state. The origin stays highlighted; no decorative motion
moves the sites or advances the model.

**Still and HTML.** Step 2, one raised diamond surrounded by quiet sites.
Keep the rule and the exact 13 of 25 in HTML. Never count rendered frames
or turn independent random colors into a claim about propagation.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"Neighbor distance determines the shape of the reached population.",
  "recipe":"semantic-propagation", "camera-purpose":"Keep the origin and the grid fixed so the expanding boundary can be compared.",
  "beats":["Identify the origin","Reach the four immediate neighbors","Count the second ring"],
  "description":"An alert moves one site per hop, never diagonally. After two hops, 13 of 25 sites have it.",
  "still":"Step 2: thirteen raised sites, twelve quiet sites."
}}
```

```text
techniques: 3d:semantic-propagation
animation: staged-transition
```

## [Run #semantic-propagation](index.html#semantic-propagation)

[Slide](deck/semantic-propagation.js) · [plate and graph](deck.js) · [snapshot contract](../../voxels.md#accepted-snapshot-patches)

```js
CracktroDeck.slide({
  id: "semantic-propagation",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Four-neighbor model", "Two hops reach 13 sites.",
      "An alert moves one site per hop, never diagonally. After two hops, 13 of 25 sites have it.",
      ["Origin only: 1 of 25", "One hop: 5 of 25", "Two hops: 13 of 25"]);
    const states = [0,1,2].map(revision => {
      const bricks = Array.from({ length: 4 }, (_, i) => ({
        volume: "sites", coord: [i & 1, 0, i >> 1], data: new Uint8Array(1024),
      }));
      for (let z = 1; z < 15; z++) for (let x = 1; x < 15; x++) {
        if (!(x % 3) || !(z % 3)) continue;
        const hops = Math.abs(Math.floor(x/3)-2) + Math.abs(Math.floor(z/3)-2);
        const reached = hops <= revision;
        const { data } = bricks[(x >> 3) + 2*(z >> 3)];
        for (let y = 0; y < (reached ? 5 : 2); y++) {
          const i = 2*((x & 7) + y*8 + (z & 7)*64);
          data[i] = reached ? 2 : 1;
          data[i+1] = reached ? hops + 1 : 0;
        }
      }
      return { revision, bricks };
    });
    let accepted = states[0];
    const { scene, options } = CracktroVoxels.compile({
      scene: { camera: { type: "orthographic", position: [3,9,6], height: 7.6, target: [0,-.5,0] } },
      volumes: [{ id: "sites", size: [16,8,16], cellSize: .33, channels: ["material","story"],
        palette: { quiet: { color: "#6591b1" }, alert: { color: "#ff9867", emission: .1 } },
        source: { type: "cells", cells: [] }, maxPatches: 4, render: { quality: "low", highlight: 1 } }],
    }, { host, snapshot: () => accepted });
    const view = CracktroDeck.scene3D(el, scene, options);
    return mount({ ...view, tick(time, frame) {
      const v = frame?.values;
      accepted = states[Math.round((v?.["--reveal-1"] ?? 0) + (v?.["--reveal-2"] ?? 0))];
      view.tick(time, frame);
    } });
  },
});
```
