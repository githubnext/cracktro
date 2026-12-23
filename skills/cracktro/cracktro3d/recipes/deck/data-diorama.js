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
