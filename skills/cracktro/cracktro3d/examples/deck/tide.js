/* global CracktroDeck, CracktroVoxel, study */
CracktroDeck.slide({
  id: "tide",
  graph: {
    operators: { beats: { op: "StepRise", params: { count: 2 } } },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
      reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 1800, value: 1 }],
    } },
    stepMs: 1800, stillMs: 0,
  },
  build({ h }) {
    const V = CracktroVoxel;
    const C = V.palette({ grass: "#6f9a42", moss: "#4f7d3c", sand: "#e0c98a", wet: "#a98f5c", rock: "#77716b", dark: "#1a1a26",
      sea: "#2f78b8", deep: "#235f9c", white: "#f1ece0", red: "#d2281e", lamp: "#ffe48a", glass: "#8fb4c4", roof: "#8c3b32", wood: "#7a4b26" });
    const HIGH = 1.9, LOW = -.6, AREA = { x0: -30, x1: 30, z0: -34, z1: 20 };
    const hill = (x, z, cx, cz, size, top) => top * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / size);
    const seabed = (x, z) => Math.round((hill(x, z, -7, 1, 14, 5.4) + hill(x, z, 8, -2, 9, 5) +
      1.4 * Math.exp(-((z - Math.sin(x * .3)) ** 2) / 3) * V.clamp((11 - Math.abs(x)) / 4) - 1.6) * 4) / 4;
    const land = (x, z) => {
      const y = seabed(x, z);
      return V.shade(y > 2.6 ? C.grass : y > 2 ? C.moss : y > -.3 ? C.sand : C.wet, .9 + V.hash(x, z) * .18);
    };
    const night = f => V.smooth(f.reveal(2));

    const { el, view, readout } = study(h, 4, "Voxel diorama", "Two islands?", "One.",
      "At high water a boat is the only way across. Six hours later you can walk to the lighthouse.",
      "Two voxel islands at high tide. When the water falls, a sand road joins them.", null, {
        mount: (el, host) => V.scene(el, {
          host,
          layers: { ground: 6600, sea: 3300, lamp: { capacity: 8, glow: true } },
          camera: { position: [2, 17, 27], target: [.4, .6, .4], fov: 37 },
          light: f => V.blendLight("noon", "night", night(f)),
          statics({ ground }) {
            V.terrain(ground, { ...AREA, heightAt: seabed, colorAt: land });
            ground.at(8.5, seabed(8.5, -1.5), -1.5);
            for (let i = 0; i < 4; i++) ground.box(0, .6 + i * 1.1, 0, 1.5 - i * .16, 1.1, 1.5 - i * .16, i % 2 ? C.red : C.white);
            ground.box(0, 4.55, 0, 1.5, .2, 1.5, C.dark).box(0, 5, 0, .7, .8, .7, C.glass).box(0, 5.5, 0, 1.3, .3, 1.3, C.dark).box(0, 5.8, 0, .8, .3, .8, C.roof);
            ground.at(-7, seabed(-7, 1.5), 1.5, .4).box(0, .7, 0, 2.2, 1.4, 1.6, C.white).box(0, 1.6, 0, 2.5, .5, 1.9, C.roof)
              .box(0, 2, 0, 2.5, .4, 1, C.roof).box(.3, .5, .82, .5, 1, .06, C.wood);
          },
          paint({ sea, lamp }, f) {
            const level = V.mix(HIGH, LOW, V.smooth(f.reveal(1)));
            sea.begin();
            V.terrain(sea, { ...AREA, soil: false, heightAt: () => level,
              colorAt: (x, z) => V.hash(x, z) < .3 ? C.deep : C.sea });
            sea.end();
            lamp.begin();
            const glow = night(f);
            if (glow) lamp.at(8.5, seabed(8.5, -1.5) + 5, -1.5).box(0, 0, 0, .9 * glow, .8 * glow, .9 * glow, C.lamp);
            lamp.end();
          },
        }),
      });
    const labels = ["High water: two islands", "Low water: one island", "Night: the lamp lights the way"];
    const steps = CracktroDeck.stepper(2, { el, onStep: i => { readout.textContent = labels[i]; }, describe: labels.slice(1) });
    return { group: "dark", el, ...view, ...steps,
      enter(dir) { steps.enter(dir); return view.enter(dir); },
      still: view.still,
    };
  },
});
