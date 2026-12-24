window.CracktroDeck.slide({
  id: "one-cube-ten-men",
  scope: true,
  css: `
    .wl-one-cube-ten-men .wl-head { max-width: none; } .wl-one-cube-ten-men .wl-head h2 { white-space: nowrap; }
    .wl-one-cube-ten-men .tally h3 { font-size: 26px; line-height: 1.25; font-weight: 800; margin: 0 0 12px; }
    .wl-one-cube-ten-men .tally dl { margin: 0; }
    .wl-one-cube-ten-men .tally div { position: relative; display: grid; grid-template-columns: 24px 1fr auto; gap: 14px; align-items: center; padding: 6px 0 12px; border-top: 3px solid var(--line); }
    .wl-one-cube-ten-men .tally i { width: 20px; height: 20px; }
    .wl-one-cube-ten-men .tally .blocks { position: absolute; bottom: 2px; left: 0; height: 6px; width: calc(var(--blocks) * 16px);
      background: repeating-linear-gradient(to right, currentColor 0 14px, transparent 14px 16px); }
    .wl-one-cube-ten-men .tally .blocks {
      --shown: round(nearest, clamp(0, (var(--progress) - .38) / .62, 1) * var(--blocks), 1);
      clip-path: inset(0 calc((var(--blocks) - var(--shown)) * 16px) 0 0); }
    .wl-one-cube-ten-men .tally dt { font-size: 26px; line-height: 1.2; font-weight: 700; }
    .wl-one-cube-ten-men .tally dd { margin: 0; font: 700 26px/1.2 var(--mono); }
    .wl-one-cube-ten-men .tally .sum { margin: 0; padding: 16px 0; border-block: 3px solid var(--line); font-size: 26px; line-height: 1.2; font-weight: 700; }
    .wl-one-cube-ten-men .tally .sum b { display: block; font-size: 40px; font-weight: 800; }
    .wl-one-cube-ten-men .tally .limits { margin: 14px 0 0; font-size: 24px; line-height: 1.32; color: var(--soft); }
    .wl-one-cube-ten-men .wl-tag.place { opacity: clamp(0, calc(4 * var(--reveal-6, 0) - 3), 1); }
  `,
  build({ h, diorama, smooth, count, hash, mix }) {
    // One light is ten men, one 10 by 10 block is 1,000 men.
    const armies = [
      { who: "Yours", tag: "Yours", men: 25000, css: "#6db6ff" },
      { who: "Wellington's", tag: "Wellington", men: 17000, css: "#ff926d" },
      { who: "Blücher's", tag: "Blücher", men: 7000, css: "#ffdb49" },
    ];
    const BLOCK = 11, ROWS = 4, GAP = 4;
    let edge = 0;
    for (const army of armies) {
      army.lights = army.men / 10; army.blocks = army.lights / 100;
      army.columns = Math.ceil(army.blocks / ROWS); army.wide = army.columns * BLOCK - 1;
      army.left = edge; army.middle = edge + (army.wide - 1) / 2; edge += army.wide + 1 + GAP;
    }
    const total = armies.reduce((sum, army) => sum + army.men, 0), WIDE = edge - GAP - 1, DEEP = ROWS * BLOCK - 1;
    // Draw at slide resolution: a one-pixel voxel can miss every ray during a pan.
    const canvas = h("canvas", { width: 1920, height: 1080, "aria-hidden": "true", style: { position: "absolute", inset: 0, pointerEvents: "none" } });
    const ctx = canvas.getContext("2d");
    const places = [
      { text: "Hougoumont", x: 264, y: 552, label: 742 },
      { text: "La Haye Sainte", x: 648, y: 440, label: 270 },
      { text: "Plancenoit", x: 1064, y: 632, label: 820 },
    ];
    // Illustrative concentrations around the farms, ridge and village, not measured positions.
    // Rank shared cells by distance with seeded scatter. A cell can hold only one light.
    const fronts = [
      [[264, 560, 138, 94], [620, 476, 250, 94], [930, 424, 160, 80], [1008, 632, 116, 78]],
      [[256, 504, 106, 78], [584, 376, 240, 60], [912, 364, 166, 58]],
      [[1120, 624, 126, 84], [1200, 504, 76, 78]],
    ];
    function battlefield() {
      const cells = [];
      for (let y = 224; y <= 784; y += 7) for (let x = 70; x <= 1330; x += 7) {
        if (places.some(p => Math.abs(x - p.x) < 112 && y >= p.label - 54 && y <= p.label + 8)) continue;
        if (places.some(p => Math.abs(x - p.x) < 20 && (Math.abs(y - p.y) < 20 ||
          (y - p.y) * (y - p.label) <= 0))) continue;
        cells.push({ x, y });
      }
      const used = new Set();
      return armies.map((army, i) => {
        const ranked = cells.filter(cell => !used.has(cell));
        for (const cell of ranked) {
          cell.rank = Math.min(...fronts[i].map(([x, y, w, d]) =>
            ((cell.x - x) / w) ** 2 + ((cell.y - y) / d) ** 2)) - Math.log(1 - hash(cell.x, cell.y + i));
        }
        const targets = ranked.sort((a, b) => a.rank - b.rank).slice(0, army.lights);
        targets.forEach(cell => used.add(cell));
        return targets.sort((a, b) => a.x - b.x || a.y - b.y);
      });
    }
    let targets;
    function drawMap(progress) {
      targets ??= battlefield();
      ctx.save();
      ctx.globalAlpha = progress;
      ctx.strokeStyle = "#565e83";
      ctx.lineWidth = 2;
      // North is up. The Brussels road crosses the ridge road above La Haye Sainte.
      ctx.stroke(new Path2D("M88 418 Q360 312 680 336 T1312 288 M680 264 L696 792 M680 336 L320 790 M690 648 Q924 692 1064 632 T1312 588"));
      ctx.strokeStyle = "#2b3456";
      for (let i = 0; i < 4; i++) {
        ctx.translate(0, 14);
        ctx.stroke(new Path2D("M88 418 Q360 312 680 336 T1312 288 M380 724 Q564 628 818 722 T1312 692"));
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = smooth((progress - .65) / .35);
      ctx.strokeStyle = "#d3d8e7";
      ctx.lineWidth = 2;
      for (const { x, y, label } of places) {
        const dir = Math.sign(label - y);
        ctx.strokeRect(x - 9, y - 9, 18, 18);
        ctx.beginPath();
        ctx.moveTo(x, y + dir * 9);
        ctx.lineTo(x, label - (dir > 0 ? 48 : 0));
        ctx.stroke();
      }
      ctx.restore();
    }
    function draw(project, k) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const progress = smooth(k.raw[6]);
      if (progress) drawMap(progress);
      armies.forEach((army, a) => {
        const blocks = Math.round(k(a + 1) * army.blocks);
        ctx.fillStyle = army.css;
        for (let n = 0; n < blocks; n++) {
          const x = army.left + Math.floor(n / ROWS) * BLOCK, z = (n % ROWS) * BLOCK;
          const start = project([x, 0, z]), end = project([x + 10, 0, z + 10]);
          if (!start || !end || end[0] < 0 || start[0] > canvas.width) continue;
          const dx = (end[0] - start[0]) / 10, dy = (end[1] - start[1]) / 10;
          for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
            let px = start[0] + c * dx, py = start[1] + r * dy;
            if (progress) {
              const target = targets[a][n * 100 + r * 10 + c];
              px = mix(px, target.x, progress);
              py = mix(py, target.y, progress);
            }
            ctx.fillRect(px - dx / 4, py - dy / 4, dx / 2, dy / 2);
          }
        }
      });
    }
    // Straight down, a whole number of screen pixels per light, so every light is the same size on screen.
    const above = (cx, scale, snap, lift) => {
      const high = 270 / (2 * scale * Math.tan(Math.PI / 12)), at = (value, px) => Math.round(value + px / scale) + snap;
      const x = at(cx, 63), z = at((DEEP - 1) / 2, lift);
      return { p: [x, high, z + .02], t: [x, 0, z], f: 30 };
    };
    const near = army => above(army.middle, 3, 0, 3);
    const overview = above((WIDE - 1) / 2, 2, .25, 8);
    const DARK = { sun: [.7, .72, .8], amb: [.5, .52, .66], top: [0, 0, 1 / 7], low: [0, 0, 1 / 7], fog: [900, 1000], dir: [-.4, .8, .5] };

    const rows = armies.map((army, i) => h("div", {
      style: { "--progress": `var(--reveal-${i + 1}, 0)`, opacity: "clamp(.35, calc(.35 + 5.2 * var(--progress)), 1)" },
    }, h("i", { style: { background: army.css }, "aria-hidden": "true" }), h("dt", {}, army.who), h("dd", {}, `about ${count(army.men)}`,
      h("span", { class: "blocks", "aria-hidden": "true", "data-cr-chart-mark": "", style: { "--blocks": army.blocks, color: army.css } }))));
    const sum = h("p", { class: "sum" }, h("b", {}, `About ${count(total)} men,`), " in one day");
    const limits = h("p", { class: "limits" }, "Counts differ: yours 24,000 to 27,000, Wellington's 15,000 to 17,000, Blücher's 7,000 to 8,000. French prisoners are not counted.");
    const aftermath = h("section", { class: "limits" }, h("h3", {}, "19 June, after midnight"),
      h("p", {}, "Paul O’Keeffe puts the dead and wounded on the field at over 50,000. This is a different estimate of the same battle, not additional losses."));
    const side = h("div", { class: "wl-panel tally", "data-cr-chart": "" }, h("h3", {}, "Killed or wounded. Wellington's count includes the missing."), h("dl", { style: { margin: 0 } }, rows), sum, limits, aftermath);

    return diorama({
      id: "one-cube-ten-men", group: "after", kicker: "The night of 18 June", title: "One day costs nearly fifty thousand men",
      alt: "A dark field with small lights, one for every ten men lost",
      side, first: 600, ms: 3600,
      foot: "1 light = 10 men. 1 full block = 1,000 men. Losses are estimates.",
      notes: [
        { at: 5, to: 5, title: "Waterloo teeth", text: "False teeth made with human teeth were sold as \"Waterloo teeth\". Not every set came from this field." },
        { at: 5, to: 5, title: "The bones", text: "Researchers suggest many bones were later dug up and sold, for fertiliser or to the sugar industry." },
      ],
      beats: [
        { light: DARK, cam: { p: [6.4, 5.4, 13], t: [6.4, 1.2, 0], f: 34 }, say: "Here are ten men. From now on, one small light stands for all ten.",
          alt: "Ten small soldiers stand in the dark. Beside them is one small light that stands for all ten." },
        { cam: near(armies[0]), say: `About ${count(armies[0].men)} of your men are killed or wounded.`,
          alt: `${count(armies[0].lights)} blue lights in 25 blocks of 100, one light for ten French soldiers` },
        { cam: near(armies[1]), say: `Wellington loses about ${count(armies[1].men)} men.`,
          alt: `${count(armies[1].lights)} red lights in 17 blocks of 100, one light for ten men of Wellington's army` },
        { cam: near(armies[2]), say: `Blücher's Prussians lose about ${count(armies[2].men)}.`,
          alt: `${count(armies[2].lights)} yellow lights in 7 blocks of 100, one light for ten Prussian soldiers` },
        { cam: overview, say: "Every light is ten men.",
          alt: `All ${count(total / 10)} lights at once: 2,500 blue, 1,700 red and 700 yellow. About ${count(total)} men in one day` },
        { say: "What happened to the dead? Much of it is still uncertain.", alt: "The same field of lights, unchanged" },
        { say: "Closer lights suggest heavier losses. The map shows estimates, not exact locations.",
          alt: "The same 4,900 lights form a sketch map. Blue and red gather around Hougoumont and La Haye Sainte, blue and yellow around Plancenoit to the southeast. Densities are illustrative." },
      ],
      labels: [
        { at: [0, 0], text: "Ten men", cls: "plain", pos: [2, 2.7, 0] },
        { at: [0, 0], text: "1 light = 10 men", cls: "plain", pos: [8.6, 1.6, 0] },
        ...armies.map((army, i) => ({ at: [i + 1, i + 1], text: `${army.tag}: ${count(army.lights)} lights`, cls: ["fr", "al", "pr"][i], pos: [army.middle, 0, -1.2] })),
        ...armies.map((army, i) => ({ at: [4, 5], text: `${army.tag}: ${count(army.lights)} lights`, cls: ["fr", "al", "pr"][i], pos: [army.middle, 0, -2.4] })),
        ...places.map(({ text, x, label }) => ({ at: [6], text, cls: "plain place",
          pos: [overview.t[0] + (x - 960) / 8, 0, overview.t[2] + (label - 540) / 8] })),
      ],
      onBeat(n) {
        side.hidden = n === 0; limits.hidden = n >= 5; sum.hidden = n < 4; aftermath.hidden = n !== 6;
      },
      overlay: { el: canvas, draw }, pixel: 4, layers: ["men", "glow"], capacity: { men: 900, glow: 1 },
      paint({ men, glow }, k) {
        men.begin();
        const stay = 1 - smooth(k.raw[1] / .2);
        if (stay > 0) for (let i = 0; i < 10; i++) men.soldier((i % 5) * .95, 0, (i > 4 ? 1.1 : 0) - .5, 0, { army: "french", scale: .9 * stay });
        men.end();
        glow.begin();
        if (stay > 0) glow.at(8.6, .5, 0).box(0, 0, 0, .5 * stay, .5 * stay, .5 * stay, [3 / 7, 5 / 7, 1]);
        glow.end();
      },
    });
  },
});
