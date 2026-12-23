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
