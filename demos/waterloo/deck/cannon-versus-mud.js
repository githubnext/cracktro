window.CracktroDeck.slide({
  id: "cannon-versus-mud",
  scope: true,
  css: `
    .wl-cannon-versus-mud .wl-tag.dry { --tag: #f0deb0; }
    .wl-cannon-versus-mud .wl-tag.wet { --tag: #b98a55; }
    .wl-cannon-versus-mud .wl-tag.path { --tag: #ff4a2a; font-size: 30px; padding: 8px 18px 9px; }
    .mud-dial { display: flex; align-items: center; gap: 18px; }
    .mud-dial output { min-width: 270px; color: var(--gold); font-weight: 800; }
  `,
  build({ h, C, diorama, grid, hash, mix, mix3, shade, clamp, rgb, terrain }) {
    // The guns fire along +x. Dry lane on their left (z < 0), wet lane on their right.
    const DRY = -4.5, WET = 4.5, GUN = -13, MUZZLE = GUN + 1.5, FIRST = -6.5, END = 15.6, SIZE = 1.35, EAST = Math.PI / 2;
    const RED = rgb("#ff4326"), PUDDLE = rgb("#5f7488"), RANKS = Array.from({ length: 8 }, (_, i) => -.6 + i * 2);
    let wet = 1;

    // A sketch, not ballistics: each hop is shorter than the last, and wet ground shortens them all.
    function path(w) {
      const hops = [];
      let x = FIRST, length = 6 * (1 - w) ** 1.3;
      while (length > .7 && x < END && hops.length < 7) { hops.push([x, x + length, length * .23]); x += length; length *= .84 - .3 * w; }
      return { hops, stop: Math.min(x, END) };
    }
    const lift = (route, x) => {
      if (x <= FIRST) { const t = (x - MUZZLE) / (FIRST - MUZZLE); return mix(1.02, .12, t) + .5 * t * (1 - t); }
      const hop = route.hops.find(([a, b]) => x >= a && x <= b);
      if (!hop) return .1;
      const t = (x - hop[0]) / (hop[1] - hop[0]);
      return .12 + hop[2] * 4 * t * (1 - t);
    };
    const at = t => MUZZLE + (END - MUZZLE) * t / .8;
    const dryColor = (x, z) => shade(mix3(C.cream, C.wheat, .25 + hash(x, z) * .5), .84 + hash(z, x) * .14);
    const wetColor = (x, z) => hash(x * 3, z) < .13 ? shade(PUDDLE, .9 + hash(x, z) * .2) : shade(mix3(C.mudDark, C.mud, hash(x, z)), .85 + hash(z, x) * .3);
    const outside = z => Math.abs(z) < 1 || Math.abs(z) > 8;

    function lane(army, glow, z, route, t, w) {
      const x = Math.min(at(t), route.stop), done = at(t) >= route.stop;
      for (const [i, rx] of RANKS.entries()) for (const [px, pz, , file] of grid(rx, z, 5, 1, .98, 1, -EAST)) {
        const fall = file === 2 && rx < route.stop ? (t - (rx - MUZZLE) / (END - MUZZLE) * .8) / .16 : 0;
        if (fall > 0) army.death(px, 0, pz, fall, 1.5);
        else army.soldier(px, 0, pz, -EAST, { army: "allied", scale: .98, lod: i ? 1 : 2 });
      }
      if (t <= 0) return;
      for (let d = MUZZLE; d <= x; d += .3) glow.at(d, lift(route, d), z).box(0, 0, 0, .24, .2, .24, RED);
      for (const [a] of [...route.hops, [route.stop]]) if (a <= x && a < END) {
        army.at(a, 0, z).box(0, .04, 0, .9, .1, .8, shade(mix3(C.plough, C.mudDark, w), .8));
        army.puff(a, 0, z, (t - (a - MUZZLE) / (END - MUZZLE) * .8) / .2, 1.3, { color: mix3(C.wheat, C.mud, w), light: mix3(C.cream, C.mudWet, w) });
      }
      const buried = done && route.stop < END;
      if (!buried) { if (t < 1) army.at(x, lift(route, x), z).box(0, 0, 0, .5, .5, .5, C.black); return; }
      army.at(x, 0, z).box(0, .1, 0, .5, .4, .5, C.black);
      // The fountain rises and falls once; its rim stays, so the still frame shows where the ball went in.
      const splash = clamp((t - (route.stop - MUZZLE) / (END - MUZZLE) * .8) / .55), up = Math.sin(splash * Math.PI);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4, r = .45 + hash(i) * .55 + splash * .3, y = .1 + up * (1.1 + hash(i, 2) * 2.7) * (1 - r * .3);
        const s = (.2 + hash(i, 5) * .22) * (.35 + .65 * w);
        army.box(Math.cos(a) * r, y, Math.sin(a) * r, s, s * 1.2, s, i % 3 ? C.mud : C.mudWet);
      }
    }
    // Shoulder to the wheel: `lean` tips the whole man towards his heading.
    function heave(brush, x, z, yaw, lean) {
      brush.at(x, 0, z, yaw, .98, lean);
      brush.box(-.1, .2, .04, .13, .4, .15, C.white).box(.1, .2, -.16, .13, .4, .15, C.white, .5);
      brush.figureAt(x, 0, z, yaw, .98, .36, .028, lean).box(0, .58, 0, .36, .42, .24, C.french);
      brush.box(-.22, .66, .24, .1, .1, .48, C.french).box(.22, .66, .24, .1, .1, .48, C.french).box(0, .56, -.15, .24, .24, .08, C.wood);
      brush.box(0, .87, .01, .2, .17, .2, C.skin).box(0, 1.02, .01, .3, .16, .28, C.dark).box(.12, 1.1, .08, .06, .16, .06, C.red);
    }
    function team(army, move) {
      const x = -27 + move, z = WET, pull = Math.sin(move * 5) * .05;
      for (let i = 0; i < 3; i++) for (const side of [-.62, .62])
        army.horse(x + 3.1 + i * 2, -.2, z + side, EAST, { scale: 1.12, phase: move * 1.7 + i + side, tilt: .1 + pull, color: (i + side > 1) ? C.bay : C.bayDark, mane: C.black });
      army.at(x, 0, z, EAST).box(0, .62, 4.2, .08, .08, 6.4, C.woodDark);
      army.at(x + .9, -.42, z, EAST, 1.15).box(0, .62, 0, .9, .3, .8, C.wood);
      for (const side of [-.52, .52]) for (let i = 0; i < 4; i++) army.box(side, .46, 0, .1, .92, .2, i % 2 ? C.wood : C.woodDark, i * Math.PI / 4 + move);
      army.cannon(x - 1.5, 0, z, -EAST, { scale: SIZE, sink: .5, wheel: -move });
      for (const [i, [dx, dz]] of [[-3.5, -.6], [-3.6, .5], [-1.7, -1.35], [-1.5, 1.4], [.7, 1.5], [.9, -1.5]].entries()) heave(army, x + dx, z + dz, EAST, .38 + pull * (i % 2 ? 2 : -2));
      for (let i = 0; i < 24; i++) army.at(x - 2.4 - i * .4, 0, z).box(0, .03, i % 2 ? .62 : -.62, .42, .05, .3, i % 5 ? C.mudDark : PUDDLE);
      for (let i = 0; i < 14; i++) { const t = (move * 1.3 + hash(i)) % 1; army.at(x + 2.6 + i % 7 * .8 - t * .5, Math.sin(t * Math.PI) * .6, z + (i % 2 ? 1.05 : -1.05)).box(0, 0, 0, .16, .16, .16, C.mudWet); }
    }

    const verdict = () => wet > .82 ? "buried where it lands" : wet > .42 ? "a hop or two, then stops" : "skips on";
    const output = h("output", { for: "mud-range" }, verdict());
    const range = h("input", { id: "mud-range", type: "range", min: "0", max: "100", step: "5", value: "100", "aria-label": "Near lane, from dry to wet", "aria-valuetext": verdict() });
    const dial = h("div", { class: "wl-controls mud-dial", role: "group", "aria-label": "Change the ground in the near lane" },
      h("span", {}, "Near lane: dry"), range, h("span", {}, "wet"), output);
    const slide = diorama({
      id: "cannon-versus-mud", group: "road", kicker: "Two lanes, one difference", title: "Mud swallows your best weapon",
      alt: "Two firing lanes side by side, a pale dry one and a dark wet one, each with a cannon and eight ranks of soldiers",
      first: 600, ms: 3600, controls: [dial],
      foot: "A sketch of the idea. The hops are drawn short and high; it is not a measurement.",
      notes: [
        { at: 1, to: 1, title: "Beautiful daughters", text: "Napoleon trained as a gunner. He called his 12-pounders, guns that fire a 12-pound ball, his belles filles: his beautiful daughters." },
        { at: 2, to: 2, title: "How wet was the ground?", text: "Major Tyrwhitt Drake described thick, clayey mud after overnight rain. We think the topsoil was very soft, perhaps near saturation in patches. Soft soil can give way and trap a ball instead of sending it back up. Not every shot stuck." },
        { at: 3, to: 4, title: "Fifteen men, six horses", text: "That is the crew and the team for one 12-pounder." },
        { at: 5, title: "Was it really the mud?", text: "Historians disagree about how much mud mattered. One argument: a few hours could not dry the field, and Wellington's ridge protected his men more. The slider compares sketches. It shows neither a measured saturation percentage nor a cutoff where balls stop bouncing." },
      ],
      beats: [
        { light: "noon", cam: { p: [-29.5, 8.6, 0], t: [-3, -2, 0], f: 38 }, say: "Same gun, same powder, same solid iron ball. Only the ground is different." },
        { when: "Dry", cam: { p: [-8, 19, 24.5], t: [1.2, .2, -3.4], f: 34 }, say: "The ball skips. It hits hard ground, bounces low and runs on through rank after rank.",
          alt: "Dry lane from the side. A red trail bounces along the ground and leaves a gap in every rank." },
        { when: "Wet", cam: { p: [-8, 19, 33.5], t: [1.2, .2, 5.2], f: 34 }, say: "The ball stops. Soft ground swallows it where it lands. Every rank behind it still stands.",
          alt: "Wet lane from the side. The red trail ends in a fountain of mud in front of the first rank." },
        { when: "Wet", cam: { p: [-19.6, 3.9, 13.4], t: [-12.2, .7, 4.6], f: 33 }, say: "The gun sinks. Barrel, carriage and limber (its front cart) weigh about two tonnes. The crew has to heave.",
          alt: "Close view of the wet gun. The wheels are in mud up to the hubs and the crew pushes." },
        { when: "Wet", cam: { p: [-31, 6.2, 18.5], t: [-22.2, .4, 5.4], f: 36 }, say: "Every move slows. Six horses strain to drag one gun forward.",
          alt: "Six horses and six men drag a second gun through deep mud." },
        { when: "Both", cam: { p: [-7, 37, 48], t: [4.6, 0, 4.6], f: 27 }, say: "The bounce is the weapon. A ball that skips threatens every rank. A ball that sticks threatens one spot.",
          alt: "Both lanes in one frame. The dry trail skips through all eight ranks. The wet trail stops before the first." },
      ],
      labels: [
        { at: [0, 0], text: "Dry ground", cls: "dry", pos: [GUN + 1, 2.4, DRY] }, { at: [0, 0], text: "Wet ground", cls: "wet", pos: [GUN + 1, 2.4, WET] },
        { at: [1, 1], text: "Your gun", cls: "fr", pos: [GUN, 2.2, DRY] }, { at: [1, 1], text: "A gap in every rank", cls: "path", pos: [4.4, 3.4, DRY] },
        { at: [2, 2], text: "Your gun", cls: "fr", pos: [GUN, 2.2, WET] }, { at: [2, 2], text: "One fountain of mud", cls: "path", pos: [FIRST, 2.6, WET] },
        { at: [2, 2], text: "Nobody hit", cls: "al", pos: [6.4, 2.2, WET] },
        { at: [3, 3], text: "In to the hubs", cls: "wet", pos: [GUN + .4, 1.05, WET] }, { at: [4, 4], text: "One gun", cls: "fr", pos: [-23.6, 2.2, WET] }, { at: [4, 4], text: "Six horses", cls: "plain", pos: [-18.2, 1.75, WET] },
        { at: [5], text: "Dry: skips on", cls: "path", pos: [8.6, 2.3, DRY] },
        { at: [5], text: "Wet: buried", cls: "path", pos: () => [Math.min(path(wet).stop, 7.5), 2.5, WET] },
      ],
      onBeat(n) { dial.hidden = n !== 5; if (!n && wet !== 1) { range.value = "100"; choose(); } },
      layers: ["ground", "army", "glow"], capacity: { ground: 5200, army: 3600, glow: 260 },
      statics({ ground }) {
        const flat = (x, z) => Math.abs(z) > 8 && Math.abs(z) < 9 || Math.abs(z) < 1 ? .25 : outside(z) ? Math.round((.25 + Math.max(0, Math.abs(z) - 11) * .12 + hash(x, z) * .2) * 4) / 4 : 0;
        terrain(ground, { x0: -38, x1: 32, z0: -24, z1: 1, heightAt: flat, soil: false,
          colorAt: (x, z) => outside(z) ? shade(mix3(C.grass, C.rye, hash(Math.floor(x / 5), Math.floor(z / 3)) * .7), .84 + hash(x, z) * .2) : dryColor(x, z) });
        terrain(ground, { x0: -38, x1: 32, z0: 8, z1: 30, heightAt: flat, soil: false, colorAt: (x, z) => shade(mix3(C.grass, C.rye, hash(Math.floor(x / 5), Math.floor(z / 3)) * .7), .84 + hash(x, z) * .2) });
        for (let i = 0; i < 26; i++) { const x = -36 + i * 2.7 + hash(i), z = -17 - hash(i, 2) * 6; ground.tree(x, flat(x, z), z, 1 + hash(i, 3) * .7, i); }
      },
      paint({ army, glow }, k) {
        const w = mix(1, wet, k.shot(5)), dry = path(0), soft = path(w), again = k(5, .1, .95);
        army.begin(); glow.begin();
        for (let x = -38; x < 32; x++) for (let z = 1; z < 8; z++)
          army.at(x + .5, 0, z + .5).box(0, -.2, 0, 1, .4, 1, mix3(dryColor(x + .5, z - 8.5), wetColor(x + .5, z + .5), w));
        lane(army, glow, DRY, dry, k(1), 0);
        lane(army, glow, WET, soft, k(2), w);
        const effort = k(3), sink = .5 * k.shot(3) * w, rock = Math.sin(effort * Math.PI * 5) * .13 * (1 - effort * .4) * +(effort > 0 && effort < 1);
        const kick = t => Math.max(0, Math.sin(clamp(t / .35) * Math.PI)) * .7;
        army.cannon(GUN, 0, DRY, EAST, { scale: SIZE, recoil: kick(k(1)) });
        army.cannon(GUN, 0, WET, EAST, { scale: SIZE, recoil: kick(k(2)), sink: .08 * w + sink - Math.max(0, rock), tilt: rock * .4 });
        const push = .1 + (effort > 0 ? .3 + rock * 1.4 : 0);
        for (const [dx, dz] of [[-2.3, -.5], [-2.4, .45], [-1, -1.35], [-.9, 1.4]]) {
          army.soldier(GUN + dx, 0, DRY + dz, EAST, { scale: .98, lod: 2, pose: "none" });
          if (k.shot(3) > .5 && w > .5) heave(army, GUN + dx + .35, WET + dz * .95, EAST, push);
          else army.soldier(GUN + dx, 0, WET + dz, EAST, { scale: .98, lod: 2, pose: "none" });
        }
        if (sink > .1) for (let i = 0; i < 20; i++) {
          const a = i * 1.26, side = i % 2 ? .66 : -.66;
          army.at(GUN + Math.cos(a) * .72, 0, WET + side + Math.sin(a) * .24).box(0, .07, 0, .32, .1 + hash(i) * .22, .26, i % 3 ? C.mud : C.mudWet);
        }
        army.shot(GUN + 1.5, .95, DRY, EAST, k(1) * 2.4, 2.4); army.shot(GUN + 1.5, .9, WET, EAST, k(2) * 2.4, 2.4);
        // In the last view both guns fire once more, along the trails already drawn.
        if (again > 0 && again < 1) for (const [z, route] of /** @type {const} */ ([[DRY, dry], [WET, soft]])) {
          const x = Math.min(at(again), route.stop);
          if (x < END) army.at(x, lift(route, x), z).box(0, 0, 0, .62, .62, .62, C.black);
          army.shot(GUN + 1.5, .95, z, EAST, again * 2.2, 2.4);
        }
        if (k.raw[4] > 0 && k.shot(5) < .9) team(army, k(4) * 1.8);
        army.end(); glow.end();
      },
    });
    const wetTag = [...slide.el.querySelectorAll(".wl-tag")].at(-1);
    function choose() {
      wet = range.valueAsNumber / 100;
      const text = verdict();
      output.textContent = text; range.setAttribute("aria-valuetext", text);
      wetTag.textContent = wet > .82 ? "Wet: buried" : wet > .42 ? "Soft: stops short" : "Dry enough: skips on";
      slide.redraw();
    }
    range.addEventListener("input", choose);
    return slide;
  },
});
