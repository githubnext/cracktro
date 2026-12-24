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
      .title-date { position: absolute; top: 10px; left: 720px; z-index: 2; background: #17122c; border: 4px solid #ffc65c; box-shadow: 0 5px #150c28; padding: 10px 32px; image-rendering: pixelated; width: 480px; height: 70px; }
      .wl-title::before { content: ""; position: absolute; top: 39px; left: 20%; width: 60%; height: 6px; border-block: 2px solid #ffc65c; z-index: 1; }
      .title-language { position: absolute; top: 528px; width: 410px; padding: 22px 0; border: 4px solid #ffcf68; box-shadow: 0 8px #321428; background: #17122c; color: #fff2ca; font: 700 42px/1.1 var(--sans); cursor: pointer; }
      .title-language[lang="fr"] { left: 140px; }
      .title-language[lang="en"] { right: 140px; }
      .title-language[aria-pressed="true"] { background: #ffcf68; color: #17122c; }
      .title-language:is(:hover, :focus-visible) { outline: 5px solid white; outline-offset: 6px; }
      .title-line, .title-sine { position: absolute; left: 0; right: 0; bottom: 84px; height: 112px; margin: 0; background: #12121de6; border-block: 4px solid; border-image: linear-gradient(90deg, #4a63d8 33.3%, #f6f1e4 33.3% 66.6%, #d8412f 66.6%) 1; }
      .title-sine canvas { position: absolute; inset: 0; width: 1920px; height: 104px; }
      .wl-title .title-line { display: grid; place-items: center; color: var(--gold); font-size: 42px; line-height: 1.2; font-weight: 700; white-space: nowrap; clip-path: inset(50%); }
      .title-copy { position: absolute; left: 0; bottom: 84px; width: 1920px; height: 112px; }
      .title-copy .title-line { bottom: auto; right: auto; text-align: center; }
      :scope.cr-still .title-line, html.motion-off .wl-title .title-line { clip-path: none; }
      :scope.cr-still .title-sine, html.motion-off .wl-title .title-sine { display: none; }
      @media (prefers-reduced-motion: reduce) { .wl-title .title-line { clip-path: none; } .title-sine { display: none; } }
      @media (forced-colors: active) {
        .title-date, .wl-title::before { display: none; }
        .title-language { top: 180px; }
        .title-language[aria-pressed="true"] { border-style: double; border-width: 8px; }
        .wl-title .title-line { clip-path: none; } .title-sine { display: none; }
        .wl-title .wl-head { width: auto; height: auto; clip-path: none; overflow: visible; }
      }
    `,
    build({ h, C, diorama, terrain, mix3, smooth, clamp, hash, shade, glyph }) {
      const REST = 3.3, CELL = 8, SPEED = 210, GAP = 340;
      const PERIOD = 6.4, RIDGE = -34, LOGO = 12;
      const guns = [-23, -17.5, -12.5, -7.6, 8.2, 13, 18.4, 23.6].map((x, i) => ({ x, at: (i * 3 % 8) / 8 * PERIOD }));

      const height = (x, z) => {
        const ridge = smooth((-z - 24) / 9) * 2.6, knoll = 2.1 * Math.max(0, 1 - Math.hypot(x / 8.5, (z - 3) / 6) ** 2);
        return Math.round((ridge + knoll + Math.sin(x * .5 + z * .3) * .22) * 4) / 4;
      };
      const COPPER = [[.14, .26, .95], [.72, .73, .82], [.92, .12, .1]];
      const chrome = ["#80b3ff", "#bde0ff", "#ffffff", "#808fd1", "#cc8042", "#ffc257", "#fff2c2"];
      const word = [..."WATERLOO"], width = (word.length * 6 - 1) * 3 + 2;
      const letters = [], rim = new Set();
      // Each font pixel has a 3 × 3 face, with a dark lip one cell behind it.
      word.forEach((letter, n) => glyph(letter).forEach((row, r) => [...row].forEach((bit, c) => {
        if (bit !== "1") return;
        const x = (n * 6 + c) * 3, y = (6 - r) * 3;
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) rim.add(x + i + width * (y + j));
        for (let i = 1; i <= 3; i++) for (let j = 1; j <= 3; j++) {
          for (let z = 0; z < 5; z++) letters.push([x + i, y + j, z, "steel"]);
          letters.push([x + i, y + j, 6, `band${r}`]);
        }
      })));
      for (const p of rim) letters.push([p % width, Math.floor(p / width), 5, "ink"]);

      // A gilt imperial eagle above the fringed tricolour.
      const standard = [];
      for (let y = 0; y < 38; y++) {
        standard.push([6, y, 2, "gold"], [7, y, 2, "shaft"]);
      }
      const eagle = [
        "1100011100011",
        "1110001100111",
        "1111111111111",
        "0111111111110",
        "0101111111010",
        "0000011100000",
        "0000111110000",
        "0001111111000",
      ];
      eagle.forEach((row, r) => [...row].forEach((bit, x) => {
        if (bit === "1") standard.push([x, 45 - r, 2, "gold"]);
      }));
      for (let x = 0; x < 36; x++) {
        const fold = Math.round(2 * Math.sin(x * .27)), z = 2 + fold;
        const stripe = ["blue", "white", "red"][Math.floor(x / 12)];
        for (let y = 0; y < 22; y++) {
          const trim = y === 0 || y === 21 || x === 35;
          const role = trim ? "gold" : stripe;
          standard.push([8 + x, 13 + y + fold, z, role], [8 + x, 13 + y + fold, z + 1, role]);
        }
        if (x % 2) standard.push([8 + x, 12 + fold, z, "gold"]);
      }
      // Embroider the monogram and paired laurel branches on the folded cloth.
      const stitch = (x, y, role) => standard.push([8 + x, 13 + y, 4 + Math.round(2 * Math.sin(x * .27)), role]);
      glyph("N").forEach((row, r) => [...row].forEach((bit, x) => {
        if (bit === "1") stitch(16 + x, 13 - r, "shaft");
      }));
      const branch = ["00000100", "00000110", "00000011", "00001010", "00001110", "00000011",
        "00001010", "00001110", "00000110", "00010100", "00011100", "00110000", "11000000"];
      branch.forEach((row, r) => [...row].forEach((bit, x) => {
        if (bit === "1") {
          stitch(17 - x, 15 - r, "braid");
          stitch(19 + x, 15 - r, "braid");
        }
      }));

      const slide = diorama({
        id: "title", group: "intro", title: "Waterloo", live: true, first: REST * 1000,
        alt: "Waterloo in chrome letters over blue, white and red bars. A gold-fringed French flag stands in front of a striped setting sun. Guns flash on the far ridge.",
        disc: { at: [0, .078, -1], size: .152 },
        beats: [{ light: "dusk", say: "", cam: { p: [0, 2.6, 22], t: [0, 7.2, -8], f: 40 } }],
        volumes: [{
          id: "waterloo-chrome", size: [width, 23, 7], cellSize: .22,
          position: [0, LOGO + 7 * .66 / 2, -9.13],
          palette: {
            steel: { color: "#51517f" }, ink: { color: "#110d32" },
            ...Object.fromEntries(chrome.map((color, r) => [`band${r}`, { color, emission: .42 }])),
          },
          source: { type: "cells", cells: letters },
        }, {
          id: "command-standard", size: [44, 46, 7], cellSize: .12, position: [-.24, 4.36, 3],
          palette: {
            braid: { color: "#d88b16", emission: .25 },
            shaft: { color: "#452333" }, gold: { color: "#ffcf53", emission: .42 },
            blue: { color: "#315cde", emission: .3 }, white: { color: "#fff8e6", emission: .34 },
            red: { color: "#e12c24", emission: .28 },
          },
          source: { type: "cells", cells: standard },
        }],
        layers: ["ground", "army", "glow"], capacity: { ground: 5200, army: 1800, glow: 64 },
        statics({ ground }) {
          terrain(ground, { x0: -42, x1: 42, z0: -38, z1: 14, base: -1, heightAt: height, soil: false,
            colorAt: (x, z) => shade(mix3(C.grass, C.mud, z < -22 ? .25 : .35 + hash(x, z) * .5), .8 + hash(z, x) * .35) });
        },
        paint({ army, glow }, k) {
          army.begin(); glow.begin();
          // Copper bars: one lit band per flag colour, dark at both edges.
          glow.at(0, 0, -17);
          COPPER.forEach((color, bar) => {
            for (let i = 0; i < 9; i++) {
              const shine = Math.sin((i + .5) / 9 * Math.PI);
              glow.box(0, 21.2 - bar * 2.95 - i * .32, 0, 100, .33, .1, shine > .92 ? mix3(color, [1, 1, 1], .3) : mix3([.05, .03, .12], color, shine));
            }
          });
          // Stagger four-point glints along the upper chrome edge.
          for (const [i, x] of [-14.3, -5.7, 2.2, 12.9].entries()) {
            const s = Math.max(0, Math.cos(k.t * 2.4 - i * Math.PI / 2)) ** 8;
            if (s < .02) continue;
            glow.at(x, LOGO + 4.55, -8.2)
              .box(0, 0, 0, 2.5 * s, .1, .1, [1, 1, 1])
              .box(0, 0, 0, .1, 1.6 * s, .1, [1, 1, 1])
              .box(0, 0, 0, .35 * s, .35 * s, .1, [1, 1, 1]);
          }
          for (const { x, at } of guns) {
            const z = RIDGE + 3, y = height(x, z), t = (k.t - at + PERIOD) % PERIOD;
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

      const date = h("canvas", { class: "title-date", width: 59, height: 7, "aria-hidden": "true" });
      const gilt = date.getContext("2d");
      [..."18 VI 1815"].forEach((letter, n) => glyph(letter).forEach((row, y) => {
        gilt.fillStyle = y < 3 ? "#fff3bb" : "#ffc65c";
        [...row].forEach((bit, x) => { if (bit === "1") gilt.fillRect(n * 6 + x, y, 1, 1); });
      }));
      const canvas = h("canvas", { width: 1920, height: 104 });
      const languages = [["fr", "Français (1815)"], ["en", "English"]].map(([lang, label]) => {
        const button = h("button", { class: "title-language", type: "button", lang }, label);
        button.addEventListener("click", async () => {
          const deck = window.CracktroDeck.deck();
          const locale = await deck.localization;
          if (locale && locale.language() !== lang) locale.cycle();
          deck.next();
        });
        return button;
      });
      slide.el.append(date, ...languages, h("div", { class: "title-sine", "aria-hidden": "true" }, canvas),
        h("div", { class: "title-copy" },
          h("div", { "data-i18n-layout": "title-copy" },
            h("p", { class: "title-line", "data-i18n": "title.scroller", "data-i18n-box": "scroller" }, LINE))));
      const pen = canvas.getContext("2d");
      const lettering = text => [...text.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[’]/g, "'")].flatMap(letter => {
        const rows = glyph(letter);
        return Array.from({ length: 6 }, (_, c) => rows.map(row => row[c] === "1"));
      });
      let columns = lettering(LINE), span = columns.length * CELL + GAP;
      window.addEventListener("cracktro:language", () => {
        for (const button of languages) button.setAttribute("aria-pressed", String(button.lang === document.documentElement.lang));
        columns = lettering(slide.el.querySelector(".title-line").textContent);
        span = columns.length * CELL + GAP;
      });
      const INK = ["#fff0b8", "#ffd84f", "#ffc02e", "#ff9d2a", "#ff7a2c", "#f9552f", "#e8392f"];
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

      return {
        ...slide,
        tick(t, frame) {
          scroll(frame.values["--seconds"]);
          return slide.tick.call(this, t, frame);
        },
      };
    },
  });
})();
