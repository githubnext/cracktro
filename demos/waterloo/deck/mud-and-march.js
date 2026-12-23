window.CracktroDeck.slide({
  id: "mud-and-march",
  scope: true,
  css: `
    .wl-mud-and-march .wl-foot { display: none; }
    .wl-mud-and-march .mud-split { position: absolute; left: 954px; top: 0; bottom: 0; width: 12px; background: var(--ink); }
    .wl-mud-and-march :is(.wl-head,.mud-answer) { top: 72px; width: 800px; max-width: 800px; padding: 30px 40px 36px; transition: opacity .5s; }
    .wl-mud-and-march .wl-head { left: 77px; }
    .wl-mud-and-march .mud-answer { position: absolute; left: 1043px; color: var(--gold); }
    .wl-mud-and-march :is(.wl-head h2,.mud-answer) { font-size: 84px; line-height: 1.04; font-weight: 800; text-wrap: balance; }
    .wl-mud-and-march .wl-head h2::after { content: "."; }
    .wl-mud-and-march[data-step="0"] :is(.wl-head,.mud-answer), .wl-mud-and-march[data-step="1"] .mud-answer { opacity: 0; }
  `,
  build({ h, C, diorama, mix3, smooth, hash, shade, terrain }) {
    const SINK = .14, COLUMN = 5.1;
    const mud = (x, z) => Math.round((Math.sin(x * 1.1 + z * .23) * .13 + Math.sin(z * .8 + x * .4) * .13) * 8) / 8;
    const at = (x, z) => mud(Math.floor(x) + .5, Math.floor(z) + .5);
    const tone = (x, z) => shade(mix3(C.mud, C.mudWet, hash(x, z)), .82 + hash(z, x) * .4);
    const ranks = [];
    for (let r = 0; r < 22; r++) for (let c = 0; c < 7; c++) ranks.push([COLUMN + (c - 3) * 1.12 + (hash(r, c) - .5) * .14, 6.4 - r * 1.55 + (hash(c, r) - .5) * .2, r, c]);
    const slide = diorama({
      id: "mud-and-march", group: "finale", title: "You waited for the mud to dry",
      alt: "One muddy field at sunset, split down the middle",
      ms: 4200, first: 400, infantry: true,
      disc: { at: [0, .075, -1], size: .2 },
      beats: [
        { light: "evening", cam: { p: [0, 2.5, 15], t: [0, 3.35, 0], f: 36 }, say: "",
          alt: "One muddy field at sunset, split down the middle. On the left, the French command standard, a gold-edged tricolour, stands fixed beside a cannon sunk to its axle. On the right, the mud is empty." },
        { light: "dusk", say: "You waited for the mud to dry." },
        { say: "Blücher marched through it.",
          alt: "The same field. On the left, the gold-edged French tricolour stays fixed beside the sunken cannon. On the right, a deep Prussian column with yellow flags marches through the same mud towards you." },
      ],
      layers: ["ground", "army"], capacity: { ground: 4400, army: 3600 },
      statics({ ground }) {
        terrain(ground, { x0: -26, x1: 26, z0: -34, z1: 13, base: -1.2, heightAt: mud, colorAt: tone, soil: false });
        // Puddles hold the colour of the sky, so the field reads as wet on both sides.
        for (let i = 0; i < 90; i++) {
          const x = (hash(i, 1) - .5) * 30, z = 11 - hash(i, 2) * 40, w = .7 + hash(i, 3) * 1.5;
          ground.at(x, at(x, z) + .03, z).box(0, 0, 0, w, .05, .3 + hash(i, 4) * .5, i % 3 ? [.86, .5, .36] : [.62, .38, .42]);
        }
      },
      paint({ army }, k) {
        army.begin();
        const gx = -5.5, gz = .8;
        army.cannon(gx, at(gx, gz) + .1, gz, -1.95, { scale: 2.8, sink: .95, tilt: -.34 });
        for (let i = 0; i < 22; i++) {
          const a = i / 22 * Math.PI * 2, r = 1.15 + hash(i, 5) * .5, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r * 1.15;
          army.at(x, at(gx, gz), z, a).box(0, .06, 0, .5 + hash(i) * .3, .3 + hash(i, 2) * .3, .5, i % 2 ? C.mud : C.mudDark);
        }
        const ex = -2.2, ez = 2.4;
        army.shadow(ex + .2, at(ex, ez), ez, 1.2, 1.1, C.mud);
        army.emperor(ex, at(ex, ez) - .08, ez, Math.PI, 1.9);

        const come = smooth(k(2, 0, .96));
        if (k.raw[2] > 0) for (const [x, z, r, c] of ranks) {
          const pz = z - (1 - come) * 34;
          if (pz < -33) continue;
          // Marching is a function of distance, so the last frame is caught in mid-stride.
          const phase = pz + (c % 2 ? .22 : 0) + .1, y = at(x, pz) - SINK;
          army.soldier(x, y, pz, 0, { army: "prussian", scale: 1.42, phase, lod: r < 5 ? 2 : 1 });
          if (r < 4) for (let j = 0; j < 3; j++) {
            const lift = Math.abs(Math.sin(phase * 7 + j)) * .32;
            army.at(x, at(x, pz), pz).box((hash(c, j) - .5) * .8, .08 + lift, .25 + hash(r, j) * .3, .13, .13, .13, j % 2 ? C.mudWet : C.mudDark);
          }
        }
        if (k.raw[2] > 0) for (const [x, z] of [[COLUMN - 2.8, 1.1], [COLUMN + 1.7, -2], [COLUMN - .6, -8.2], [COLUMN + 2.6, -13]]) {
          const pz = z - (1 - come) * 34;
          if (pz > -33) army.flag(x, at(x, pz) - SINK, pz, 0, "prussian", 1.75);
        }
        army.end();
      },
    });
    slide.el.append(h("div", { class: "mud-split", "aria-hidden": "true" }), h("p", { class: "wl-panel mud-answer" }, "Blücher marched through it."));
    return slide;
  },
});
