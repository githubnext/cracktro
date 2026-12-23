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
