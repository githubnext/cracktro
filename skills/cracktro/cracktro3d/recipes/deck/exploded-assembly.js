CracktroDeck.slide({
  id: "exploded-assembly",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Assembly", "One pin aligns all three plates.",
      "The guide pin passes through the same corner of each plate, keeping the holes aligned as the plates separate.",
      ["Assembled", "Separate along the pin", "Find the shared corner"]);
    const plates = [-1, 0, 1].map(i => ({
      id: `plate${i}`, position: [0, i * .38, 0],
      scale: [3.6, .36, 2.4], color: "#86a6c2",
    }));
    const scene = {
      camera: { type: "orthographic", height: 6.6, position: [4, 3, 8] },
      objects: [...plates, {
        id: "pin", geometry: "cylinder", position: [-1.4, 0, .85],
        scale: [.28, 5.25, .28], color: "#ffc158",
      }],
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes }, { values }) {
        const gap = .38 + 1.55 * values["--reveal-1"];
        nodes.get("plate-1").position[1] = -gap;
        nodes.get("plate1").position[1] = gap;
        const focus = values["--reveal-2"];
        nodes.get("pin").color.set([.6 + .4 * focus, .76, .86 - .56 * focus]);
      },
    }));
  },
});
