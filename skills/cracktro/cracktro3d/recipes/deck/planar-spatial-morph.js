CracktroDeck.slide({
  id: "planar-spatial-morph",
  build({ h, plate }) {
    const { el, host, mount } = plate(h, "Topography", "Two peaks share a saddle.",
      "Peaks at strips 3 and 7 rise 4 units. Strip 5 connects them at 2 units, a dip hidden in the map.",
      ["Map the footprint", "Tilt to the horizon", "Raise the terrain", "Read the profile"]);
    const heights = [1, 2, 4, 3, 2, 3, 4, 2, 1];
    const scene = {
      camera: { type: "orthographic", height: 6.5, position: [0, 8, .01] },
      objects: heights.map((height, i) => ({
        id: `cell${i}`, scale: [.82, .1, 2], position: [(i - 4) * .84, 0, 0],
        color: height === 4 ? "#ffc158" : "#86a6c2",
      })),
    };
    return mount(CracktroDeck.scene3D(el, scene, {
      host,
      update({ nodes, camera }, { values }) {
        // Serialize overlapping reveals so the camera holds throughout extrusion.
        const phase = values["--reveal-1"] + values["--reveal-2"] + values["--reveal-3"];
        const tilt = Math.min(1, phase), project = Math.max(0, phase - 2);
        const rise = Math.min(1, Math.max(0, phase - 1));
        camera.position.set([0, 8 - 4 * tilt - 4 * project, .01 + 8 * tilt]);
        heights.forEach((height, i) => {
          const tile = nodes.get(`cell${i}`);
          tile.scale[1] = .1 * (1 - rise) + height * rise;
          tile.position[1] = tile.scale[1] / 2 - 2 * rise;
        });
      },
    }));
  },
});
