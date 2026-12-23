window.CracktroDeck.slide({
  id: "horses-and-squares",
  scope: true,
  css: `
    .squares-lab { display: grid; gap: 16px; padding: 22px 28px 24px; }
    .squares-lab p { font-size: 25px; line-height: 1.3; font-weight: 600; }
    .squares-lab .wl-controls { padding: 0; gap: 8px; background: none; }
    .squares-lab .wl-controls span { flex: 1 0 100%; font-size: 25px; }
    .squares-lab .wl-controls button { flex: 1; padding: 10px 6px; font-size: 25px; }
    .squares-lab [aria-live] { min-height: 162px; padding-top: 16px; border-top: 4px solid var(--line); }
    .squares-lab [aria-live] b { display: block; margin-bottom: 4px; color: var(--gold); font-size: 30px; }
  `,
  build({ h, C, diorama, terrain, landmarks, ground, grid, square, smooth, mix, clamp, hash }) {
    const NORTH = Math.PI, EAST = Math.PI / 2;
    // The chequerboard: riders ride the gaps of one row straight into the face of the next.
    const P = 8, ROWS = [-14.8, -21.4, -28];
    const squares = ROWS.flatMap((z, row) => [-2, -1, 0, 1, 2].map(j => ({ x: (j + (row % 2 ? .5 : 0)) * P, z, row })));
    const wall = squares.flatMap(({ x, z, row }, q) => [...square(x, z)].map(([sx, sz, yaw, rank], i) => ({ x: sx, z: sz, yaw, rank, i, q, row })));
    const FILES = 24, RANKS = 6;
    const riders = [0, 1].flatMap(wave => Array.from({ length: FILES * RANKS }, (_, n) => {
      const f = n % FILES, r = Math.floor(n / FILES), lane = Math.floor(f / 4) - 3;
      const seed = hash(n, wave + 3), ring = wave === 0 ? seed < .3 : seed < .26;
      return { wave, n, f, r, seed, ring, x: -14.4 + f * 1.25 + hash(n, 1) * .4, lane: (lane + .5) * P, off: ((f % 4) - 1.5) * .62, side: hash(lane + 9, wave) < .5 ? -1 : 1,
        back: r * 1.45 + hash(n, 2) * .7, q: Math.min(4, Math.max(0, lane + 3 - (seed < .18 ? 1 : 0))) + (seed < .1 && wave ? 5 : 0), a: hash(n, 6) * Math.PI * 2 };
    }));
    const pathX = (m, z) => {
      const into = smooth(clamp((-z + 1) / 10)), weave = z < ROWS[0] - 1.8 ? smooth(clamp((ROWS[0] - 1.8 - z) / 3)) - smooth(clamp((ROWS[1] - 1.8 - z) / 3)) : 0;
      return mix(m.x, m.lane + m.off, into) + m.side * weave * P / 2;
    };

    // The trial ground in the valley: 48 figures against one attacker, always the same number.
    const LAB = .1;
    const shapes = {
      line: [...grid(0, LAB + .25, 24, 2, .42, .5, 0)].map(([x, z, r, i]) => ({ x, z, yaw: 0, r, i })),
      column: [...grid(0, LAB + 1.5, 6, 8, .46, .52, 0)].map(([x, z, r, i]) => ({ x, z, yaw: 0, r, i })),
      square: [...square(0, LAB)].map(([x, z, yaw, r], i) => ({ x, z, yaw, r, i })),
    };
    const results = {
      "line/horse": ["Likely to break.", "Riders sweep round the open ends and attack from behind."],
      "line/foot": ["Strong.", "Every musket can fire at once."],
      "line/cannon": ["Best of the three.", "A thin line. Each ball meets few men."],
      "column/horse": ["In danger.", "Only the front can fire, and the sides are open."],
      "column/foot": ["Weak in a firefight.", "Most men stand behind other men and cannot shoot."],
      "column/cannon": ["Bad.", "One ball can pass through the whole depth."],
      "square/horse": ["It holds.", "There is no open end. Points face the horses on every side."],
      "square/foot": ["Weak in a firefight.", "Only one side in four can fire back."],
      "square/cannon": ["The worst place to be.", "Packed tight, slow to move, and easy to hit."],
    };
    let shape = "square", foe = "horse";

    const group = (label, names, pick, get) => {
      const buttons = names.map(name => {
        const button = h("button", { type: "button", "aria-pressed": String(get() === name) }, name[0].toUpperCase() + name.slice(1));
        button.addEventListener("click", () => {
          pick(name);
          buttons.forEach((other, i) => other.setAttribute("aria-pressed", String(names[i] === name)));
          show();
        });
        return button;
      });
      return h("div", { class: "wl-controls", role: "group", "aria-label": label }, h("span", {}, label), buttons);
    };
    const verdict = h("b", {}), reason = h("span", {});
    const report = h("p", { "aria-live": "polite", "aria-atomic": "true" }, verdict, " ", reason);
    const write = () => { [verdict.textContent, reason.textContent] = results[`${shape}/${foe}`]; };
    const side = h("div", { class: "wl-panel squares-lab" },
      group("The soldiers form a", ["line", "column", "square"], name => { shape = name; }, () => shape),
      group("They are attacked by", ["horse", "foot", "cannon"], name => { foe = name; }, () => foe), report);
    write();

    // Guns fire up the slope at x positions that run along the deepest part of each formation.
    const guns = { line: [-3.15, .21, 3.57], column: [-.7, .23, 1.15], square: [-1.44, .2, 1.44] };
    const dots = (brush, points, color = C.snow) => {
      for (let p = 0; p < points.length - 1; p++) {
        const [a, b] = [points[p], points[p + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .55);
        for (let i = 0; i < n; i++) { const x = mix(a[0], b[0], i / n), z = mix(a[1], b[1], i / n); brush.at(x, ground(x, z) + .1, z).box(0, 0, 0, .18, .1, .18, color); }
      }
    };
    const flash = (glow, x, y, z, yaw) => glow.at(x, y, z, yaw).box(0, 0, 0, .2, .2, .3, C.flash).box(0, 0, 0, .34, .1, .12, C.ember);

    function trial({ army, glow }, t, loss) {
      const come = 1 - smooth(clamp(t / .7)), act = t > .7;
      const shots = guns[shape], men = shapes[shape];
      const struck = m => foe === "cannon" && shots.some(x => Math.abs(x - m.x) < .24);
      const loses = m => foe === "horse" && ((shape === "line" && hash(m.i, m.r + 2) < .34) || (shape === "column" && Math.abs(m.x) > .9 && hash(m.i, m.r) < .4)) || foe === "foot" && shape !== "line" && hash(m.i, m.r + 7) < .2 && m.z > LAB + .5;
      const fires = m => foe === "cannon" ? false : shape === "line" ? foe === "foot" || m.r === 0 : shape === "column" ? m.r < 2 : foe === "horse" || m.yaw === 0;
      for (const m of men) {
        const y = ground(m.x, m.z);
        if (act && (struck(m) || loses(m))) { army.death(m.x, y, m.z, loss, .8); continue; }
        const turned = shape === "line" && foe === "horse" && act && hash(m.i, 5) < .4;
        army.soldier(m.x, y, m.z, turned ? NORTH : m.yaw, { army: "allied", scale: .8, lod: 2, pose: shape === "square" && m.r === 0 ? "charge" : fires(m) ? "aim" : "shoulder" });
        if (act && fires(m) && !turned) {
          const dx = Math.sin(m.yaw), dz = Math.cos(m.yaw);
          if (hash(m.i, m.r + 4) < .6) flash(glow, m.x + dx * .95, y + .62, m.z + dz * .95, m.yaw);
          else army.shot(m.x + dx * .5, y + .6, m.z + dz * .5, m.yaw, .4, .34);
        }
      }
      army.flag(shape === "line" ? .23 : 0, ground(0, LAB), shape === "square" ? LAB : shape === "line" ? LAB - .5 : LAB - .3, 0, "allied", .95);

      if (foe === "horse") {
        const count = 26;
        for (let i = 0; i < count; i++) {
          const s = i % 2 ? 1 : -1, n = Math.floor(i / 2);
          let x, z, yaw, tilt = 0;
          if (shape === "square") {
            const a = i / count * Math.PI * 2 + hash(i) * .12, stop = i % 4 === 0;
            const R = stop ? 3 : 3.7 + hash(i, 2) * .7; x = Math.sin(a) * R * 1.12; z = LAB + Math.cos(a) * R;
            yaw = stop ? a + NORTH : a + EAST; tilt = stop ? -.42 : 0;
          } else if (shape === "line") {
            // Three stages of one ride: up to the end, round it, and into the back of the line.
            if (n < 4) { x = s * (6 + n % 2 * .7); z = LAB + 3.4 - n * 1.2; yaw = NORTH; }
            else if (n < 7) { x = s * (5.7 - (n - 4) * 1.1); z = LAB - 2.6 - (n % 2) * .7; yaw = -s * EAST; }
            else { x = s * (4.5 - (n - 7) * .8); z = LAB - 1.25; yaw = 0; }
          } else {
            const deep = n % 6, far = Math.floor(n / 6);
            x = s * (2.25 + far * 1.1 + hash(i, 3) * .3); z = LAB + 1.9 - deep * .95; yaw = -s * EAST;
          }
          const gx = mix(x, (i % 13 - 6) * .95, come), gz = mix(z, 8 + Math.floor(i / 13) * 1.5, come);
          army.rider(gx, ground(gx, gz), gz, come > .1 ? NORTH : yaw, { phase: gx + gz + i, scale: .88, tilt: come > .1 ? 0 : tilt });
        }
        if (act && shape === "line") for (const s of [-1, 1]) dots(glow, [[s * 7.2, LAB + 5.4], [s * 7.2, LAB - 2], [s * 6.4, LAB - 4.2], [s * 1.4, LAB - 4.2]]);
      }
      if (foe === "foot") {
        for (const [x, z, r, i] of grid(0, LAB + 4.7, 24, 2, .42, .5, NORTH)) {
          const gz = z + come * 4, y = ground(x, gz);
          if (act && shape === "line" && hash(i, r + 11) < .22) { army.death(x, y, gz, loss, .8); continue; }
          army.soldier(x, y, gz, NORTH, { army: "french", scale: .8, lod: 2, phase: gz, pose: "aim" });
          if (act && r === 0 && hash(i, r + 5) < .6) flash(glow, x, y + .62, gz - .95, NORTH);
        }
        army.flag(.23, ground(0, LAB + 5.5), LAB + 5.5 + come * 4, 0, "french", .95);
      }
      if (foe === "cannon") {
        const spread = [-3.4, .2, 3.8];
        shots.forEach((x, g) => {
          const from = spread[g], z = LAB + 6.3;
          army.cannon(from, ground(from, z), z, Math.atan2(x - from, -7), { scale: 1.15, recoil: act ? .3 : 0 });
          for (const s of [-.9, .9]) army.soldier(from + s, ground(from + s, z + .5), z + .5, NORTH, { army: "french", scale: .8, lod: 2 });
          if (!act) return;
          army.shot(from, ground(from, z) + .6, z - 1, NORTH, .5, .8);
          const end = shape === "line" ? LAB - 2 : LAB - 4;
          for (let i = 0; i <= 34; i++) {
            const pz = mix(z - 2, end, i / 34), px = pz > LAB + 2.2 ? mix(x, from, (pz - LAB - 2.2) / (z - LAB - 2.2)) : x;
            glow.at(px, ground(px, pz) + .5, pz).box(0, 0, 0, .1, .1, .2, C.ember);
          }
          glow.at(x, ground(x, end) + .5, end).box(0, 0, 0, .3, .3, .3, C.dark);
        });
      }
    }

    const slide = diorama({
      id: "horses-and-squares", group: "battle", battle: true, kicker: "The great cavalry charge", title: "Nine thousand horsemen meet a wall",
      alt: "The ridge at Mont-Saint-Jean in the afternoon", ms: 3400, first: 2600, side,
      foot: "One figure stands for many. Totals are estimates. The last step is a rule of thumb.",
      notes: [
        { at: 0, to: 1, title: "Horses under Ney", text: "Ney reportedly had four or five horses shot under him that day." },
        { at: 2, to: 3, title: "The horses", text: "Nobody counted the horses that died that day. Estimates run from about 7,000 to 20,000." },
      ],
      beats: [
        { when: "About 16:00", time: "16:00", march: .8, light: "noon", cam: { p: [2.8, 5, 13.4], t: [-.2, .2, -6], f: 34 },
          say: "Marshal Ney seems to think Wellington is leaving. He sends cuirassiers: horsemen in steel breastplates.",
          alt: "Low behind a mass of French horsemen in steel breastplates, galloping up the slope towards the crest." },
        { time: "16:00", march: .8, badges: ["hides", "blinds"], cam: { p: [-4, 20.5, 5], t: [-.4, 0, -13.6], f: 40 },
          say: "Over the crest there is no retreat. Foot soldiers stand in squares, bayonets out on all four sides.",
          alt: "From above the crest. The riders come over the top and find a chequerboard of red infantry squares, each with a flag in the middle." },
        { time: "16:00", march: .82, cam: { p: [6.4, 13.4, -1.6], t: [.9, -.6, -17.4], f: 36 },
          say: "A horse will not run onto a wall of points. The riders circle, and the squares fire at them from every side.",
          alt: "Closer. Horses stop and rear in front of the bayonets. Other riders stream through the gaps between the squares, under fire." },
        { time: "17:00", march: .88, cam: { p: [-9, 21, 3], t: [.4, 0, -16.6], f: 43 },
          say: "About 9,000 horsemen in all come in wave after wave, with little help from guns or foot soldiers. The squares hold.",
          alt: "High above. A second wave pours in while the first rides back. Every red square still stands." },
        { time: "17:00", march: .88, cam: { p: [2.7, 11, 19.5], t: [2.7, 0, .7], f: 36 },
          say: "Try it yourself. A square stops horses. Now see what guns and foot soldiers do to it.",
          alt: "A trial ground in the valley. One formation of red soldiers faces one kind of French attack, chosen with the buttons." },
      ],
      onBeat(n) { side.hidden = n !== 4; },
      labels: [
        { at: [0, 0], text: "French cuirassiers", cls: "fr", pos: [-4.4, 3.6, 0] },
        { at: [1, 1], text: "Allied squares", cls: "al", pos: [-8, 4.7, -14.8] }, { at: [3, 3], text: "Allied squares", cls: "al", pos: [-4, 4.6, -21.4] },
        { at: [1, 1], text: "French cavalry", cls: "fr", pos: [-10, 4.6, -10] },
        { at: [2, 2], text: "Allied square", cls: "al", pos: [0, 5, -14.8] },
        { at: [3, 3], text: "French cavalry", cls: "fr", pos: [4, 4.2, -5] },
        { at: [4, 4], text: "Allied foot soldiers", cls: "al", pos: [0, 3.5, LAB - .5] }, { at: [4, 4], text: "French attackers", cls: "fr", pos: () => foe === "foot" ? [7.3, .4, 4.6] : foe === "cannon" ? [7, .4, 5.7] : shape === "square" ? [0, 0, 5.4] : [4.2, 0, 5.4] },
      ],
      layers: ["ground", "army", "glow"], capacity: { ground: 9800, army: 17000, glow: 900 },
      statics({ ground: land }) {
        terrain(land, { z0: -13, z1: 24, x0: -30, x1: 30, wet: .3 });
        terrain(land, { z0: -36, z1: -13, x0: -30, x1: 30, wet: .3, soil: false });
        landmarks(land, { only: "west" });
      },
      paint({ army, glow }, k) {
        army.begin(); glow.begin();
        if (k.shot(4) > .55) { trial({ army, glow }, k(4), k(4, .7, 1)); army.end(); glow.end(); return; }

        if (k.shot(1) > .2) for (const m of wall) {
          const y = ground(m.x, m.z);
          army.soldier(m.x, y, m.z, m.yaw, { army: "allied", scale: .82, lod: m.row === 0 ? 2 : m.row === 1 ? 1 : 0, pose: m.rank ? "aim" : "charge" });
          if (m.rank !== 1 || !k(2)) continue;
          const seed = hash(m.i, m.q), pulse = (k(2) * 1.6 + k(3) * 3 + seed * 1.3) % 1, dx = Math.sin(m.yaw), dz = Math.cos(m.yaw);
          if (pulse > .78) flash(glow, m.x + dx * 1.35, y + .66, m.z + dz * 1.35, m.yaw);
          else if (pulse < .5 && seed < .55) army.shot(m.x + dx, y + .62, m.z + dz, m.yaw, .24 + pulse, .5);
        }
        if (k.shot(1) > .35) for (const q of squares) army.flag(q.x, ground(q.x, q.z), q.z, 0, "allied", 1.25);

        const travel = k(0) * 4 + k(1) * 10;
        for (const m of riders) {
          const impact = .45 + m.seed * .3;
          const lost = m.wave === 0 && hash(m.n, 14) < .16 ? k(2, impact, .8 + m.seed * .2) : 0;
          if (lost >= 1) continue;
          const advance = lost > 0 ? impact : k(2);
          let x, z, yaw = NORTH, tilt = 0, phase;
          if (m.wave === 0) {
            const go = travel + advance * 12.5 - 3.5;
            z = .8 + m.back - go; phase = go;
            const home = smooth(k(3, m.seed * .12, 1));
            if (home > 0) { z += home * (15 + m.seed * 3); phase -= home * 18; yaw = 0; }
            x = pathX(m, z);
          } else {
            if (!k(3)) continue;
            const go = smooth(k(3, .05 + m.seed * .08, 1)) * 27;
            z = 6 + m.back - go; phase = go; x = pathX(m, z);
            if (z > 3) continue;
          }
          if (yaw === NORTH) yaw -= Math.atan2(pathX(m, z - .5) - pathX(m, z), .5);
          const near = m.wave ? smooth(k(3, .55, .95)) : smooth((advance - .15) / .65) * (1 - smooth(k(3, 0, .3)));
          if (m.ring && near > 0) {
            const c = squares[m.q], stop = m.seed < .14 || (m.n % 3 === 0), a = m.a + (m.wave ? k(3) : advance) * (stop ? 0 : 1.3), R = stop ? 2.95 : 3.25;
            const rx = c.x + Math.sin(a) * R, rz = c.z + Math.cos(a) * R;
            x = mix(x, rx, near); z = mix(z, rz, near); phase += a * 3;
            if (near > .5) { yaw = stop ? a + NORTH : a + EAST; tilt = stop ? -.42 : 0; }
          }
          if (lost > 0) { army.death(x, ground(x, z), z, lost, 1.2); continue; }
          army.rider(x, ground(x, z), z, yaw, { phase: phase + m.seed * 6, scale: .92, tilt });
        }
        army.end(); glow.end();
      },
    });
    const show = () => { write(); slide.redraw(); };
    return slide;
  },
});
