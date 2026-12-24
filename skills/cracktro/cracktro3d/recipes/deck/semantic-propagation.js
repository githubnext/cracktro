CracktroDeck.slide({
  id: "semantic-propagation",
  build({ h, plate }) {
    const { host, mount } = plate(h, "Four-neighbor model", "Two hops reach 13 sites.",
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
    const { scene, options } = CracktroVoxels.compile({
      scene: { camera: { type: "orthographic", position: [3,9,6], height: 7.6, target: [0,-.5,0] } },
      volumes: [{ id: "sites", size: [16,8,16], cellSize: .33, channels: ["material","story"],
        palette: { quiet: { color: "#6591b1" }, alert: { color: "#ff9867", emission: .1 } },
        source: { type: "cells", cells: [] }, maxPatches: 4, render: { quality: "low", highlight: 1 } }],
    }, { host, snapshot({ values }) {
      return states[Math.round(values["--reveal-1"] + values["--reveal-2"])];
    } });
    return mount(scene, options);
  },
});
