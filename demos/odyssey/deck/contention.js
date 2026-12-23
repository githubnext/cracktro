window.CracktroDeck.slide({
  id: "contention",
  scope: true,
  experience: { soundtrack: false },
  css: `
    .contention-visual { position: relative; min-height: 0; }
    .contention-description {
      position: absolute;
      top: 0;
      left: 0;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .contention-sweep {
      stroke-dasharray: 1;
      animation: contention-draw .7s ease-out both;
    }
    .contention-dot {
      transform-box: fill-box;
      transform-origin: center;
      animation: contention-land .42s ease-out both;
    }
    .contention-label {
      paint-order: stroke;
      stroke: var(--paper);
      stroke-width: 6px;
      stroke-linejoin: round;
    }
    .ody-show[aria-hidden="true"] :is(.contention-sweep,.contention-dot),
    .cr-still :is(.contention-sweep,.contention-dot),
    html.motion-off :is(.contention-sweep,.contention-dot) { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      :is(.contention-sweep,.contention-dot) { animation: none; }
    }
    @keyframes contention-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes contention-land { from { transform: scale(0); } to { transform: scale(1); } }
  `,
  build({ h, art, text, mono, rect, path, disc, range, see, frame }) {
    const policies = [
      { name: "Odyssey", fidelity: 0.25, drops: 1018, web: 0.54, tone: "teal" },
      { name: "Laissez-faire", fidelity: 0.39, drops: 2249, web: 0.95, tone: "ink" },
      { name: "Blind optimism", fidelity: 0.80, drops: 5320, web: 1.20, tone: "orange" },
    ];
    const count = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const trace = [3, 1, 1, 1, 1, 1, 1, 4, 2].map((minutes, i) =>
      `${i ? `V${i % 2 ? 49 : 19}` : "M562 19"}h${minutes * 49}`).join("");
    const x = fidelity => 91 + fidelity * 745;
    const y = drops => 451 - drops * 306 / 6000;
    const webX = seconds => 948 + seconds * 326;
    const target = webX(0.4);
    const sweep = (d, style) => path(d, `${style} contention-sweep`,
      { pathLength: 1, "data-cr-chart-mark": "" });
    const dot = (cx, cy, r, tone) => disc(cx, cy, r, `${tone} contention-dot`);
    const videoSummary = policies.map(({ name, fidelity, drops }) =>
      `${name}: ${count(drops)} frames dropped at video fidelity ${fidelity.toFixed(2)}.`).join(" ");
    const webSummary = policies.map(({ name, web }) => `${name}: ${web.toFixed(2)} seconds.`).join(" ");

    const setup = "Three apps shared one emulated link. The programmed synthetic input alternated between 120 and 40 kilobytes per second over 15 minutes.";
    const plot = art(`${setup} The policies are system-estimated shares, independent app estimates, and the nominal link rate.`, [
      rect(0, 0, 1440, 66, "mint", 9),
      mono(22, 27, "THREE APPS ON ONE EMULATED LINK"), mono(22, 50, "15-MINUTE SYNTHETIC INPUT TRACE"),
      mono(544, 25, "120", "end"), mono(544, 55, "40", "end"),
      path(trace, "teal-line"), mono(1323, 41, "KB/s"),

      mono(0, 114, "VIDEO FRAMES DROPPED"),
      [0, 2000, 4000, 6000].map(tick => [
        path(`M91 ${y(tick)}H836`, "thin"),
        mono(77, y(tick) + 6, count(tick), "end"),
      ]),
      path("M91 145V451H836", "line"),
      [0, 0.25, 0.50, 0.75, 1].map(tick => [
        path(`M${x(tick)} 451v8`, "line"),
        mono(x(tick), 482, tick.toFixed(2), "middle"),
      ]),
      mono(463, 523, "VIDEO FIDELITY · SCORE SPECIFIC TO VIDEO", "middle"),
      see(1, [
        sweep("M665 211C530 211 338 248 287 375m-6-15 6 15 15-7", "teal-line"),
        text(456, 271, "Less detail,", "teal-text contention-label"),
        text(456, 299, "fewer drops", "teal-text contention-label"),
        policies.map(({ name, fidelity, drops, tone }) => {
          const px = x(fidelity), py = y(drops);
          const label = `${tone === "orange" ? "warm-text" : tone === "teal" ? "teal-text" : ""} contention-label`;
          const anchor = tone === "orange" ? "end" : "start";
          const lx = px + (anchor === "end" ? -18 : 18);
          const ly = tone === "orange" ? py - 10 : py + 4;
          return [
            dot(px, py, tone === "teal" ? 11 : 8, tone),
            text(lx, ly, name, label, anchor),
            mono(lx, ly + 24, `${count(drops)} drops · ${fidelity.toFixed(2)} fidelity`, anchor, label),
          ];
        }),
      ]),

      path("M892 98V523", "thin"),
      see(0, [
        mono(948, 163, "WHO ESTIMATES THE SHARE?"),
        text(948, 219, "Odyssey", "teal-text"), mono(948, 247, "SYSTEM ESTIMATES EACH APP’S SHARE"),
        text(948, 310, "Laissez-faire"), mono(948, 338, "EACH APP ESTIMATES INDEPENDENTLY"),
        text(948, 401, "Blind optimism", "warm-text"), mono(948, 429, "APPS HEAR THE NOMINAL LINK RATE"),
      ], 0),
      see(2, [
        mono(948, 114, "WEB IMAGE FETCH + DISPLAY · SECONDS"),
        mono(target, 150, "0.4 s SOLO TARGET", "middle", "warm-text"),
        sweep(`M${target} 165V185M${target} 215V280M${target} 310V375M${target} 405V444`, "warm-line"),
        policies.map(({ name, web, tone }, i) => {
          const row = 226 + i * 95;
          const end = webX(web);
          return [
            text(948, row - 17, name, `${tone === "teal" ? "teal-text " : ""}contention-label`),
            path(`M948 ${row}H1372`, "thin"),
            sweep(`M948 ${row}H${end}`, tone === "teal" ? "teal-line" : "line"),
            dot(end, row, 6, tone),
            mono(end + 13, row - 8, `${web.toFixed(2)} s`),
          ];
        }),
        mono(948, 478, "ODYSSEY STILL MISSED THE TARGET", "start", "warm-text"),
      ]),
    ], { "data-cr-chart": "contention-tradeoff", "data-ody-summary": `${setup} Video: ${videoSummary}` }, "0 0 1440 540");
    const webStep = range(2, Infinity);
    const visual = h("div", { class: "contention-visual" }, plot,
      h("span", { ...webStep, class: `${webStep.class} contention-description`, role: "img",
        "aria-label": `Web image fetch and display. ${webSummary} Odyssey missed the 0.4-second solo target.` }));
    const slide = frame("The shared link", "06 / Three apps at once", "Odyssey traded video detail for fewer drops",
      "Compare what three policies tell apps about the same shared link, and what each policy gives up.",
      visual, "Noble et al. · Figures 13–14 · Each result is a mean of five trials per policy", 2);
    return {
      ...slide,
      notes: "What: Compare the three policies on the same programmed link trace.\nWhy: Fewer dropped frames came with lower video fidelity; the separate web result still missed its solo goal.\nWhen: Reveal the video tradeoff first, then compare web latency with the 0.4-second target.",
    };
  },
});
