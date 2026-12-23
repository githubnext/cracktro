CracktroDeck.slide({
  id: "hidden-depth-reveal",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Sight lines", "Nine faces hide 27 cubes.",
      "Two more layers sit behind the front nine. The stack is three cubes deep.",
      ["Face on", "Look past the edge"]);
    const objects = Array.from({ length: 27 }, (_, i) => ({
      id: `cube-${i}`,
      position: [i % 3 - 1, Math.floor(i / 3) % 3 - 1, 1 - Math.floor(i / 9)],
      scale: [.94, .94, .94],
      color: i < 9 ? "#88a5bd" : "#ffc158",
    }));
    const scene = {
      camera: { type: "orthographic", height: 5.6, position: [0, 0, 6] },
      objects,
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ camera }, { values }) {
        const tilt = values["--reveal-1"];
        camera.position.set([6 * tilt, 3 * tilt, 6]);
      },
    }));
  },
});
