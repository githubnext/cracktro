window.CracktroDeck.slide({
  id: "reach-and-rate",
  scope: true,
  css: `
    .wl-reach-and-rate .wl-right { top: 48px; }
    .wl-reach-and-rate .wl-foot { top: 774px; bottom: auto; width: 1792px; gap: 10px; }
    .wl-reach-and-rate .wl-say { max-width: 100%; padding: 14px 28px 16px; }
    .wl-reach-and-rate .wl-line { font-size: 35px; }
    .wl-reach-and-rate .reach { position: absolute; inset: 0; list-style: none; pointer-events: none; }
    .wl-reach-and-rate .reach li { position: absolute; left: 64px; right: 0; height: 100px; }
    .wl-reach-and-rate .reach p { position: absolute; left: 276px; top: 10px; font-size: 25px; line-height: 1.2; font-weight: 600; color: var(--soft); white-space: nowrap; background: #000024; padding-right: 14px; }
    .wl-reach-and-rate .reach b { font-size: 28px; font-weight: 800; color: var(--text); margin-right: 12px; }
    .wl-reach-and-rate .bar { position: absolute; left: 276px; top: 52px; height: 28px; overflow: hidden; }
    .wl-reach-and-rate .bar i { position: absolute; top: 0; height: 28px; }
    .wl-reach-and-rate .bar .tip { right: 0; width: 26px; clip-path: polygon(0 0, 100% 50%, 0 100%); }
    .wl-reach-and-rate .reach .bar {
      --progress: clamp(0, (var(--reach) * var(--beat-seconds) - .35) / .7, 1);
      clip-path: inset(0 calc(100% - round(down, var(--progress) * 14, 1) * 100% / 14) 0 0);
    }
    .wl-reach-and-rate .reach li:not([data-on]) p span { opacity: 0; }
    .wl-reach-and-rate .reach li[data-off] { --hill: calc(var(--reveal-5, 0) * var(--beat-seconds)); }
    .wl-reach-and-rate .reach li[data-off] .bar { opacity: max(.24, 1 - var(--hill) * 2); }
    .wl-reach-and-rate .reach li[data-off]::before { content: ""; position: absolute; left: 152px; top: 42px; width: 60px; border-top: 4px dashed var(--gold); }
    .wl-reach-and-rate .reach li[data-off]::after { content: ""; position: absolute; left: 200px; top: 32px; width: 24px; height: 24px; transform: rotate(45deg);
      background: linear-gradient(#ff6247 0 0) center / 100% 6px no-repeat, linear-gradient(#ff6247 0 0) center / 6px 100% no-repeat; filter: drop-shadow(0 2px 1px #12121d); }
    .wl-reach-and-rate .reach em { position: absolute; left: 1140px; top: 42px; padding: 6px 18px; background: var(--gold); color: #1b1405; font: 800 29px/1.2 var(--sans); visibility: hidden; }
    .wl-reach-and-rate .reach li[data-off] em, .wl-reach-and-rate .reach li[data-off]::before,
    .wl-reach-and-rate .reach li[data-off]::after { visibility: visible; opacity: calc((var(--hill) - .5) / .2); }
    .wl-reach-and-rate .axis { position: absolute; left: 0; top: 206px; width: 1920px; height: 580px; }
    .wl-reach-and-rate .axis text { font: 700 24px/1 var(--mono); fill: var(--text); }
  `,
  build({ h, s, diorama }) {
    // One linear scale for every row: 1.4 stage pixels for one metre, from x = 340.
    const PX = 1.4, X0 = 340, ROW = 100, TOP = 208, YARD = .9144;
    const weapons = [
      { name: "Sword, lance, bayonet", rest: "arm's length only, a sliver on this scale", tint: "#f6f1e4", solid: 3, at: 1 },
      { name: "Musket", rest: "50 to 100 yards (45 to 90 m), 2 to 3 shots a minute", tint: "#6db6ff", solid: 50 * YARD, far: 100 * YARD, at: 2 },
      { name: "Baker rifle, British", rest: "sights set for 100 yards, usable to 300 (275 m), slower to load", tint: "#ff926d", solid: 100 * YARD, far: 300 * YARD, at: 2 },
      { name: "12-pounder, canister", rest: "to about 600 m, about 1 shot a minute", tint: "#ffdb49", solid: 600, at: 3, gun: true },
      { name: "12-pounder, roundshot", rest: "to about 900 m, about 1 shot a minute. Extreme range 1,800 m, off this scale", tint: "#ffdb49", solid: 900, far: 1080, off: true, at: 4, gun: true },
    ];
    const rows = weapons.map((w, i) => h("li", { style: { top: `${TOP + i * ROW}px`, "--reach": `var(--reveal-${w.at}, 0)` } },
      h("p", {}, h("b", {}, w.name), h("span", {}, w.rest)),
      h("div", { class: "bar", "data-cr-chart-mark": "", style: { width: `${(w.far ?? w.solid) * PX}px` } },
        h("i", { style: { left: 0, width: `${w.solid * PX}px`, background: w.tint } }),
        w.far ? h("i", { style: { left: `${w.solid * PX}px`, width: `${(w.far - w.solid) * PX - (w.off ? 26 : 0)}px`, background: `repeating-linear-gradient(90deg, transparent 0 6px, ${w.tint} 6px 12px)` } }) : null,
        w.off ? h("i", { class: "tip", style: { background: w.tint } }) : null),
      w.gun && !w.off ? h("em", {}, "The hill hides the target") : null));
    const base = ROW * 5 + 6;
    const axis = s("svg", { class: "axis", viewBox: "0 0 1920 580", role: "img", "aria-label": "Linear distance scale from 0 to 1,000 metres" },
      Array.from({ length: 11 }, (_, i) => s("line", { x1: X0 + i * 100 * PX, x2: X0 + i * 100 * PX, y1: i % 5 ? base - 12 : 0, y2: base, stroke: i % 5 ? "#8c8aa5" : "#33344b", "stroke-width": 3 })),
      s("line", { x1: X0, x2: X0 + 1000 * PX, y1: base, y2: base, stroke: "#f6f1e4", "stroke-width": 4 }),
      [0, 200, 400, 600, 800, 1000].map(m => s("text", { x: X0 + m * PX, y: base + 32, "text-anchor": "middle" }, m === 1000 ? "1,000 m" : String(m))));
    const table = h("ul", { class: "reach", "data-cr-chart": "", "aria-label": "Range and rate of fire of five weapons" }, rows);

    // The figures stand on the same rows. A far camera keeps them flat, like a pixel sprite sheet.
    const K = 64, at = (x, y) => [(x - 960) / K, (540 - y) / K];
    const far = 1080 / K / (2 * Math.tan(Math.PI / 30));
    const floor = i => TOP + i * ROW + 86;
    // Four pixels per cell. The ridge rises across the muzzle's sightline, left of the chart's zero.
    const cell = 4, width = 62, depth = 14, height = 4 * ROW / cell + 2;
    const cells = [];
    const ridge = [1, 2, 4, 6, 9, 12, 14, 14, 13, 10, 7, 4, 2, 1];
    const pole = width - 4, slope = pole - ridge.length;
    weapons.forEach((w, i) => {
      const ground = (4 - i) * ROW / cell;
      for (let x = 0; x < width; x++) {
        const rise = w.gun ? ridge[x - slope] ?? 0 : 0;
        for (let z = 0; z < depth; z++) {
          cells.push([x, ground, z, "soil", 0], [x, ground + 1, z, "turf", 0]);
          for (let y = 1; y <= rise; y++) {
            cells.push([x, ground + 1 + y, z, y >= rise - 1 ? "grass" : "turf", y * 18]);
          }
        }
      }
      if (w.gun) {
        for (let y = 2; y < 11; y++) cells.push([pole, ground + y, depth / 2, "staff", 1]);
        for (let x = pole + 1; x < width; x++) {
          for (let y = 8; y < 11; y++) cells.push([x, ground + y, depth / 2, "flag", 1]);
        }
      }
    });
    const DARK = { sun: [.95, .95, 1], amb: [.62, .64, .76], top: [0, 0, 1 / 7], low: [0, 0, 1 / 7], fog: [900, 1000], dir: [-.3, .7, .8] };
    const slide = diorama({
      id: "reach-and-rate", group: "trap", kicker: "Weapons of 1815", title: "Cannon fire farther than muskets",
      alt: "Five rows of weapons above one distance scale from 0 to 1,000 metres",
      previewFocus: [.06, .16, .24, .48],
      first: 500, ms: 2400,
      foot: "Rough figures; sources differ. Solid bar: normal range. Striped: possible, less sure.",
      notes: [
        { at: 2, to: 2, title: "After the battle", text: "Many wounded men died of infection days or weeks later." },
        { at: 4, title: "A pierced breastplate", text: "A museum in Paris keeps the breastplate of Fauveau, an armoured horseman. A cannonball went straight through it." },
      ],
      beats: [
        { light: DARK, cam: { p: [0, far * .1, far], t: [0, 0, 0], f: 12 }, say: "Five weapons, one scale. How far away can you still hit a target with each one?" },
        { when: "Touch", say: "Swords, lances and bayonets only work when you can almost touch the enemy.", alt: "The row for blades: almost nothing on a scale of 1,000 metres" },
        { when: "Bullets", say: "The musket is quick but short. The British rifle reaches further and loads more slowly.",
          alt: "Musket: 50 to 100 yards, two to three shots a minute. Baker rifle: sights set for 100 yards, usable to 300, slower to load" },
        { when: "Canister", say: "Canister is a tin of small balls. It turns your cannon into a giant shotgun.", alt: "Canister from a 12-pounder: to about 600 metres, about one shot a minute" },
        { when: "Roundshot", say: "Roundshot is a solid iron ball. Nothing else on the field reaches so far.", alt: "Roundshot from a 12-pounder: to about 900 metres, extreme range 1,800 metres, about one shot a minute" },
        { when: "The hill", say: "Now put men behind a hill. Your gunners cannot aim at what they cannot see. You must go close.",
          alt: "The two cannon rows go dim, marked: the hill hides the target. Musket, rifle and blades stay bright." },
      ],
      onBeat(n) {
        rows.forEach((row, i) => { row.toggleAttribute("data-on", n >= weapons[i].at); row.toggleAttribute("data-off", n === 5 && !!weapons[i].gun); });
        return "";
      },
      layers: ["men"], capacity: { men: 2600 },
      volumes: [{
        id: "sightlines", size: [width, height, depth], cellSize: cell / K,
        position: [...at(80 + width * cell / 2, floor(4) + (2 - height / 2) * cell), 0],
        palette: {
          soil: { color: "#6b4a2e" }, turf: { color: "#3f7a3a" }, grass: { color: "#acd95a" },
          staff: { color: "#f1ece0" }, flag: { color: "#ff5646" },
        },
        channels: ["material", "story"], source: { type: "cells", cells },
        bind: { reveal: "--reveal-5" }, render: { reveal: 0, quality: "high" },
      }],
      paint({ men }, k) {
        const RIGHT = Math.PI / 2;
        men.begin();
        const spot = (x, i) => [...at(x, floor(i)), 0];
        const jab = Math.sin(Math.PI * k(1)) * .25;
        let [x, y, z] = spot(128, 0); men.rider(x + jab, y, z, RIGHT, { army: "french", kind: "lancer", scale: .6 });
        [x, y, z] = spot(255, 0); men.soldier(x + jab, y, z, RIGHT, { army: "french", pose: "charge", scale: .92 });
        [x, y, z] = spot(200, 1); men.soldier(x, y + .03, z, RIGHT, { army: "french", pose: "aim", scale: .92 }); men.shot(x, y + 1, z, RIGHT, k(2, 0, .5), .5);
        [x, y, z] = spot(200, 2); men.soldier(x, y, z, RIGHT, { army: "rifles", pose: "aim", scale: .92 }); men.shot(x, y + 1, z, RIGHT, k(2, .45, .95), .5);
        for (const [i, beat] of [[3, 3], [4, 4]]) {
          [x, y, z] = spot(152, i);
          const fire = k(beat, 0, .7);
          men.cannon(x, y, z, RIGHT, { scale: .95, detailed: true, recoil: -Math.max(0, .4 - fire) * +(fire > 0) }); men.shot(x + .99, y + .67, z, RIGHT, fire, .8);
        }
        men.end();
      },
    });
    slide.el.querySelector(".wl-head").after(axis, table);
    return slide;
  },
});
