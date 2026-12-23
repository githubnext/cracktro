# Where is the important part?

Choose `3d:guided-spatial-tour` to locate a relay within a board. Reject
for finding a part number: index it in a searchable list.

**Map and stage.** Board = system, notch = orientation, front center component
= relay. (1) Establish perspective `[3,6,8]` targeting the origin.
(2) Move from overview to `[1,3,5]` targeting `[0,0,1.25]` on `--reveal-1`
so the audience notices the row behind the notch. (3) Highlight and inspect
on `--reveal-2`. (4) Move from close-up to the starting view on `--reveal-3`
so the audience notices the relay's place relative to the other nine parts.

**Still and HTML.** Step 3, overview with relay highlighted. “Find the notch on
the board’s front edge. The relay is the first component behind it, not in the
back row.” No ambient drift. Avoid losing the notch, reversing left and right
or clearing the emphasis on the return.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"The relay needs a landmark on the larger board.",
  "recipe":"guided-spatial-tour", "camera-purpose":"Move from board to notch and back so the audience notices which relay sits immediately behind it.",
  "beats":["Orient the board","Approach the notch","Highlight the relay","Return to the whole board"],
  "description":"Find the notch on the board’s front edge. The relay is the first component behind it, not in the back row.",
  "still":"Step 3: the overview retains the gold relay and notch."
}}
```

```text
techniques: 3d:guided-spatial-tour
animation: staged-transition
```

## [Run #guided-spatial-tour](index.html#guided-spatial-tour)

[Slide](deck/guided-spatial-tour.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "guided-spatial-tour",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Wayfinding", "The relay sits by the notch.",
      "Find the notch on the board’s front edge. The relay is the first component behind it, not in the back row.",
      ["Map the board", "Approach the notch", "Locate the relay", "Place it in context"]);
    const scene = {
      camera: { position: [3, 6, 8] },
      objects: [
        { id: "board", scale: [7, .24, 4], position: [0, -.2, 0], color: "#44617c" },
        ...[-1, 1].map(i => ({
          id: `edge${i}`, scale: [3.15, .24, .5],
          position: [i * 1.925, -.2, 2.25], color: "#7594ae",
        })),
        ...Array.from({ length: 10 }, (_, i) => ({
          id: `part${i}`, position: [1.35 * (i % 5 - 2), .35, i < 5 ? 1 : -1],
          color: "#9cb4c9", scale: [.88, .85, .94],
        })),
      ],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host, antialias: false,
      update({ nodes, camera }, { values }) {
        const zoom = values["--reveal-1"] - values["--reveal-3"];
        camera.position.set([3 - 2 * zoom, 6 - 3 * zoom, 8 - 3 * zoom]);
        camera.target[2] = 1.25 * zoom;
        const focus = values["--reveal-2"];
        nodes.get("part2").color.set([.61 + .39 * focus, .71, .79 - .55 * focus]);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Treves and Skarlatidou on
path and duration; Wang et al. on camera planning.
