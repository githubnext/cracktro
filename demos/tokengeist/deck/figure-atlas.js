(() => {
  const css = `
    .atlas-layout { display:grid; grid-template-columns: 780px 1fr; gap: 44px; align-items:center;
      margin: 20px 0 12px; min-height: 565px; }
    .atlas-copy { display:grid; gap:12px; align-content:center; font-size:29px; }
    .atlas-copy .atlas-number { font:750 22px/1.2 system-ui,sans-serif; text-transform:uppercase;
      letter-spacing:.13em; color:#9d4418; }
    .atlas-copy h3 { margin:0; color:#102d48; font:700 45px/1.05 Georgia,serif; }
    .atlas-copy .atlas-limit { font-size:22px; color:#435b70; }
    .atlas-copy a,.atlas-credit a { color:#155276; text-underline-offset:.18em; }
    .atlas-copy a { font-size:24px; }
    .atlas-paper { display:flex; align-items:center; justify-content:center; min-width:0; width:100%; height:545px; margin:0; }
    .atlas-layout.atlas-zoomed { grid-template-columns:420px 1fr; }
    .atlas-layout.atlas-native:not(.atlas-zoomed) { grid-template-columns:minmax(0, 1fr); }
    .atlas-native:not(.atlas-zoomed) .atlas-paper { display:none; }
    .atlas-native .atlas-copy { max-width:1420px; width:100%; margin-inline:auto; }
    .atlas-native:not(.atlas-zoomed) .atlas-graphic { max-height:300px; }
    .atlas-zoomed .atlas-hero { display:none; }
    .atlas-print { flex:none; position:relative; line-height:0; border:1px solid #9db0bf; background:#fff; }
    .atlas-print img { width:100%; height:100%; display:block; object-fit:contain; }
    .atlas-focus { position:absolute; box-sizing:border-box; pointer-events:none;
      animation: atlas-focus-in 420ms ease-out both paused; }
    .atlas-focus i { position:absolute; width:15px; height:15px; border:0 solid #983c13; }
    .atlas-focus i:nth-child(1) { top:0; left:0; border-top-width:4px; border-left-width:4px; }
    .atlas-focus i:nth-child(2) { top:0; right:0; border-top-width:4px; border-right-width:4px; }
    .atlas-focus i:nth-child(3) { bottom:0; left:0; border-bottom-width:4px; border-left-width:4px; }
    .atlas-focus i:nth-child(4) { bottom:0; right:0; border-bottom-width:4px; border-right-width:4px; }
    .atlas-paper { position:relative; }
    .atlas-detail { position:relative; overflow:hidden; background:#fff; border:1px solid #9db0bf; }
    .atlas-detail img { position:absolute; max-width:none; }
    .atlas-actions { display:flex; flex-wrap:wrap; align-items:center; gap:15px; }
    .atlas-actions button { padding:5px 12px; font-size:22px; }
    .atlas-prefix { display:grid; gap:8px; color:#155276; font:700 22px/1.2 system-ui,sans-serif; }
    .atlas-prefix p { display:grid; grid-template-columns:135px repeat(4, 1fr) 120px; align-items:center; gap:6px; }
    .atlas-prefix span { padding:12px 0; text-align:center; background:#155276; color:#fff; }
    .atlas-prefix .atlas-empty { min-height:26px; background:#edf2f7; border:1px dashed #8297a9; grid-column:span var(--missing); }
    .atlas-prefix b { color:#9d4418; text-align:center; }
    .atlas-prefix small { font-size:20px; color:#435b70; }
    .atlas-prefix .atlas-window-active span { background:#983c13; }
    .atlas-prefix .atlas-window-active b { color:#983c13; }
    .atlas-pin { position:absolute; color:#102d48; background:white; outline:2px solid currentColor;
      border-radius:50%; width:25px; height:25px; font:700 17px/25px system-ui,sans-serif;
      text-align:center; transform:translate(-50%, -125%); pointer-events:none; }
    .atlas-gain { display:grid; gap:6px; color:#102d48; font:700 21px/1.2 system-ui,sans-serif; }
    .atlas-gain p { display:grid; grid-template-columns:185px 1fr 100px; gap:12px; align-items:center; }
    .atlas-gain p > b { text-align:right; }
    .atlas-gain i { display:block; background:#edf2f7; }
    .atlas-gain span { display:block; height:18px; background:#155276;
      animation: atlas-bar-in 480ms ease-out both paused; transform-origin:left; }
    .atlas-gain p:last-of-type span { background:#9d4418; }
    .atlas-gain small { font-size:20px; color:#435b70; }
    @keyframes atlas-bar-in { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .atlas-graphic { width:100%; max-height:218px; display:block; }
    .atlas-graphic text { fill:#102d48; font:700 21px system-ui,sans-serif; }
    .atlas-graphic .atlas-path { fill:none; stroke:#155276; stroke-width:5; stroke-linecap:round;
      stroke-dasharray:1; animation: atlas-path-in 500ms ease-out both paused; }
    .atlas-graphic .atlas-path-muted { fill:none; stroke:#849aab; stroke-width:4; stroke-dasharray:8 8; }
    .atlas-graphic .atlas-counter { stroke:#9d4418; }
    .atlas-graphic .atlas-counter-text { fill:#9d4418; }
    .atlas-graphic .atlas-axis { fill:none; stroke:#8297a9; stroke-width:2; }
    .atlas-bar-mark { transform-box:fill-box; transform-origin:bottom; animation: atlas-bar-up 480ms ease-out both paused; }
    .atlas-graphic.atlas-panel { max-height:310px; }
    .atlas-panel .atlas-panel-label { font-size:22px; }
    .atlas-panel .atlas-panel-scale { font-size:17px; }
    .atlas-panel .atlas-plateau-label { font-size:16px; }
    .atlas-graphic .atlas-receipt { fill:#edf6fb; stroke:#155276; stroke-width:3; }
    .atlas-graphic .atlas-instruction { fill:#fff0dc; stroke:#9d4418; stroke-width:3; }
    .atlas-graphic .atlas-dot { fill:#edf6fb; stroke:#155276; stroke-width:4; }
    .atlas-graphic .atlas-hot { fill:#fff0dc; stroke:#9d4418; stroke-width:4; }
    @keyframes atlas-path-in { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes atlas-bar-up { from { transform:scaleY(0); } to { transform:scaleY(1); } }
    @keyframes atlas-focus-in { from { opacity:.15; transform:scale(.92); } to { opacity:1; transform:scale(1); } }
    .atlas-credit { font-size:20px; color:#435b70; }
    .motion-off .atlas-focus,.motion-off .atlas-gain span,.motion-off .atlas-path,.motion-off .atlas-bar-mark { animation:none; }
    @media (prefers-reduced-motion:reduce) { .atlas-focus,.atlas-gain span,.atlas-path,.atlas-bar-mark { animation:none; } }
  `;
  const previews = new Map();
  function getImage(h, card) {
    if (!previews.has(card.n)) {
      previews.set(card.n, h("img", { src: `./figures/figure-${card.n}.png`, alt: card.alt, decoding: "async" }));
    }
    return previews.get(card.n);
  }
  function graphic(name) {
    const svg = (tag, attrs, text) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      if (text) el.textContent = text;
      return el;
    };
    const text = (x, y, label) => svg("text", { x, y, "text-anchor": "middle" }, label);
    const path = (d, muted = false, secondary = false) => svg("path", {
      d, class: muted ? "atlas-path-muted" : `atlas-path${secondary ? " atlas-counter" : ""}`,
      ...(muted ? {} : { pathLength: 1, "data-cr-chart-mark": "" }),
    });
    const dot = (cx, cy, hot = false) => svg("circle", { cx, cy, r: 12, class: hot ? "atlas-hot" : "atlas-dot" });
    const diagram = (name, ...elements) => {
      const el = svg("svg", { class: "atlas-graphic", viewBox: "0 0 760 200",
        role: "img", "aria-label": name, "data-cr-chart": "" });
      el.append(...elements);
      return el;
    };
    const tuningPanel = active => {
      const panels = [
        { label: "Depth · Fig. 5", mark: "8 hops",
          xs: [1, 2, 4, 8, 12], rows: [[.44, .63, .74, .74, .74], [.23, .38, .51, .55, .55]],
          chosen: 8, series: ["ConFETTI", "TauBench"] },
        { label: "Cutoff · Fig. 6", mark: "0.85",
          xs: [.05, .2, .4, .6, .7, .85, 1], rows: [[.50, .57, .67, .71, .73, .74, .73], [.41, .40, .43, .47, .48, .44, .37]],
          chosen: .85, series: ["Avg. attention", "AttnTrace"] },
        { label: "Branches · Fig. 7", mark: "3 branches",
          xs: [1, 2, 3], rows: [[.73, .74, .74], [.37, .42, .44]],
          chosen: 3, series: ["Avg. attention", "AttnTrace"] },
        { label: "Units · Fig. 9",
          xs: [0, 1], rows: [[.90, .89], [.56, .83]], series: ["Avg. attention", "AttnTrace"] },
      ];
      const { label, mark, xs, rows, chosen, series } = panels[active];
      const recall = active === 3;
      const decisions = [
        ["8 hops", "Later shelf"],
        ["0.85 cutoff", "Check both curves"],
        ["3 branches", "Last tested point"],
        ["Sentence units", "Retest a change"],
      ];
      const [setting, decision] = decisions[active];
      const el = svg("svg", { class: "atlas-graphic atlas-panel", viewBox: "0 0 960 228", role: "img", "data-cr-chart": "",
        "aria-label": `Approximate values from ${label}: ${series.join(" and ")}. ${setting}: ${decision}.` });
      const x = value => 62 + 495 * (value - xs[0]) / (xs.at(-1) - xs[0]);
      const y = value => 172 - 137 * (recall ? value : (value - .2) / .6);
      const labelAt = (x, y, label, secondary = false, anchor = "start") => svg("text", {
        x, y, "text-anchor": anchor, class: `atlas-panel-scale${secondary ? " atlas-counter-text" : ""}`,
      }, label);
      const ticks = recall ? [0, .25, .5, .75, 1] : [.2, .4, .6, .8];
      el.append(labelAt(recall ? 574 : 62, 21, recall ? "Source recall" : "Edge F1"),
        svg("path", { d: "M752 57H917L945 114 917 171H752Z", class: "atlas-instruction" }),
        labelAt(767, 87, "PAPER DEFAULT", true),
        labelAt(767, 121, setting, true),
        labelAt(767, 147, decision),
        ...ticks.flatMap(v => [svg("path", { d: `M62 ${y(v)}H557`, class: "atlas-axis", opacity: ".38" }),
          labelAt(48, y(v) + 6, String(v), false, "end")]),
        svg("path", { d: "M62 35V172H557", class: "atlas-axis" }));
      if (chosen !== undefined) {
        const tail = x([8, .7, 2][active]);
        el.append(svg("rect", { x: tail, y: 35, width: 557 - tail, height: 137, fill: "#e5bd87", opacity: ".45" }),
          path(`M${x(chosen)} 34V172`, true), labelAt(x(chosen), 21, `Chosen: ${mark}`, true, "middle"));
        xs.forEach((v, i) => {
          if (active !== 1 || i % 2 === 0 || v === chosen) el.append(labelAt(x(v), 198, String(v), false, "middle"));
        });
        el.append(labelAt(310, 222, ["Maximum hops", "Relative cutoff", "Maximum branches"][active], false, "middle"));
        rows.forEach((row, i) => {
          el.append(path(row.map((v, j) => `${j ? "L" : "M"}${x(xs[j])} ${y(v)}`).join(" "), false, i === 1),
            ...row.map((v, j) => svg("circle", { cx: x(xs[j]), cy: y(v), r: 4, fill: i ? "#9d4418" : "#155276" })),
            labelAt(569, y(row.at(-1)) + 6, series[i], i === 1));
        });
        if (active === 0) {
          el.append(svg("path", { d: `M${x(4)} 58H556`, stroke: "#155276", "stroke-width": 12, opacity: ".2" }),
            labelAt(x(4) + 12, 86, "ConFETTI shelf starts near 4"));
        } else if (active === 1) {
          el.append(labelAt(225, 165, "AttnTrace falls above 0.7", true));
        } else {
          el.append(labelAt(296, 101, "Flat for average attention"), labelAt(296, 152, "AttnTrace still rising", true));
        }
      } else {
        el.append(svg("rect", { x: 112, y: 34, width: 150, height: 138, fill: "#e5bd87", opacity: ".45" }));
        [0, 1].forEach(k => {
          const center = 184 + 238 * k;
          rows.forEach((row, i) => {
            const v = row[k], bx = center - 60 + 66 * i;
            el.append(svg("rect", { x: bx, y: y(v), width: 39, height: 172 - y(v),
              fill: i ? "#9d4418" : "#155276", class: "atlas-bar-mark", "data-cr-chart-mark": "" }),
              labelAt(bx + 19, y(v) - 9 - (i ? 0 : 7), `~${Math.round(100 * v)}%`, i === 1, "middle"));
          });
          el.append(labelAt(center, 199, k ? "Words" : "Sentences (default)", false, "middle"));
        });
        el.append(svg("rect", { x: 574, y: 58, width: 18, height: 13, fill: "#155276" }),
          svg("rect", { x: 574, y: 93, width: 18, height: 13, fill: "#9d4418" }),
          labelAt(602, 70, series[0]), labelAt(602, 106, series[1], true));
      }
      return el;
    };
    if (typeof name === "number") return tuningPanel(name);
    switch (name) {
      case "patterns": return diagram("Direct path, chain through an intermediate, two sources and missing source",
        path("M35 104H142 M221 104H328 M420 82L534 104L420 126"), path("M613 104H720", true),
        ...[35, 142, 221, 274, 328, 420, 534, 613].map(x => dot(x, x === 420 ? 82 : 104)), dot(420, 126), dot(720, 104, true),
        text(89, 169, "Direct"), text(274, 169, "Chain"), text(475, 169, "Multi-source"), text(666, 169, "Missing source"));
      case "mix": return diagram("The minimum overlap of chained and multi-source TauBench tags is about 65 percentage points, derived from Figure 12 shares.",
        text(380, 23, "Even at opposite ends, the tags overlap"),
        svg("rect", { x: 254, y: 58, width: 364, height: 85, fill: "#f8dfbe" }),
        path("M103 71H618"), path("M254 111H663", false, true),
        text(139, 55, "~92% chained"), text(604, 97, "~73% multi-source"),
        text(436, 165, "At least ~65% have both tags"), text(103, 140, "0%"),
        text(675, 140, "100%"), text(380, 195, "Illustrated lower bound · 3,287 TauBench targets"));
      case "peaks": {
        const x = n => 75 + n * 39;
        const bars = [[1, 14, 4, 46, 8, 14, 6, 4, 2, 0, .5],
          [3, 5, 0, 10, 2, 22, 3, 30, 3, 15, 3, 2, .5]];
        return diagram("Approximate share of targets by longest path, from Figure 13. ConFETTI peaks at three hops and TauBench at seven.",
          text(487, 18, "Share of targets by longest path (hops)"),
          svg("path", { d: "M60 26V154H714", class: "atlas-axis" }),
          ...[0, 20, 40].map(n => text(34, 160 - n * 2.45, `${n}%`)),
          ...bars.flatMap((rows, j) => rows.flatMap((value, i) => value ? [svg("rect", {
            x: x(i) + (j ? 1 : -14), y: 154 - value * 2.45, width: 13, height: value * 2.45,
            fill: j ? "#9d4418" : "#155276", opacity: j && (i <= 1 || i === 7) ? 1 : .42,
            class: "atlas-bar-mark", "data-cr-chart-mark": "",
          })] : [])),
          ...[0, 1, 3, 5, 7, 9, 12, 16].map(n => text(x(n), 181, String(n))),
          text(363, 68, "7-hop mode"),
          svg("path", { d: "M75 132V125H116V132", class: "atlas-axis" }),
          text(133, 109, "0–1 hops"),
          svg("rect", { x: 460, y: 33, width: 15, height: 15, fill: "#155276" }),
          svg("rect", { x: 448, y: 61, width: 15, height: 15, fill: "#9d4418" }),
          text(575, 49, "ConFETTI · n=683"), text(575, 76, "TauBench · n=3,287"));
      }
      case "error": return diagram("A flight cancellation receipt agrees with the final answer but contradicts the later hotel-only instruction",
        path("M704 90H501L366 90L191 43"), path("M366 90L191 145", false, true),
        svg("path", { d: "M404 62H596V125L584 117 572 125 560 117 548 125 536 117 524 125 512 117 500 125 488 117 476 125 464 117 452 125 440 117 428 125 416 117 404 125Z", class: "atlas-receipt" }),
        svg("rect", { x: 8, y: 120, width: 184, height: 54, rx: 5, class: "atlas-instruction" }),
        dot(704, 90), dot(366, 90), dot(191, 43),
        text(705, 128, "T9 · Answer"), text(500, 94, "Flight cancelled"),
        text(497, 148, "T8 · Tool receipt"), text(362, 64, "T7 · Call"),
        text(117, 24, "T0 · Initial request"), text(99, 153, "T2 · Hotel only"),
        text(277, 170, "Contradicts"));
      default: throw new Error(`Unknown evidence diagram: ${name}`);
    }
  }
  function summaryView(h, card, group) {
    if (group === "depth") {
      return h("div", { class: "atlas-gain", "data-cr-chart": "",
        "aria-label": "TauBench semantic source recall gains on a shared zero to fifty percentage-point scale, reported in Figure 11" },
        ...[[0.6, "1 hop · 146"], [0.3, "2 hops · 56"], [20.5, "3 hops · 269"], [28.0, "4 hops · 106"], [43.5, "5+ hops · 2,381"]]
          .map(([value, unit]) => h("p", {}, unit, h("i", {}, h("span", {
            style: `width:${value * 2}%`, "data-cr-chart-mark": "", "aria-hidden": "true",
          })), h("b", {}, `+${value.toFixed(1)} pp`))),
        h("small", {}, "TauBench targets and semantic source-recall gain · Fig. 11"));
    }
    if (card.window !== undefined) {
      return h("div", { class: "atlas-prefix", "aria-label": "Turn prefixes in Figure 14" },
        ...[4, 3, 1].map((turns, i) => h("p", { class: i === card.window ? "atlas-window-active" : "" }, `Depth ${i}`,
          ...Array.from({ length: turns }, (_, j) => h("span", {}, `T${j + 1}`)),
          ...(turns < 4 ? [h("i", { class: "atlas-empty", style: `--missing:${4 - turns}` })] : []),
          h("b", {}, ["Query T5", "Query T4", "Query T2"][i]))),
        h("small", {}, card.window === -1
          ? "Fig. 14 payoff: T5 → T4 → T3 result → T2 call → T1 user"
          : "Worked refund example, Fig. 14 · each colored cell is one earlier turn"));
    }
    if (card.graphic !== undefined) return graphic(card.graphic);
    return null;
  }
  function scene({ h, hbib, frame, stepper, preview }, { group, title, lead, notes, cards, hero, native = false }) {
    const copy = h("div", { class: "atlas-copy", role: "status" });
    const paper = h("figure", { class: "atlas-paper", ...(native ? {} : { "data-cr-chart": "" }) });
    const source = h("span");
    const layout = h("div", { class: native ? "atlas-layout atlas-native" : "atlas-layout" }, copy, paper);
    // Frame the drawn summary so the paper figure stays deferred.
    const heroBox = preview(h("div", { class: "atlas-hero" }), "visual");
    const el = frame(h, "Evidence atlas / reported paper figures", title, lead, layout,
      h("p", { class: "atlas-credit" }, hbib("tokengeist-v2", "Tang, Barke & Agarwal"), " · ", source,
        " · ", h("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noopener noreferrer" }, "CC BY 4.0"),
        " · cropped to the artwork; focus outlines added"));
    cards.forEach(card => getImage(h, card));
    const show = i => {
      const card = cards[i], [w, height] = card.pixels;
      const scale = Math.min(824 / w, 530 / height);
      const zoom = h("button", { type: "button", "aria-pressed": "false" }, "Magnify focus");
      const summary = summaryView(h, card, hero);
      heroBox.replaceChildren(...(summary ? [summary] : []));
      layout.classList.remove("atlas-zoomed");
      copy.replaceChildren(h("p", { class: "atlas-number" }, `Figure ${card.n} / ${i + 1} of ${cards.length}`),
        h("h3", {}, card.heading), ...(summary ? [heroBox] : []), h("p", {}, card.read),
        h("p", { class: "atlas-limit" }, card.limit),
        h("div", { class: "atlas-actions" }, zoom,
          h("a", { href: `./figures/figure-${card.n}.png`, target: "_blank", rel: "noopener noreferrer" }, `Open figure ${card.n} at full size`)));
      paper.setAttribute("aria-label", `Paper Figure ${card.n}`);
      const [left, top, width, tall] = card.focus;
      const style = `left:${left}%;top:${top}%;width:${width}%;height:${tall}%`;
      const image = getImage(h, card);
      const full = () => h("div", { class: "atlas-print", style: `width:${w * scale}px;height:${height * scale}px` },
        image, h("span", { class: "atlas-focus", style: card.pins ? "inset:0" : style, "data-cr-chart-mark": "", "aria-hidden": "true" },
          ...(card.pins ? card.pins.map(([x, y, label]) => h("b", { class: "atlas-pin", style: `left:${x}%;top:${y}%` }, label)) :
            Array.from({ length: 4 }, () => h("i", {})))));
      const detail = () => {
        const bounds = { x: Math.max(0, left - 3), y: Math.max(0, top - 4),
          r: Math.min(100, left + width + 3), b: Math.min(100, top + tall + 4) };
        const cropWidth = w * (bounds.r - bounds.x) / 100;
        const cropHeight = height * (bounds.b - bounds.y) / 100;
        const magnification = Math.min(1180 / cropWidth, 530 / cropHeight);
        const crop = image.cloneNode();
        crop.style.cssText = `width:${w * magnification}px;height:${height * magnification}px;` +
          `left:${-bounds.x * w * magnification / 100}px;top:${-bounds.y * height * magnification / 100}px`;
        return h("div", { class: "atlas-detail", style: `width:${cropWidth * magnification}px;height:${cropHeight * magnification}px` }, crop);
      };
      zoom.addEventListener("click", () => {
        const magnified = zoom.getAttribute("aria-pressed") !== "true";
        zoom.setAttribute("aria-pressed", String(magnified));
        zoom.textContent = magnified ? (native ? "Back to chart" : "Show full figure") : "Magnify focus";
        layout.classList.toggle("atlas-zoomed", magnified);
        paper.replaceChildren(magnified ? detail() : full());
      });
      paper.replaceChildren(full());
      source.textContent = `v2, p. ${card.page}`;
    };
    return { group, el, notes,
      ...stepper(cards.length - 1, {
        el,
        describe: cards.slice(1).map(card => `Figure ${card.n}: ${card.heading}. ${card.read}`),
        onStep: show,
      }),
    };
  }
  window.TokengeistAtlas = { css, scene };
})();
