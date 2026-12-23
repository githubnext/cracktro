window.CracktroDeck.slide({
  id: "year-without-summer",
  scope: true,
  css: `
    .wl-year-without-summer .wl-head { max-width: 1300px; }
    .wl-year-without-summer .wl-head h2 { font-size: 52px; }
    .wl-year-without-summer:has(.summer:not([hidden])) .wl-view { opacity: 0; }
    .wl-year-without-summer:has(.summer:not([hidden])) :is(.wl-head,.wl-say) { background: transparent; padding: 0; }
    .wl-year-without-summer:has(.summer:not([hidden])) .wl-head h2 { font-size: 50px; }
    .wl-year-without-summer .wl-right { top: 156px; }
    .wl-year-without-summer .wl-note { background: var(--plate); color: var(--soft); }
    .wl-year-without-summer .wl-note i { border-color: var(--soft); }
    .wl-year-without-summer .wl-note button:focus-visible { outline-color: var(--gold); }
    .wl-year-without-summer .summer { position: absolute; left: 64px; top: 156px; width: 1300px; padding: 18px 30px 16px; }
    .wl-year-without-summer .summer h3 { font-size: 30px; line-height: 1.2; font-weight: 800; }
    .wl-year-without-summer .summer > p { font-size: 24px; line-height: 1.3; color: var(--soft); }
    .wl-year-without-summer .summer .cr-evb { position: absolute; top: 8px; right: 30px; display: flex; gap: 8px; width: auto; height: 44px;
      padding: 0 14px; opacity: 1; color: var(--gold); border: 2px solid currentColor; font: 700 24px/1 var(--sans); }
    .wl-year-without-summer .summer > svg { display: block; width: 1240px; height: 392px; margin-top: 4px; overflow: visible; }
    .wl-year-without-summer .summer text { font: 600 24px/1 var(--sans); fill: var(--soft); font-variant-numeric: tabular-nums; }
    .wl-year-without-summer .summer .strong { font-weight: 800; font-size: 26px; }
    .wl-year-without-summer .summer .reading { font-weight: 800; font-size: 46px; }
    .wl-year-without-summer .summer .war { fill: #f2c230; } .wl-year-without-summer .summer .cold { fill: #8fd6ff; } .wl-year-without-summer .summer .ash { fill: #ffab7a; }
    .wl-year-without-summer .dot {
      --drop: calc(var(--reveal-3, 0) * var(--beat-seconds) - var(--wait));
      opacity: calc(var(--drop) / .1);
      transform: translateY(calc(-46px * (1 - round(down, clamp(0, var(--drop) / .5, 1) * 6, 1) / 6)));
    }
    .wl-year-without-summer .late { opacity: calc((var(--reveal-4, 0) * var(--beat-seconds) - .5) / .3); }
    .wl-year-without-summer .summer ol { list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
    .wl-year-without-summer .summer li { padding-top: 8px; border-top: 3px solid var(--line); font-size: 24px; line-height: 1.2; font-weight: 700; }
    .wl-year-without-summer .summer li:nth-child(1) { border-color: #ffab7a; } .wl-year-without-summer .summer li:nth-child(2) { border-color: #f2c230; }
    .wl-year-without-summer .summer li:nth-child(3) { border-color: #8fd6ff; }
  `,
  build({ h, hbib, s, C, diorama, terrain, rain, smooth, mix, hash, shade, lights }) {
    // Met Office HadCET, June to August means in °C. See refresh/hadcet-summer.md before changing a value.
    const SUMMERS = { 1805: 15.23, 1806: 15.52, 1807: 16.09, 1808: 16.66, 1809: 14.55, 1810: 14.81, 1811: 14.88, 1812: 13.86, 1813: 14.38,
      1814: 14.33, 1815: 14.84, 1816: 13.38, 1817: 14.27, 1818: 16.64, 1819: 15.76, 1820: 14.68, 1821: 14.53, 1822: 15.96 };
    const rows = Object.entries(SUMMERS).map(([year, value]) => [+year, value]);
    const mean = rows.reduce((sum, [, value]) => sum + value, 0) / rows.length;
    const decimal = value => value.toFixed(2).replace(".", document.documentElement.lang === "fr" ? "," : ".");
    const signed = value => `${value < 0 ? "\u2212" : "+"}${decimal(Math.abs(value))} °C`;
    const X = year => 84 + (year - 1805) * 41, Y = value => 192 - value * 92;
    const mark = (year, value, size, fill) => s("rect", { x: X(year) - size / 2, y: Y(value) - size / 2, width: size, height: size, fill, "shape-rendering": "crispEdges" });
    const marks = rows.map(([year, value], i) => {
      const off = value - mean, star = { 1815: "#f2c230", 1816: "#8fd6ff" }[year];
      return s("g", { class: "dot", "data-cr-chart-mark": "", style: { "--wait": String(.5 + i * .06) } }, mark(year, off, 16, "#9d9bb4"),
        star ? s("g", { class: year === 1816 ? "late" : "" }, s("rect", { x: X(year) - 2, y: Math.min(Y(0), Y(off)), width: 4, height: Math.abs(Y(off) - Y(0)), fill: star }), mark(year, off, 26, star)) : null);
    });
    const blast = X(1815) - 18;
    const description = () => `Dot plot of 18 summers, 1805 to 1822, against their mean of ${decimal(mean)} °C. ${rows.map(([year, value]) => `${year}: ${signed(value - mean)}`).join(", ")}.`;
    const legend = () => `Each square is one summer, in °C above or below the 1805 to 1822 average of ${decimal(mean)} °C.`;
    const reading = year => `${year}: ${signed(SUMMERS[year] - mean)}`;
    const war = s("text", { x: 824, y: 106, class: "reading war" }, reading(1815));
    const cold = s("text", { x: 824, y: 292, class: "reading cold" }, reading(1816));
    const graph = s("svg", { viewBox: "0 0 1240 392", role: "img", "aria-label": description() },
      [1, -1].map(v => [s("line", { x1: 62, x2: 800, y1: Y(v), y2: Y(v), stroke: "#4b4c66", "stroke-width": 2 }), s("text", { x: 48, y: Y(v) + 8, "text-anchor": "end" }, v > 0 ? "+1" : "\u22121")]),
      s("line", { x1: 62, x2: 800, y1: Y(0), y2: Y(0), stroke: "#f6f1e4", "stroke-width": 3 }),
      s("text", { x: 48, y: Y(0) + 8, "text-anchor": "end", class: "strong" }, "0"), s("text", { x: 318, y: Y(0) - 12, "text-anchor": "middle" }, "average"),
      s("line", { x1: blast, x2: blast, y1: 4, y2: 362, stroke: "#ffab7a", "stroke-width": 4, "stroke-dasharray": "10 8" }),
      s("text", { x: blast - 14, y: 24, "text-anchor": "end", class: "strong ash" }, "Main blast"), s("text", { x: blast - 14, y: 54, "text-anchor": "end", class: "ash" }, "10 April 1815"),
      marks,
      war, s("text", { x: 824, y: 146, class: "war" }, "near average"),
      s("g", { class: "late" }, cold, s("text", { x: 824, y: 332, class: "cold" }, "the coldest of these 18 summers")),
      [1805, 1810, 1815, 1820].map(year => s("text", { x: X(year), y: 388, "text-anchor": "middle", class: year === 1815 ? "strong war" : "" }, String(year))));
    const evidence = window.CracktroDeck.evidence({
      kind: "markdown", title: "Central England summers: average temperature and difference from average (°C)",
      file: "demos/waterloo/refresh/hadcet-summer.md", first: 55,
      lines: [
        "| 1814 | 14.33 | −0.69 |",
        "| 1815 | 14.84 | −0.18 |",
        "| 1816 | 13.38 | −1.64 |",
        "| 1817 | 14.27 | −0.75 |",
      ],
      mark: [56, 57],
      note: "We transcribed the summer temperatures from search excerpts of the Met Office’s Central England Temperature (HadCET) series, not from the complete file.",
      href: "https://github.com/githubnext/cracktro/blob/ffc3e9d6998782d49cfa9f8f674e2642f9ea037a/demos/waterloo/refresh/hadcet-summer.md?plain=1#L55-L58",
    });
    evidence.append("Show evidence");
    const key = h("p", {}, legend());
    const chart = h("figure", { class: "wl-panel summer", "data-cr-chart": "", hidden: true, style: { margin: "0" } }, h("h3", {}, "Central England, June to August mean"), evidence,
      key, graph,
      h("ol", { "aria-label": "Order of events" }, h("li", {}, "1. 10 April 1815: main blast"), h("li", {}, "2. 18 June 1815: Waterloo"), h("li", { class: "late" }, "3. 1816: coldest of the 18")));
    window.addEventListener("cracktro:language", () => {
      key.textContent = legend();
      graph.setAttribute("aria-label", description());
      war.textContent = reading(1815);
      cold.textContent = reading(1816);
    });

    // Two islands of ground in one dark sea: your muddy field in the west, the volcano in the east.
    const FIELD = -31, OVERCAST = { ...lights.rain, sun: [.4, .42, .5], amb: [.62, .64, .76], top: [.1, .14, .26], low: [.26, .32, .46], fog: [70, 190] };
    const cone = (x, z) => {
      const r = Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 5) * .5;
      return r > 12 ? -2 : Math.round((r < 1.5 ? 8.6 : 15.5 * Math.exp(-r / 4.1) - .8) * 2) / 2;
    };
    const slope = (x, z) => {
      const y = cone(x, z);
      return shade(y < .3 ? C.cream : y < 2.5 ? C.leaf : y < 4 ? C.leafDark : C.stoneDark, .86 + hash(x, z) * .24);
    };
    const plume = Array.from({ length: 300 }, (_, i) => {
      const u = i / 300, a = i * 2.4, column = u < .42;
      const rise = column ? u / .42 : 1, reach = column ? .5 + rise * 1.5 : 2 + Math.sqrt((u - .42) / .58) * 7.4;
      return { u, x: Math.cos(a) * reach, y: 8.8 + rise * 6.8 + (column ? 0 : hash(i, 2) * 2.4), z: Math.sin(a) * reach * .8, size: 1.1 + rise * .9 + hash(i) * .8, tone: .46 + hash(i, 5) * .34, a };
    });
    const link = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [mix(-10.4, FIELD + 6, t), 15.6 + Math.sin(t * Math.PI) * 1.2 - t * 2.6, 0]; });
    const slide = diorama({
      id: "year-without-summer", group: "road", kicker: "Tambora, 1815", title: "Tambora erupted before Waterloo",
      alt: "A tall volcano on a green island in a dark sea", live: true, first: 1200, ms: 3000,
      foot: [hbib("hadcet-seasonal", "Met Office, Central England temperature series"),
        ". One region, not the world."],
      notes: [
        { at: 3, title: "An earlier volcano", text: "An unidentified eruption, dated to 1808 or 1809, helped make the 1810s exceptionally cold." },
        { at: 4, title: "How much colder?", text: "Reconstructions suggest a yearly average about 0.4 to 0.8 °C lower across the tropics and the Northern Hemisphere." },
        { at: 4, title: "Frankenstein", text: "In the summer of 1816, near Lake Geneva, a ghost-story contest led Mary Shelley to imagine Frankenstein." },
      ],
      beats: [
        { when: "5 April 1815", light: "dawn", cam: { p: [-10, 13, 38], t: [-10, 7.4, 0], f: 34 }, say: "Mount Tambora begins to erupt in what is now Indonesia." },
        { when: "10 April 1815", light: "dusk", cam: { p: [-12.8, 12, 46], t: [-12.8, 9.2, 0], f: 34 }, say: "The main blast comes that evening, 69 days before you fight at Waterloo on 18 June.",
          alt: "The volcano erupts. A column of ash climbs and spreads into a wide dark cloud" },
        { when: "The claim", light: OVERCAST, cam: { p: [-18, 13, 58], t: [-18, 6.8, 0], f: 38 }, say: "Did electrically charged ash help bring the rain before Waterloo? Nobody has proved it.",
          alt: "On the right the volcano under its ash cloud. On the left rain falls on a small muddy field where a gold-edged tricolour marks the French command position. A broken line, marked as not proven, joins the two" },
        { when: "1815", light: "night", cam: { p: [-18, 74, 14], t: [-18, 0, 4], f: 40 }, say: "Central England had a near-average summer. That tells us little about one storm in Belgium.",
          alt: "A dot plot of summer temperatures in central England, 1805 to 1822. The summer of 1815 lies just below the average line" },
        { when: "1816", say: "Tambora cooled the world in 1815 and 1816. We call 1816 the Year Without a Summer.",
          alt: "The same dot plot. The summer of 1816 is the coldest of the eighteen, 1.64 degrees below average, one year after the battle" },
      ],
      labels: [
        { at: [0, 2], text: "Tambora", cls: "plain", pos: [0, -2.6, 13] },
        { at: [2, 2], text: "Rain on your battlefield", cls: "fr", pos: [FIELD, 14, 0] },
        { at: [2, 2], text: "Charged ash", cls: "plain", pos: [6.4, 11.2, 8] },
        { at: [2, 2], text: "Link not proven", cls: "pr", pos: [-17.6, 11.6, 0] },
      ],
      onBeat(n) {
        chart.hidden = n < 3;
        return "";
      },
      layers: ["ground", "field", "ash", "rain", "glow"], capacity: { ground: 3600, field: 500, ash: 900, rain: 420, glow: 700 },
      statics({ ground, field }) {
        ground.at(0, 0, 0);
        for (let x = -70; x < 100; x += 5) for (let z = -60; z < 40; z += 5) ground.box(x, -1.2, z, 5, .4, 5, hash(x, z) < .5 ? C.sea : C.seaDark);
        terrain(ground, { x0: -13, x1: 13, z0: -13, z1: 13, base: -2.4, heightAt: cone, colorAt: slope, soil: [C.stoneDark, C.stone] });
        for (let i = 0; i < 46; i++) {
          const a = i * 2.4, r = 5.6 + hash(i, 4) * 3.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
          ground.tree(x, cone(Math.floor(x) + .5, Math.floor(z) + .5), z, .7 + hash(i) * .4, i);
        }
        terrain(field, { x0: FIELD - 6, x1: FIELD + 6, z0: -5, z1: 6, base: -2.4, heightAt: () => 1, colorAt: (x, z) => shade(hash(x, z) < .4 ? C.mudWet : hash(z, x) < .5 ? C.mud : C.grass, .9 + hash(x * 3, z) * .2) });
        field.cannon(FIELD - 2.8, 1, 1.4, Math.PI * .8, { scale: 1.8, sink: .4 });
        field.emperor(FIELD + 1.6, 1, 2.4, -.3, 3.2);
      },
      paint({ ash, rain: drops, glow }, k, view) {
        view.nodes.get("field").visible = k.raw[2] > 0;
        const out = k.raw[1] > 0 ? Math.max(.02, k(1)) : 0, claim = k(2), gone = k.raw[3] >= 1;
        ash.begin(); glow.begin(); drops.begin();
        if (!gone) {
          for (const p of plume) {
            const grow = smooth((out * 1.15 - p.u) / .12);
            if (grow <= 0) continue;
            const sway = Math.sin(k.t * .5 + p.a) * .16, size = p.size * grow, hot = p.y < 10.4;
            (hot ? glow : ash).at(p.x + sway, p.y, p.z).box(0, 0, 0, size, size, size, hot ? (p.a % 1 < .5 ? C.ember : C.red) : shade(C.smokeDark, p.tone));
          }
          if (out > 0) for (let i = 0; i < 54; i++) {
            const lane = i % 6, a = lane * 1.05 + .5, r = 1.6 + Math.floor(i / 6) * .62;
            if (r - 1.6 > out * 5.6) continue;
            const x = Math.cos(a) * r, z = Math.sin(a) * r;
            glow.at(x, cone(Math.floor(x) + .5, Math.floor(z) + .5) + .1, z).box(0, 0, 0, .8, .4, .8, i % 4 ? C.ember : C.flash);
          }
          if (claim > 0) {
            for (let i = 0; i < 16; i++) if (i / 16 < claim * 3) {
              const x = -7 + (i % 8) * 2, y = 14 + hash(i, 7) * 2.6;
              glow.at(x, y, 6.6 + hash(i) * 1.2).box(0, 0, 0, .3, .9, .3, C.flash).box(.3, -.7, 0, .3, .9, .3, C.flash);
            }
            link.forEach(([x, y, z], i) => { if (i % 2 === 0 && i / 15 < claim * 1.8) glow.at(x, y, z).box(0, 0, 0, 1.1, .34, .34, C.yellow); });
            const wet = smooth(claim * 2);
            for (let i = 0; i < 34; i++) {
              const size = (1.5 + hash(i, 3) * 1.3) * wet;
              ash.at(FIELD + (hash(i, 1) - .5) * 11, 11.2 + hash(i, 2) * 1.8, (hash(i, 4) - .5) * 7).box(0, 0, 0, size, size * .8, size, shade(C.smokeDark, .5 + hash(i, 6) * .3));
            }
            rain(drops, k.ambientTime, { cx: FIELD - .5, cz: 0, y: 1, amount: wet, count: 260, size: 11, top: 10, color: C.steel });
          }
        }
        ash.end(); glow.end(); drops.end();
      },
    });
    slide.el.querySelector(".wl-head").after(chart);
    return slide;
  },
});
