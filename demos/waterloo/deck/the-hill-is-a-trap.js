window.CracktroDeck.slide({
  id: "the-hill-is-a-trap",
  scope: true,
  css: `
    .hill-verbs { list-style: none; counter-reset: verb; }
    .hill-verbs li { display: grid; grid-template-columns: 172px 1fr; align-items: baseline; gap: 14px; padding: 8px 14px; color: #a9a8bd; font-size: 23px; line-height: 1.2; }
    .hill-verbs b { font: 800 26px/1.2 "Monaspace Neon", ui-monospace, monospace; }
    .hill-verbs li[data-lit] { color: var(--text); }
    .hill-verbs li[data-lit] b { color: var(--gold); }
    .hill-verbs li[data-now] { background: var(--gold); color: #1b1405; }
    .hill-verbs li[data-now] b { color: #1b1405; }
    .wl-the-hill-is-a-trap .wl-foot { width: 1230px; }
    .wl-the-hill-is-a-trap .wl-side { padding: 14px; }
    .wl-side[data-small] { justify-self: end; }
    .wl-side[data-small] li { padding: 3px 14px; grid-template-columns: auto; }
    .wl-side[data-small] li span { display: none; }
  `,
  build({ h, C, diorama, terrain, landmarks, ground, grid, span, smooth, mix, guess, count, places, farm, hash, battleLight }) {
    const { FRONT, allies, emperor, visibleLine } = window.WaterlooScenes;
    // The slice of ridge that stays when the rest sinks away.
    const CUT = -2, BACK = 10, SIDE = { p: [-56, 12, 3.7], t: [2, 1.6, 3.7], f: 31 }, CREST = { p: [-32, 8.6, -5.4], t: [4, 2.6, -5.4], f: 28 };
    const verbs = [["Hides", "its army behind the crest"], ["Shields", "it from your guns"], ["Exhausts", "whoever climbs"],
      ["Blinds", "them at the lane"], ["Springs", "shut at close range"]];
    const rows = verbs.map(([verb, rest]) => h("li", {}, h("b", {}, verb), h("span", {}, rest)));
    const list = h("ol", { class: "hill-verbs", "aria-label": "Five things the hill does" }, rows);
    const hidden = allies.filter(([x]) => x > CUT && x < BACK);
    const column = [...grid(4, 0, 9, 14, .52, .56, Math.PI)];
    const arc = (a, b, top, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) + top * 4 * t * (1 - t), mix(a[2], b[2], t)];
    const shots = [
      { x: 0, from: 12.6, to: -5.2, top: 1.6, hit: true }, { x: 5, from: 12.6, to: -24, top: 4.6 },
      { x: 9, from: 12.6, to: -3.4, top: 1.2, hit: true }, { x: 2, from: 12.6, to: -25, top: 6 },
    ];
    const side = h("div", { class: "wl-panel wl-side" }, list);
    return diorama({
      id: "the-hill-is-a-trap", group: "trap", kicker: "Mont-Saint-Jean, cut open", title: "The hill hides an army",
      alt: "The ridge of Mont-Saint-Jean",
      side,
      first: 600, ms: 3400, infantry: true,
      foot: "Height exaggerated: the real ridge is low. Historians disagree on how much of the left was hidden.",
      notes: [
        { at: 1, to: 5, title: "He was warned", text: "Reille had fought Wellington in Spain. He told Napoleon how stubborn British infantry was in a prepared position." },
        { at: 1, to: 5, title: "Chosen a year early", text: "Wellington had looked over this ground the year before." },
        { at: 1, to: 5, title: "A mixed army", text: "Fewer than half of Wellington's men were British. Others were Dutch, Belgian and German." },
      ],
      beats: [
        { light: battleLight(11.5), cam: FRONT, say: "The same hill. The same thin red line. Now cut it open." },
        { when: "1", cam: SIDE, say: "It hides. About 68,000 men are in Wellington's army, and most of them stand behind the crest.",
          alt: "A slice through the ridge, seen from the side. Your slope is on the right. Behind the crest, on the left, stand blocks of hidden infantry." },
        { when: "2", say: "It shields. Your shot hits the front slope or sails over. Your gunners cannot see what they are aiming at." },
        { when: "3", say: "It exhausts. Your columns cross the valley and climb through mud and tall crops, under fire all the way." },
        { when: "4", cam: CREST, say: "It blinds. The lane along the top is sunken in places. They reach it out of breath and see nothing beyond." },
        { when: "5", say: "It springs. The hidden line steps up and every musket fires. In your column, only the front ranks can answer." },
        { cam: FRONT, say: "Wellington has about 68,000 men. From here you still see one thin line." },
      ],
      labels: [
        { at: [1, 5], text: "Hidden infantry", cls: "al", pos: n => n > 3 ? [2, 4.3, -15.4] : [0, 5.2, -17.5] }, { at: [1, 3], text: "Crest", cls: "plain", pos: [4, 6.4, -9.4] },
        { at: [1, 5], text: "Your guns", cls: "fr", pos: [-2, 5.2, 12.4] }, { at: [3, 5], text: "Your column", cls: "fr", pos: n => n === 3 ? [2, 4.1, 0] : [2, 5.2, -5.4] },
        { at: [4, 4], text: "Sunken lane", cls: "plain", pos: [-2, 1.6, -10] },
      ],
      onBeat(n) {
        side.hidden = n === 0; side.toggleAttribute("data-small", n === 6);
        rows.forEach((row, i) => { row.toggleAttribute("data-lit", i < n); row.toggleAttribute("data-now", i === n - 1); });
        return (n === 1 || n === 6) && guess.value ? `You guessed ${count(guess.value)}.` : "";
      },
      layers: ["ground", "near", "far", "army"], capacity: { ground: 1300, near: 5200, far: 2600, army: 14000 },
      statics({ ground: slice, near, far }) {
        terrain(slice, { x0: CUT, x1: BACK, wet: .35 });
        terrain(far, { x0: BACK, x1: 28, wet: .35 });
        terrain(near, { x0: -34, x1: CUT, wet: .35 });
        landmarks(near, { only: "west" });
        const [x, z] = places.haieSainte;
        farm(near, x, ground(x, z), z);
      },
      paint({ army }, k, view) {
        const open = k.shot(1) * (1 - k.shot(6)), sink = -30 * open * open;
        for (const name of ["near", "far"]) { const node = view.nodes.get(name); node.position[1] = sink; node.visible = +(open < .98); }
        const from = open > .02 ? CUT : -99, to = open > .02 ? BACK : 99;
        army.begin();
        visibleLine(army, from, to);
        if (open < .5) emperor(army);
        const rise = smooth(k(5, 0, .4)) * (1 - k.shot(6));
        const back = k.raw[6] > 0;
        if (open > .02) for (const [x, z, , row, r] of hidden) {
          const go = row === 0 ? rise : 0, pz = z + go * 3.2;
          army.soldier(x, ground(x, pz), pz, 0, { army: "allied", scale: .82, phase: go * 3.2, pose: go > .95 && r < 2 && !back ? "aim" : "shoulder", lod: 1 });
          if (go >= 1 && r === 0 && !back) army.shot(x, ground(x, pz) + .62, pz, 0, k(5, .42 + hash(x) * .1, .78 + hash(x) * .1), .6);
        }
        if (open > .02) for (const x of [0, 2, 5, 9]) army.cannon(x, ground(x, 13), 13.4, Math.PI, { scale: 1, recoil: -Math.max(0, .5 - k(2) * 2) * +(k(2) > 0) });
        // Shot leaves a red trail, so each miss stays readable.
        const fade = 1 - k.shot(3);
        if (k(2) > 0 && fade > 0) for (const [i, shot] of shots.entries()) {
          const t = k(2, i * .1, .7 + i * .1), a = [shot.x, ground(shot.x, shot.from) + .8, shot.from], b = [shot.x, ground(shot.x, shot.to) + (shot.hit ? 0 : 5), shot.to];
          for (let j = 1; j <= 40 * t; j++) { const p = arc(a, b, shot.top, j / 40); army.at(...p).box(0, 0, 0, .2 * fade, .2 * fade, .3 * fade, C.ember); }
          if (t > 0 && t < 1) army.at(...arc(a, b, shot.top, t)).box(0, 0, 0, .5, .5, .5, C.black);
          army.shot(shot.x, a[1], shot.from, Math.PI, t * 1.6, 1.2);
          if (shot.hit) army.puff(shot.x, b[1], shot.to, k(2, .7 + i * .1, 1.0), 2);
        }
        const climb = smooth(k(3)) * 14 + smooth(k(4)) * 4.4;
        if (k(3) > 0 && open > .02) for (const [x, z, r, c] of column) {
          const pz = 9.6 + z - climb, dead = k(5, .5 + hash(c, r) * .12, .92 + hash(r, c) * .06);
          const early = .5 + hash(r) * .2, lostEarly = hash(r * 5, c) < .1 ? k(3, early, .9) : 0;
          if (lostEarly > 0) {
            const at = 9.6 + z - smooth(early) * 14;
            army.death(x, ground(x, at), at, lostEarly, .8);
          } else if (r < 4 && hash(c * 3, r) < .72 && dead > 0) army.death(x, ground(x, pz), pz, dead, .9);
          else army.soldier(x, ground(x, pz), pz, Math.PI, { scale: .82, phase: climb, pose: r === 0 && k(5) > .3 ? "aim" : "shoulder" });
        }
        // The attacker's line of sight stops at the bank of the lane.
        if (k(4) > .5 && open > .5) for (let j = 0; j < 16 * k(4, .5, 1); j++) army.at(-1.6, 4.35, -6.6 - j * .24).box(0, 0, 0, .1, .1, .12, C.flash);
        army.end();
      },
    });
  },
});
