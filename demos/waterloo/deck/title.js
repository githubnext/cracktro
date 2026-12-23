(() => {
  const OPENING = "18 June 1815. The last battle of Napoleon Bonaparte. Press right to march.";
  // Remove this one constant (and its use below) if the deck ships without sound.
  const DRUMS = "M for the drums.";
  const LINE = [OPENING, DRUMS].join(" ");

  window.CracktroDeck.slide({
    id: "title",
    scope: true,
    css: `
      .wl-title .wl-head { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); }
      .wl-title .wl-foot { display: none; }
      .title-line, .title-sine { position: absolute; left: 0; right: 0; bottom: 84px; height: 112px; margin: 0; background: #12121de6; border-block: 4px solid; border-image: linear-gradient(90deg, #4a63d8 33.3%, #f6f1e4 33.3% 66.6%, #d8412f 66.6%) 1; }
      .title-sine canvas { position: absolute; inset: 0; width: 1920px; height: 104px; }
      .wl-title .title-line { display: grid; place-items: center; color: var(--gold); font-size: 42px; line-height: 1.2; font-weight: 700; white-space: nowrap; clip-path: inset(50%); }
      :scope.cr-still .title-line, html.motion-off .wl-title .title-line { clip-path: none; }
      :scope.cr-still .title-sine, html.motion-off .wl-title .title-sine { display: none; }
      @media (prefers-reduced-motion: reduce) { .wl-title .title-line { clip-path: none; } .title-sine { display: none; } }
      @media (forced-colors: active) {
        .wl-title .title-line { clip-path: none; } .title-sine { display: none; }
        .wl-title .wl-head { width: auto; height: auto; clip-path: none; overflow: visible; }
      }
    `,
    build({ h, C, diorama, terrain, mix3, smooth, clamp, hash, shade, glyph }) {
      const REST = 3.3, CELL = 8, SPEED = 210, GAP = 340;
      const PERIOD = 6.4, RIDGE = -34, LOGO = 13.1;
      const guns = [-23, -17.5, -12.5, -7.6, 8.2, 13, 18.4, 23.6].map((x, i) => ({ x, at: (i * 3 % 8) / 8 * PERIOD }));
      let now = REST, origin;

      const height = (x, z) => {
        const ridge = smooth((-z - 24) / 9) * 2.6, knoll = 2.1 * Math.max(0, 1 - Math.hypot(x / 8.5, (z - 3) / 6) ** 2);
        return Math.round((ridge + knoll + Math.sin(x * .5 + z * .3) * .22) * 4) / 4;
      };
      const CHROME = [[.5, .7, 1], [.74, .88, 1], [1, 1, 1], [.5, .56, .82], [.8, .5, .26], [1, .76, .34], [1, .95, .76]];
      const COPPER = [[.14, .26, .95], [.72, .73, .82], [.92, .12, .1]];

      const slide = diorama({
        id: "title", group: "intro", title: "Waterloo", live: true, first: 200,
        alt: "The word Waterloo in chrome letters over blue, white and red bars. Below it, Napoleon sits on a white horse in front of a striped setting sun, and guns flash on the far ridge",
        disc: { at: [0, .078, -1], size: .152 },
        beats: [{ light: "dusk", say: "", cam: { p: [0, 2.6, 22], t: [0, 7.2, -8], f: 40 } }],
        layers: ["ground", "army", "glow"], capacity: { ground: 5200, army: 1800, glow: 900 },
        statics({ ground }) {
          terrain(ground, { x0: -42, x1: 42, z0: -38, z1: 14, base: -1, heightAt: height, soil: false,
            colorAt: (x, z) => shade(mix3(C.grass, C.mud, z < -22 ? .25 : .35 + hash(x, z) * .5), .8 + hash(z, x) * .35) });
        },
        paint({ army, glow }) {
          army.begin(); glow.begin();
          // Copper bars: one lit band per flag colour, dark at both edges.
          glow.at(0, 0, -17);
          COPPER.forEach((color, bar) => {
            for (let i = 0; i < 9; i++) {
              const shine = Math.sin((i + .5) / 9 * Math.PI);
              glow.box(0, 21.9 - bar * 2.95 - i * .32, 0, 100, .33, .1, shine > .92 ? mix3(color, [1, 1, 1], .3) : mix3([.05, .03, .12], color, shine));
            }
          });
          const turn = Math.sin(now * .55 - 1.13) * .13, face = d => [Math.sin(turn) * d, LOGO, -9 + Math.cos(turn) * d];
          army.text("WATERLOO", ...face(-.3), { cell: .66, depth: 2.2, yaw: turn, color: r => shade(CHROME[r], .5) });
          glow.text("WATERLOO", ...face(.6), { cell: .66, depth: .12, yaw: turn, color: r => CHROME[r] });
          // A dark edge round every letter keeps the chrome readable where it crosses the white bar.
          glow.at(...face(.4), turn, .66);
          [..."WATERLOO"].forEach((letter, n) => glyph(letter).forEach((row, r) => [...row].forEach((bit, c) => {
            if (bit === "1") glow.box(n * 6 + c - 23, 6.5 - r, 0, 1.75, 1.75, .1, [.05, .04, .13]);
          })));

          army.mountedEmperor(0, height(0, 3) - .1, 3, .92, { scale: 1.75 });
          for (const { x, at } of guns) {
            const z = RIDGE + 3, y = height(x, z), t = (now - at + PERIOD * 4) % PERIOD;
            army.cannon(x, y, z, x * -.012, { scale: 1.5, recoil: t < .9 ? (1 - t / .9) * .7 : 0 });
            if (t < .34) {
              const s = 1 - t / .5;
              glow.at(x, y + 1.2, z + 2).box(0, 0, 0, 2.3 * s, 2.3 * s, .4, C.flash).box(0, 0, .1, 3.8 * s, .7 * s, .4, C.gold).box(0, 0, .3, 1.1 * s, 1.1 * s, .4, [1, 1, 1]);
            }
            army.puff(x, y + .8, z + 2.2, clamp(t / 2.4), 2.6);
          }
          army.end(); glow.end();
        },
      });

      const canvas = h("canvas", { width: 1920, height: 104 });
      slide.el.append(h("div", { class: "title-sine", "aria-hidden": "true" }, canvas), h("p", { class: "title-line" }, LINE));
      const pen = canvas.getContext("2d");
      const columns = [...LINE.toUpperCase()].flatMap(letter => {
        const rows = glyph(letter);
        return Array.from({ length: 6 }, (_, c) => rows.map(row => row[c] === "1"));
      });
      const INK = ["#fff0b8", "#ffd84f", "#ffc02e", "#ff9d2a", "#ff7a2c", "#f9552f", "#e8392f"];
      const span = columns.length * CELL + GAP;
      function scroll(t) {
        pen.clearRect(0, 0, 1920, 104);
        const travel = Math.max(0, t - 1.4) * SPEED;
        for (let copy = 0; copy < 2; copy++) columns.forEach((column, i) => {
          const x = 96 - travel % span + copy * span + i * CELL;
          if (x < -CELL || x > 1920 || (copy && travel < 1)) return;
          // Peak to trough is 28 px, half of a 56 px letter.
          const y = 24 + Math.sin(x * .0062 + t * 1.9) * 14;
          column.forEach((on, r) => { if (on) { pen.fillStyle = INK[r]; pen.fillRect(x, y + r * CELL, CELL + .5, CELL + .5); } });
        });
      }

      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      const resting = () => reduced.matches || document.documentElement.classList.contains("motion-off") || slide.el.classList.contains("cr-still");
      const base = { enter: slide.enter, tick: slide.tick, still: slide.still };
      const pose = t => { if (t !== now) { now = t; slide.redraw(); } };
      return Object.assign(slide, {
        enter(dir) { origin = undefined; return base.enter.call(this, dir); },
        tick(t, frame) {
          if (resting()) pose(REST);
          else { origin ??= t; pose((t - origin) / 1000); scroll(now); }
          return base.tick.call(this, t, frame);
        },
        still() { pose(REST); slide.redraw(); return base.still.call(this); },
      });
    },
  });
})();
