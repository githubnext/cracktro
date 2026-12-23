window.CracktroDeck.slide({
  id: "two-battles-at-once",
  scope: true,
  css: `
    .prussian-hours { display: grid; gap: 14px; padding: 22px 28px 24px; }
    .prussian-hours button { width: 100%; padding: 12px 16px; border: 4px solid #f2c230; background: #101018; color: #fff; font: inherit; font-size: 25px; font-weight: 700; line-height: 1.25; cursor: pointer; text-align: left; }
    .prussian-hours button[aria-pressed="true"] { background: #f2c230; color: #1b1405; }
    .prussian-hours button:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
    .prussian-hours section { display: grid; gap: 8px; }
    .prussian-hours h3 { font-size: 25px; line-height: 1.2; }
    .prussian-hours ol { display: flex; gap: 5px; list-style: none; }
    .prussian-hours li { width: 45px; height: 45px; display: grid; place-items: center; background: #8ea4ff; color: #0c1030; font-size: 25px; font-weight: 800; line-height: 1; }
    .prussian-hours li[data-prussian] { background: #f2c230; color: #101018; }
    .prussian-hours section[data-off] li { background: none; border: 3px dashed #a9a8bd; color: transparent; }
    .prussian-hours p { min-height: 132px; font-size: 25px; line-height: 1.32; font-weight: 600; margin-top: 6px; }
  `,
  build({ h, C, diorama, terrain, landmarks, ground, grid, places, smooth, mix, clamp, hash }) {
    const NORTH = Math.PI, EAST = Math.PI / 2;
    const TOP = 3.1, TRAY = { x: .7, z: 19.4 };
    const nine = [...grid(0, 0, 3, 3, .62, .62, 0)];
    const slot = i => [-7.6 + Math.floor(i / 2) * 2.37, 18.2 + (i % 2) * 2.4];
    const [VX, VZ] = places.plancenoit;

    // Sixteen blocks on the tray: four of Lobau's, eight Young Guard, four Old Guard. Two stay to the end.
    const reserve = Array.from({ length: 16 }, (_, i) => {
      const [x, z] = slot(i), unit = i < 4 ? "lobau" : i < 12 ? "young" : "old", n = i < 4 ? i : i < 12 ? i - 4 : i - 12;
      return { i, n, unit, x, z, beat: { lobau: 1, young: 2, old: 3 }[unit], stays: unit === "old" && n > 1,
        to: unit === "lobau" ? [18.4, 1.8 + n * 2.9] : unit === "young" ? [15.4 + (n % 4) * 2.3, 14.4 + Math.floor(n / 4) * 5.4] : [18.6 + n * 1.2, 15.4 + n * 3.4],
        army: unit === "old" ? "guard" : "french" };
    });
    // Prussian blocks wait on the forest road, then come in two pushes.
    const prussians = Array.from({ length: 20 }, (_, i) => {
      const first = i < 12, n = first ? i : i - 12;
      return { i, first, n, home: [30.6 + (i % 3) * 2, 1 + Math.floor(i / 3) * 2.1],
        to: first ? [21.9 + (n % 2) * 2.2, .9 + Math.floor(n / 2) * 2.1] : [19 + (n % 2) * 2.4, 13.4 + Math.floor(n / 2) * 2.3],
        back: [26.4 + (n % 2) * 2.4, 14 + Math.floor(n / 2) * 2.3] };
    });
    const front = [-15, -11.6, -8.2, -4.8, 5.6, 9, 12.4, 15.8].flatMap((x, b) => [...grid(x, 3.6, 5, 3, .56, .6, NORTH)].map(([px, pz]) => ({ x: px, z: pz, b })));
    const flash = (glow, x, z, yaw) => glow.at(x, ground(x, z) + 1, z, yaw, 1.4).box(0, 0, 0, .22, .22, .3, C.flash).box(0, 0, 0, .4, .12, .14, C.ember);

    let early = false;
    const cells = hours => h("ol", { "aria-hidden": "true" }, ...Array.from({ length: hours }, (_, i) => h("li", {}, String(i + 1))), h("li", { "data-prussian": "" }, "P"));
    const actual = h("section", {}, h("h3", {}, "It happened: start about 11:30"), cells(5));
    const other = h("section", {}, h("h3", {}, "What if: start about 09:30"), cells(7));
    const button = h("button", { type: "button" }, "What if you start two hours earlier?");
    const report = h("p", { "aria-live": "polite", "aria-atomic": "true" });
    const side = h("div", { class: "wl-panel prussian-hours" }, button, actual, other, report);
    const write = () => {
      button.setAttribute("aria-pressed", String(early));
      other.toggleAttribute("data-off", !early);
      report.textContent = early ? "The Prussians (P) attack about 7 hours after the start, if their march is the same. This does not say who wins."
        : "Each box is one hour. The Prussians (P) attack about 5 hours after the start.";
    };
    write();

    const WIDE = { p: [20.4, 47, 46.8], t: [20.4, 0, 10], f: 40 }, VILLAGE = { p: [17.4, 42, 44.4], t: [17.4, 0, 11.6], f: 40 };
    const slide = diorama({
      id: "two-battles-at-once", group: "battle", battle: true, kicker: "A second front", title: "The Prussians eat your reserve",
      alt: "The battlefield as a tilted plan, with a tray of French reserve troops", ms: 3400, first: 1000, side,
      foot: "A diagram, not to scale. Some of these events overlapped. Times are estimates.",
      notes: [
        { at: 1, to: 3, title: "The old marshal", text: "Blücher, the Prussian commander, was 72. Two days earlier, at Ligny, he had been pinned under his shot horse." },
        { at: 4, to: 4, title: "“Make some!”", text: "In a later account, Napoleon answers by asking if he is supposed to have troops made. The exact words are uncertain." },
      ],
      beats: [
        { when: "About 16:00", time: "16:00", march: .8, light: "noon", cam: { p: [6.4, 27, 40.6], t: [6.4, .6, 14.6], f: 38 },
          drums: "assemble", say: "This tray holds your reserve: the soldiers you keep back for the deciding moment.",
          alt: "A large tray behind the French line holds sixteen blocks of soldiers: Lobau's corps, the Young Guard and the Old Guard." },
        { when: "About 16:30", time: "16:30", march: .86, cam: WIDE,
          drums: "alarm", say: "Bülow's Prussians attack from the woods. Lobau's corps, meant for Wellington, must face them.",
          alt: "Seen from above. Prussian blocks with yellow flags come out of the woods on the right. Four French blocks leave the tray to stop them." },
        { when: "Later", time: "Later", march: .9, cam: VILLAGE,
          drums: "charge", say: "The whole Young Guard, eight large units called battalions, takes Plancenoit, then loses it.",
          alt: "Eight more blocks leave the tray for the village. Prussian blocks push them out again." },
        { when: "Then", time: "Later", march: .92, drums: "charge", say: "Two battalions of the Old Guard, your best soldiers, win the village back.",
          alt: "Two blocks in tall fur hats leave the tray and enter the village. The Prussians fall back." },
        { when: "After 18:00", time: "18:30", march: .94, cam: WIDE,
          say: "La Haye Sainte falls at last. Ney begs for fresh troops. Your tray is almost empty.",
          alt: "A French flag now flies over the farm of La Haye Sainte. Only two of the sixteen blocks are left on the tray." },
        { when: "What if", time: "+5 h", march: .86, cam: WIDE,
          say: "Go back to five hours after the start. Where are the Prussians if you start earlier?",
          alt: "All sixteen blocks are back on the tray. The Prussians are at the edge of the woods." },
      ],
      onBeat(n) { side.hidden = n !== 5; if (early) { early = false; write(); } },
      labels: [
        { at: [0, 0], text: "Lobau's corps", cls: "fr", pos: [-6.4, TOP + 2.7, 17.4] }, { at: [0, 1], text: "Young Guard", cls: "fr", pos: [.7, TOP + 2.7, 17.4] },
        { at: [0, 2], text: "Old Guard", cls: "fr", pos: [7.8, TOP + 3, 17.4] }, { at: [4, 5], text: "Your reserve", cls: "fr", pos: [.7, TOP + 2.7, 17.4] },
        { at: [1, 4], text: "Lobau's corps", cls: "fr", pos: [16.6, 3.6, .2] },
        { at: [2, 2], text: "Young Guard", cls: "fr", pos: [13.4, 4.4, 13] }, { at: [3, 4], text: "Old Guard", cls: "fr", pos: [18.6, 5.8, 14.6] },
        { at: [1, 4], text: "Prussians", cls: "pr", pos: [23.4, 4.2, -.4] }, { at: [5, 5], text: "Prussians", cls: "pr", pos: () => early ? [32.6, 4.4, -.4] : [23.4, 4.2, -.4] },
        { at: [0, 5], text: "Plancenoit", cls: "plain", pos: n => n ? [VX + .6, 0, VZ + 4.2] : [VX, 4.6, VZ - 2.4] },
        { at: [1, 1], text: "Wellington's ridge ↑", cls: "al", pos: [-8, .4, -4] }, { at: [5, 5], text: "Wellington's ridge ↑", cls: "al", pos: [-8, .4, -4] },
        { at: [4, 4], text: "La Haye Sainte", cls: "plain", pos: [-3, 1.6, -3] }, { at: [4, 4], text: "Ney", cls: "fr", pos: [8.3, 1.2, .8] },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 9600, army: 14000, glow: 700 },
      statics({ ground: land }) {
        terrain(land, { x0: -24, x1: 50, z0: -18, z1: 30, wet: .3 });
        landmarks(land);
        // The tray, with a dark slot under every block, so an empty place stays visible.
        for (const s of [-1, 1]) land.at(TRAY.x + s * 9, 0, TRAY.z).box(0, 1.4, 0, .5, 2.6, 5, C.wood);
        land.at(TRAY.x, TOP - .24, TRAY.z).box(0, 0, 0, 19.8, .36, 5.6, C.cream).box(0, .16, -2.75, 19.8, .4, .2, C.woodDark).box(0, .16, 2.75, 19.8, .4, .2, C.woodDark)
          .box(-9.85, .16, 0, .2, .4, 5.6, C.woodDark).box(9.85, .16, 0, .2, .4, 5.6, C.woodDark);
        for (let i = 0; i < 16; i++) { const [x, z] = slot(i); land.at(x, TOP - .05, z).box(0, 0, 0, 2.05, .06, 2.05, C.woodDark); }
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        const rewind = 1 - smooth(k(5, 0, .8));
        const block = (x, z, y, yaw, who, phase, { hits = 0, seed = 0, aim = false, impactX = x, impactZ = z } = {}) => {
          const c = Math.cos(yaw), n = Math.sin(yaw);
          for (const [dx, dz, r, i] of nine) {
            const px = x + dx * c + dz * n, pz = z - dx * n + dz * c, fall = hash(r * 3 + i, seed) < .42 ? hits : 0, py = y ?? ground(px, pz);
            if (fall >= 1) continue;
            if (fall > 0) {
              const ax = impactX + dx * c + dz * n, az = impactZ - dx * n + dz * c;
              army.death(ax, ground(ax, az), az, fall, 1.4);
            }
            else army.soldier(px, py, pz, yaw, { army: who, scale: 1.3, lod: 1, phase: phase + i * .1, pose: r === 2 && aim ? "aim" : "shoulder" });
          }
        };
        const trail = (from, to, amount) => {
          const n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 1.05);
          for (let i = 1; i < n * amount; i++) {
            const x = mix(from[0], to[0], i / n), z = mix(from[1], to[1], i / n);
            glow.at(x, Math.max(ground(x, z) + .25, z > 16.4 && x < 10.7 ? TOP + .2 : 0), z).box(0, 0, 0, .34, .14, .34, C.gold);
          }
        };

        for (const m of reserve) {
          const go = m.stays ? 0 : smooth(k(m.beat, .06 + (m.n % 4) * .05, m.unit === "young" ? .5 : .7)) * rewind;
          const impact = .5 + m.n * .03, dx = 4.6 + (m.n % 4) * .5, dz = m.n < 4 ? -.6 : 1;
          const pushed = m.unit === "young" ? smooth(k(2, .62, .95)) * (1 - smooth(k(3, .5, 1)) * .55) * rewind : 0;
          const x = mix(m.x, m.to[0], go) - pushed * dx, z = mix(m.z, m.to[1], go) + pushed * dz;
          const y = go < 1 ? mix(TOP, ground(x, z), smooth((go - .3) / .5)) + Math.sin(Math.PI * clamp(go)) * .5 : undefined;
          const at = smooth((impact - .62) / .33);
          block(x, z, y, mix(NORTH, EAST, smooth(go * 3)), m.army, go * 14, {
            seed: m.i, hits: m.unit === "young" && rewind === 1 ? k(2, impact, .85) : 0, aim: go >= 1,
            impactX: m.to[0] - at * dx, impactZ: m.to[1] + at * dz,
          });
          if (m.n === 0 || m.i === 14) army.flag(x - .9, y ?? ground(x, z), z + .9, 0, "french", 1.2);
        }
        if (rewind > .5) {
          trail([-5.2, 17], [17.4, 6.6], k(1, .1, .7)); trail([4.4, 17], [16, 15], k(2, .1, .5)); trail([8.4, 19], [18, 17.4], k(3, .1, .7));
        }

        const arrive = smooth(k(1, .02, .7)), second = smooth(k(2, .34, .74)), driven = smooth(k(3, .5, .95)) * rewind;
        for (const m of prussians) {
          const now = m.first ? mix(arrive, early ? 0 : 1, 1 - rewind) : second * rewind;
          const x = mix(m.home[0], m.first ? m.to[0] : mix(m.to[0], m.back[0], driven), now), z = mix(m.home[1], m.first ? m.to[1] : mix(m.to[1], m.back[1], driven), now);
          block(x, z, undefined, -EAST, "prussian", now * 12, { seed: m.i + 40, aim: now >= 1 });
          if (m.n % 4 === 0) army.flag(x, ground(x, z), z - .9, 0, "prussian", 1.35);
        }
        // Muskets along both lines, so the fighting is where the blocks touch.
        const fight = (n, at, seed) => {
          for (let i = 0; i < n; i++) {
            const [x, z] = at(i), yaw = i % 2 ? EAST : -EAST;
            if (hash(i, seed) < .5) flash(glow, x, z, yaw); else army.shot(x, ground(x, z) + .9, z, yaw, .4, .8);
          }
        };
        if (rewind > .5) {
          if (k(1) > .75) fight(18, i => [i % 2 ? 19.8 : 20.5, 1.2 + i * .6], 3);
          if (k(2) > .5) fight(14, i => [(k(3) > .8 ? 23.4 : k(2) > .8 ? 16 : 18) + (i % 2 ? 0 : .8), 13 + i * .6], 6);
        }

        const taken = smooth(k(4, .1, .6)) * rewind;
        for (const m of front) {
          const near = m.b === 3 || m.b === 4 ? taken : 0, x = m.x + near * (m.b === 3 ? 3.2 : -2.2), z = m.z - near * (m.b === 3 ? 4.6 : 7);
          army.soldier(x, ground(x, z), z, NORTH, { army: "french", scale: 1.15, lod: 0 });
        }
        for (const x of [-11.6, 12.4]) army.flag(x, ground(x, 3.6), 3.8, 0, "french", 1.2);
        const [sx, sz] = places.haieSainte;
        army.flag(sx + .2, ground(sx, sz) + 1.4, sz, 0, taken > .8 ? "french" : "allied", 1.5);
        if (k.shot(4) > .5 && rewind > .5) {
          army.rider(6.2, ground(6.2, .6), .6, 0, { army: "french", scale: 1.6 });
          trail([5.6, 1.6], [2.4, 16.4], k(4, .5, 1));
        }
        army.end(); glow.end();
      },
    });
    button.addEventListener("click", () => { early = !early; write(); slide.redraw(); });
    return slide;
  },
});
