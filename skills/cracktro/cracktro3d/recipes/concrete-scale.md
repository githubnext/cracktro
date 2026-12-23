---
keywords: concrete-scale, 3D, rack space, servers, footprint, capacity
---

# How much space does this take?

Use `3d:concrete-scale` for occupied rack space; aligned lengths for server counts.

**Map and stage.** One slab per server, eight per rack.
(1) Anchor first rack. (2) `--reveal-1` → stack identical units.
(3) `--reveal-2` → move from `[-1,2,6]` (first rack) to `[3,4,10]` (origin)
to expose five more racks. (4) Give exact HTML count. Perspective shows footprint, not volume.

**Still and HTML.** Step 2, full row on the floor, no ambient marks.
“48 servers fill six racks. Each rack holds eight servers.” No unrelated
anchors, per-server scaling or clipped racks.

## Dossier and slide metadata

```json
{"spatial":{
  "candidate":true, "reason":"A server count does not show how much floor the racks occupy.",
  "recipe":"concrete-scale", "camera-purpose":"Move from one rack to the row so the audience notices six repeated footprints.",
  "beats":["Anchor on eight servers","Fill five more racks","Pull back to count"],
  "description":"Each rack holds eight servers. The first rack stays gold as five more fill the row.",
  "still":"Step 2: six racks in view, 48 servers in the heading."
}}
```

```text
techniques: 3d:concrete-scale
animation: staged-transition
```

## [Run #concrete-scale](index.html#concrete-scale)

[Slide](deck/concrete-scale.js) · [plate and graph](deck.js) · [tests](recipes.browser.test.mjs)

```js
CracktroDeck.slide({
  id: "concrete-scale",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Server floor", "48 servers fill six racks.",
      "Each rack holds eight servers. The first rack stays gold as five more fill the row.",
      ["One rack  /  8 servers", "Fill the row", "6 racks  /  48 servers"]);
    const scene = {
      camera: { position: [-1, 2, 6], target: [-3.25, 0, 0] },
      objects: [
        { id: "floor", position: [0, -1.66, 0], scale: [8.6, .14, 2.5], color: "#425e79" },
        { id: "servers", instances: 48, color: "#ffffff" },
      ],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host, antialias: false,
      update({ nodes, camera }, { values }) {
        const servers = nodes.get("servers");
        servers.count = 8 + Math.round(40 * values["--reveal-1"]);
        for (let i = 0; i < servers.count; i++) {
          const rack = Math.floor(i / 8);
          servers.instance(i, [1.3 * rack - 3.25, (i % 8 - 3.5) * .39, 0],
            rack ? [.53, .69, .82] : [1, .76, .32], [1.15, .34, 1.72]);
        }
        const back = values["--reveal-2"];
        camera.position.set([-1 + 4 * back, 2 + 2 * back, 6 + 4 * back]);
        camera.target[0] = -3.25 * (1 - back);
      },
    }));
  },
});
```

[Sources](../references.md#storytelling-evidence): Kim et al. on spatial
immersion and Yang et al. on separating experience from understanding.
