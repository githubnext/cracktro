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
