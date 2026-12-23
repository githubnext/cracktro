window.CracktroDeck.slide({
  id: "contention",
  scope: true,
  experience: { soundtrack: false },
  css: `
    svg .contention-bar {
      transform-box: fill-box;
      transform-origin: left center;
      animation: contention-grow .64s cubic-bezier(.22,.7,.25,1) both paused;
    }
    svg .contention-web {
      stroke-dasharray: 1;
      animation: contention-draw .55s ease-out both paused;
    }
    svg .contention-tile { fill: var(--teal); fill-opacity: .64; }
    svg .contention-tile-deep { fill: var(--teal); }
    svg .contention-sd { font-size: 15px; }
    svg .contention-axis { font-size: 16px; }
    svg .contention-estimator { font-size: 22px; }
    .contention-visual { position: relative; min-height: 0; }
    .contention-description {
      position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);
    }
    .ody-show[aria-hidden="true"] :is(.contention-bar,.contention-web),
    .cr-still :is(.contention-bar,.contention-web),
    html.motion-off :is(.contention-bar,.contention-web) { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      svg :is(.contention-bar,.contention-web) { animation: none; }
    }
    @keyframes contention-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes contention-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  `,
  build({ hbib, h, art, text, mono, rect, path, disc, at, see, range, frame }) {
    const policies = [
      { name: "Odyssey", estimate: "OS estimates each app’s share", fidelity: "0.25", drops: 1018, sd: "48.6", web: "0.54", webDetail: "0.47", grid: 3 },
      { name: "Laissez-faire", estimate: "Apps estimate independently", fidelity: "0.39", drops: 2249, sd: "80.2", web: "0.95", webDetail: "0.93", grid: 6 },
      { name: "Blind optimism", estimate: "Apps hear the nominal link rate", fidelity: "0.80", drops: 5320, sd: "23.3", web: "1.20", webDetail: "1.00", grid: 15 },
    ];
    const count = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const trace = [3, 1, 1, 1, 1, 1, 1, 4, 2].map((minutes, i) =>
      `${i ? `V${i % 2 ? 72 : 40}` : "M1050 40"}h${minutes * 21}`).join("");
    const film = (y, cols) => {
      const rows = cols === 15 ? 8 : cols === 6 ? 4 : 3;
      const w = 128 / cols, h = 56 / rows;
      return at(424, y - 41,
        rect(0, 0, 144, 82, "ink", 5),
        rect(8, 13, 128, 56, "mint"),
        Array.from({ length: 10 }, (_, i) => [
          rect(7 + i * 13, 4, 10, 5, "cream", 1),
          rect(7 + i * 13, 73, 10, 5, "cream", 1),
        ]),
        Array.from({ length: rows }, (_, row) => Array.from({ length: cols }, (_, col) => {
          const x = (col + .5) / cols, z = (row + .5) / rows;
          const ridge = Math.min(.09 + 1.21 * Math.abs(x - .32), .38 + .93 * Math.abs(x - .78));
          if (gridSun(x, z)) return rect(8 + col * w, 13 + row * h, w, h, "orange");
          if (z < ridge) return null;
          return rect(8 + col * w, 13 + row * h, w, h,
            z > .87 - .32 * x ? "contention-tile-deep" : "contention-tile");
        })));
    };
    const gridSun = (x, y) => Math.hypot((x - .82) * 1.7, y - .20) < .14;
    const dropStart = 785;
    const dropX = value => dropStart + value * 505 / 6000;
    const webX = value => 545 + value * 610;
    const setup = "Three apps shared one emulated link. The programmed synthetic input alternated between 120 and 40 kilobytes per second over 15 minutes.";
    const video = policies.map(({ name, estimate, fidelity, drops, sd }) =>
      `${name}: ${estimate}. Video fidelity ${fidelity}, ${count(drops)} frames dropped, standard deviation ${sd}.`).join(" ");
    const web = `Web image fetch and display means: ${policies.map(({ name, web, webDetail }) =>
      `${name}: ${web} seconds at web fidelity ${webDetail}`).join("; ")}. Even the fastest missed the 0.4-second solo target.`;
    const plot = art(setup, [
      rect(0, 0, 1440, 91, "mint", 6),
      mono(22, 23, "VIDEO"), mono(22, 51, "WEB"), mono(22, 79, "SPEECH"),
      path("M117 17h106q40 0 59 20l8 8h74M117 45h247M117 73h106q40 0 59-20l8-8", "pipe-wall", { "stroke-width": 9 }),
      path("M117 17h106q40 0 59 20l8 8h74M117 45h247M117 73h106q40 0 59-20l8-8", "pipe-bore", { "stroke-width": 3 }),
      path("M337 24V38M337 52V66", "warm-line"),
      text(390, 52, "One emulated link", "label"),
      mono(825, 23, "15-MINUTE SYNTHETIC INPUT TRACE"),
      mono(1034, 46, "120", "end"), mono(1034, 78, "40", "end"),
      path(trace, "teal-line"), mono(1380, 59, "KB/s"),

      mono(20, 118, "POLICY / WHO ESTIMATES?"),
      mono(424, 118, "VIDEO FIDELITY"),
      mono(424, 141, "DETAIL ILLUSTRATED", "start", "contention-axis"),
      mono(dropStart, 118, "VIDEO FRAMES DROPPED"),
      mono(1420, 118, "MEAN (SD)", "end", "contention-axis"),
      [0, 2000, 4000, 6000].map(value => [
        path(`M${dropX(value)} 151V425`, "thin"),
        mono(dropX(value), 143, count(value), "middle", "contention-axis"),
      ]),
      policies.map(({ name, estimate, fidelity, drops, sd, grid }, i) => {
        const y = 198 + i * 96;
        const odyssey = i === 0;
        return [
          path(`M20 ${y + 48}H1420`, "thin"),
          text(20, y - 5, name, odyssey ? "label teal-text" : ""),
          text(20, y + 25, estimate, "contention-estimator"),
          see(1, [
            film(y, grid),
            text(588, y + 12, fidelity, "number"),
            rect(dropStart, y - 11, dropX(drops) - dropStart, 22,
              `${odyssey ? "teal" : "ink"} contention-bar`, 3, { "data-cr-chart-mark": "" }),
            mono(1420, y - 2, count(drops), "end", odyssey ? "teal-text" : ""),
            mono(1420, y + 19, `(${sd})`, "end", "contention-sd"),
          ]),
        ];
      }),
      see(2, [
        mono(20, 467, "WEB IMAGE FETCH + DISPLAY"),
        text(20, 502, "Faster, with less detail", "label"),
        mono(20, 528, "WEB FIDELITY HAS ITS OWN SCALE", "start", "contention-axis"),
        path(`M${webX(0)} 490H${webX(1.35)}`, "thin"),
        path(`M${webX(.4)} 490H${webX(.54)}`, "warm-line contention-web",
          { pathLength: 1, "data-cr-chart-mark": "" }),
        path(`M${webX(.4)} 467V507`, "warm-line"),
        mono(webX(.4) - 12, 469, "0.40 s SOLO TARGET", "end", "warm-text"),
        policies.map(({ name, web, webDetail }, i) => [
          disc(webX(web), 490, i ? 5 : 8, i ? "ink" : "teal"),
          mono(i === 2 ? 1420 : webX(web), i === 1 ? 473 : 518, `${name} ${web} s`, i === 2 ? "end" : "middle",
            `contention-axis${i ? "" : " teal-text"}`),
          mono(i === 2 ? 1420 : webX(web), i === 1 ? 451 : 541, `fidelity ${webDetail}`, i === 2 ? "end" : "middle", "contention-axis"),
        ]),
      ]),
    ], { "data-cr-chart": "contention-tradeoff", "data-ody-summary": `${setup} ${video}` }, "0 0 1440 550");
    const webStep = range(2, Infinity);
    const visual = h("div", { class: "contention-visual" }, plot,
      h("span", { ...webStep, class: `${webStep.class} contention-description`, role: "img", "aria-label": web }));
    const slide = frame("06 / Three apps at once", "Odyssey cut detail and dropped fewer frames",
      "The same test link, three ways to estimate what each app can use.",
      visual, [hbib("odyssey", "Noble et al."), " · Figures 13–14 · Five trials per policy · 1997 NetBSD prototype"], 2);
    return {
      group: "The shared link", ...slide,
      notes: "What: Compare each policy’s video fidelity and dropped frames on the same programmed link trace.\nWhy: The policy that estimated each app’s share had the lowest video fidelity and fewest drops; the Web still missed its solo target.\nWhen: Name the estimators, reveal the video comparison, then follow the Web’s remaining gap.",
    };
  },
});
