window.CracktroDeck.slide({
  id: "sixty-paces",
  scope: true,
  css: `
    .wl-sixty-paces .trial { position: absolute; top: 206px; width: 304px; padding: 14px 24px 18px; transform: translateX(-50%); background: #12121de6; }
    .wl-sixty-paces .trial::after { content: ""; position: absolute; left: 50%; top: 100%; height: 94px; border-left: 4px dashed var(--gold); }
    .wl-sixty-paces .trial::before { content: ""; position: absolute; left: calc(50% - 10px); top: calc(100% + 94px);
      width: 24px; height: 16px; background: var(--gold); clip-path: polygon(0 0,100% 0,50% 100%); }
    .wl-sixty-paces .trial h3 { font-size: 32px; line-height: 1.15; font-weight: 800; color: var(--gold); }
    .wl-sixty-paces .trial p { font-size: 24px; line-height: 1.25; font-weight: 600; color: var(--soft); }
    .wl-sixty-paces .trial svg { display: block; width: 256px; height: 256px; margin-top: 10px; }
    .wl-sixty-paces .hit { opacity: calc((var(--trial) * var(--beat-seconds) - var(--wait)) / .3); }
    .wl-sixty-paces .trial:not([data-on]) h3 { color: var(--soft); }
    .wl-sixty-paces .drill { position: absolute; left: 330px; top: 300px; list-style: none; display: grid; grid-template-columns: repeat(4, 220px); gap: 16px; }
    .wl-sixty-paces .drill li { padding: 16px 20px; background: var(--plate); color: var(--soft); border: 4px solid var(--line); font-size: 24px; line-height: 1.25; font-weight: 600; }
    .wl-sixty-paces .drill b { display: block; font-size: 30px; font-weight: 800; }
    .wl-sixty-paces .drill li {
      --lit: clamp(0%, (var(--reveal-1, 0) * var(--beat-seconds) - var(--wait)) * 1000%, 100%);
      border-color: color-mix(in srgb, var(--gold) var(--lit), var(--line));
      color: color-mix(in srgb, var(--text) var(--lit), var(--soft));
    }
  `,
  build({ h, s, C, diorama, shade, hash, smooth, lights }) {
    const TRIAL = [{ yards: 75, hits: 60, at: 2 }, { yards: 150, hits: 40, at: 3 }, { yards: 225, hits: 25, at: 3 }];
    const START = 150, PER_YARD = 330 / 75, across = yards => START + yards * PER_YARD;
    const grids = TRIAL.map(({ yards, hits, at }, g) => {
      const cells = Array.from({ length: 100 }, (_, i) => {
        const x = (i % 10) * 26, y = (9 - Math.floor(i / 10)) * 26, wait = (at === 3 && g === 2 ? 1.1 : .5) + i * .012;
        return [s("rect", { x: x + 1.5, y: y + 1.5, width: 19, height: 19, fill: "none", stroke: "#5b5c78", "stroke-width": 3 }),
          i < hits ? s("rect", { class: "hit", "data-cr-chart-mark": "", x, y, width: 22, height: 22, fill: "#f2c230", style: { "--wait": wait.toFixed(2) } }) : null];
      });
      const score = h("h3", {}, "");
      const el = h("div", { class: "wl-panel trial", "data-cr-chart": "", hidden: true, style: { left: `${across(yards)}px`, "--trial": `var(--reveal-${at}, 0)` } }, score,
        h("p", {}, `at ${yards} yards (${Math.round(yards * .9144)} m)`),
        s("svg", { viewBox: "0 0 256 256", role: "img", "aria-label": `100 squares, one for each shot. ${hits} are filled: ${hits} of 100 hit at ${yards} yards.` }, cells));
      return { el, at, set(on) { el.toggleAttribute("data-on", on); score.textContent = on ? `${hits} of 100 hit` : "100 shots"; } };
    });
    const drill = h("ol", { class: "drill", hidden: true, "aria-label": "How to load and fire" },
      [["1. Powder", "Pour it in"], ["2. Ball", "Drop it in"], ["3. Ramrod", "Push it down"], ["4. Aim", "Point and fire"]].map(([name, act], i) =>
        h("li", { style: { "--wait": String(.6 + i * .55) } }, h("b", {}, name), act)));

    // A far, narrow camera, so equal steps in yards stay equal steps on screen.
    const K = 64, YAW = .5, PITCH = .13, D = 1080 / K / (2 * Math.tan(Math.PI / 60)), W = K * Math.cos(YAW);
    const world = css => (css - 960) / W, look = [0, 2.95, 0];
    const cam = { p: [look[0] - Math.sin(YAW) * Math.cos(PITCH) * D, look[1] + Math.sin(PITCH) * D, Math.cos(YAW) * Math.cos(PITCH) * D], t: look, f: 6 };
    const line = world(START), files = Array.from({ length: 8 }, (_, i) => (i - 3.5) * .7);
    const RIGHT = Math.PI / 2;
    const slide = diorama({
      id: "sixty-paces", group: "trap", kicker: "A Prussian firing test", title: "A musket needs you close",
      alt: "A firing range seen from the side: a line of soldiers on the left, three wide targets to the right",
      first: 500, ms: 3000, infantry: true,
      foot: "Distances to scale; men and targets are not. A test on a range, not a hit rate in battle.",
      notes: [
        { at: 2, to: 3, title: "A huge target", text: "The target was 100 feet wide and 6 feet high, about the size of a group of soldiers. One man is far harder to hit." },
        { at: 4, title: "Misfires", text: "Sometimes the musket does not fire at all. One account says one shot in nine, another 20 to 40 in 100." },
        { at: 4, title: "\"Fire at the moon\"", text: "Colonel Hanger, a British officer, wrote that aiming at one man 200 yards away was like firing at the moon. His opinion, not a test." },
      ],
      beats: [
        { light: { ...lights.noon, fog: [900, 1000], dir: [-.75, .6, .45] }, cam, say: "Your musket fires one lead ball. How close must you be?" },
        { when: "Load", say: "Four jobs per shot. A trained man fires 2 or 3 a minute.", alt: "Four steps: powder, ball, ramrod, aim" },
        { when: "75 yards", say: "In a Prussian test, 60 of 100 shots hit a very large target.", alt: "A grid of 100 squares above the nearest target. 60 are filled." },
        { when: "Further", say: "Go back to 150 yards and 40 hit. At 225 yards, only 25.", alt: "Three grids of 100 squares: 60 filled at 75 yards, 40 at 150 yards, 25 at 225 yards" },
        { when: "Battle", say: "Smoke, fear and misfires make it worse. Fire together.",
          alt: "A French line fires one volley into smoke at a red line 75 yards away. The three test grids stay above for comparison." },
      ],
      onBeat(n) {
        drill.hidden = n !== 1;
        grids.forEach(grid => { grid.el.hidden = n < 2; grid.set(n >= grid.at); });
        return "";
      },
      layers: ["ground", "army"], capacity: { ground: 1500, army: 5200 },
      statics({ ground }) {
        for (let x = -20; x < 20; x++) for (let z = -4; z < 5; z++) ground.at(x + .5, -.5, z + .5).box(0, 0, 0, 1, 1, 1, shade(C.leaf, .88 + hash(x, z) * .2));
      },
      paint({ army }, k) {
        army.begin();
        const battle = k.raw[4] > .3, ram = k(1, .45, .75), aimed = k.raw[2] > 0 || k(1) > .75;
        const volleys = [k(1, .82, 1), k(2, 0, .5), k(3, 0, .5), k(4, .1, .6)];
        files.forEach((z, i) => {
          for (let r = 0; r < (battle ? 2 : 1); r++) army.soldier(line - r * .55, 0, z, RIGHT, { army: battle ? "french" : "prussian", pose: aimed && !r ? "aim" : "shoulder", scale: 1.1 });
          if (ram > 0 && ram < 1) army.at(line + .25, 1.25 + Math.abs(Math.sin(ram * Math.PI * 3)) * .3, z + .12).box(0, 0, 0, .07, .8, .07, C.stone);
          volleys.forEach((t, v) => { const late = hash(i, v) * .25, u = Math.min(1, Math.max(0, (t - late) / .75)); if (u > 0 && u < 1) army.shot(line, 1.2, z, RIGHT, u, .9); });
        });
        const gone = smooth(k.shot(4));
        for (const { yards } of TRIAL) {
          const x = world(across(yards)), tall = 1.7 * (1 - gone);
          if (tall < .05) continue;
          for (const z of [-2.6, 0, 2.6]) army.at(x + .1, tall / 2, z).box(0, 0, 0, .14, tall + .1, .14, C.wood ?? C.stoneDark);
          army.at(x, tall / 2 + .1, 0).box(0, 0, 0, .1, tall * .86, 5.6, C.cream);
          army.at(x - .06, tall / 2 + .1, 0).box(0, 0, 0, .06, tall * .2, 5.6, C.ember);
        }
        if (gone > .5) files.forEach((z, i) => {
          const x = world(across(75));
          army.soldier(x, 0, z, -RIGHT, { army: "allied", pose: i % 3 ? "aim" : "shoulder", scale: 1.1 });
        });
        if (battle) for (let i = 0; i < 16; i++) {
          const t = k(4, .15 + hash(i) * .15, .75 + hash(i, 2) * .2);
          if (t > 0) army.puff(line + 1.7 + hash(i, 3) * 1.7, -.2 + hash(i, 4) * .7, (hash(i, 5) - .5) * 5.4, Math.min(.3, t), 1.1);
        }
        army.end();
      },
    });
    slide.el.querySelector(".wl-head").after(drill, ...grids.map(grid => grid.el));
    return slide;
  },
});
