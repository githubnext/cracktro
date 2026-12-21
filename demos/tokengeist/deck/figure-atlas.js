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
    .atlas-zoomed .atlas-hero { display:none; }
    .atlas-print { flex:none; position:relative; line-height:0; border:1px solid #9db0bf; background:#fff; }
    .atlas-print img { width:100%; height:100%; display:block; object-fit:contain; }
    .atlas-focus { position:absolute; box-sizing:border-box; pointer-events:none;
      animation:atlas-focus-in 420ms ease-out both; }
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
    .atlas-pin { position:absolute; color:#102d48; background:white; outline:2px solid currentColor;
      border-radius:50%; width:25px; height:25px; font:700 17px/25px system-ui,sans-serif;
      text-align:center; transform:translate(-50%, -125%); pointer-events:none; }
    .atlas-gain { display:grid; gap:6px; color:#102d48; font:700 21px/1.2 system-ui,sans-serif; }
    .atlas-gain p { display:grid; grid-template-columns:185px 1fr 100px; gap:12px; align-items:center; }
    .atlas-gain p > b { text-align:right; }
    .atlas-gain i { display:block; background:#edf2f7; }
    .atlas-gain span { display:block; height:18px; background:#155276;
      animation:atlas-bar-in 480ms ease-out both; transform-origin:left; }
    .atlas-gain p:last-of-type span { background:#9d4418; }
    .atlas-gain small { font-size:20px; color:#435b70; }
    @keyframes atlas-bar-in { from { transform:scaleX(0); } to { transform:scaleX(1); } }
    .atlas-settings { display:grid; grid-template-columns:repeat(4, 1fr); gap:9px;
      padding:0; margin:0; list-style:none; color:#435b70; font:700 20px/1.15 system-ui,sans-serif; }
    .atlas-settings li { border-top:3px solid #9db0bf; padding-top:7px; }
    .atlas-settings strong { display:block; font:700 34px/1.2 Georgia,serif; }
    .atlas-settings .atlas-current { color:#9d4418; border-color:#9d4418; }
    .atlas-segments { display:grid; gap:10px; color:#102d48; font:700 22px/1.2 system-ui,sans-serif; }
    .atlas-segments p { display:grid; gap:4px; grid-template-columns:repeat(6, 1fr); align-items:center; }
    .atlas-segments strong { grid-column:1 / 3; }
    .atlas-segments span { text-align:center; background:#e1f1f7; border:1px solid #155276; padding:7px 0; }
    .atlas-segments .atlas-sentence { grid-column:3 / -1; color:#fff; background:#155276; }
    .atlas-graphic { width:100%; max-height:218px; display:block; }
    .atlas-graphic text { fill:#102d48; font:700 21px system-ui,sans-serif; }
    .atlas-graphic .atlas-path { fill:none; stroke:#155276; stroke-width:5; stroke-linecap:round;
      stroke-dasharray:1; animation:atlas-path-in 500ms ease-out both; }
    .atlas-graphic .atlas-path-muted { fill:none; stroke:#849aab; stroke-width:4; stroke-dasharray:8 8; }
    .atlas-graphic .atlas-dot { fill:#edf6fb; stroke:#155276; stroke-width:4; }
    .atlas-graphic .atlas-hot { fill:#fff0dc; stroke:#9d4418; stroke-width:4; }
    @keyframes atlas-path-in { from { stroke-dashoffset:1; } to { stroke-dashoffset:0; } }
    @keyframes atlas-focus-in { from { opacity:.15; transform:scale(.92); } to { opacity:1; transform:scale(1); } }
    .atlas-credit { font-size:20px; color:#435b70; }
    .motion-off .atlas-focus,.motion-off .atlas-gain span,.motion-off .atlas-path { animation:none; }
    @media (prefers-reduced-motion:reduce) { .atlas-focus,.atlas-gain span,.atlas-path { animation:none; } }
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
    const path = (d, muted = false) => svg("path", {
      d, class: muted ? "atlas-path-muted" : "atlas-path",
      ...(muted ? {} : { pathLength: 1, "data-cr-chart-mark": "" }),
    });
    const dot = (cx, cy, hot = false) => svg("circle", { cx, cy, r: 12, class: hot ? "atlas-hot" : "atlas-dot" });
    const diagram = (name, ...elements) => {
      const el = svg("svg", { class: "atlas-graphic", viewBox: "0 0 760 200",
        role: "img", "aria-label": name, "data-cr-chart": "" });
      el.append(...elements);
      return el;
    };
    switch (name) {
      case "flat": return diagram("Conceptual comparison of a flat stop and a backward route to a source",
        path("M680 95H454"), path("M454 95L320 145H92"),
        dot(680, 95), dot(454, 95), dot(92, 145, true), text(680, 134, "Answer"),
        text(454, 73, "Flat stops here"), text(259, 133, "Recursion continues"), text(117, 184, "Earlier source"));
      case "contrast": return diagram("Flat produces one edge; recursion adds earlier sources to the graph",
        path("M679 46H429", true), dot(679, 46), dot(429, 46), text(180, 53, "One flat query"),
        path("M679 140H429L310 108H107 M429 140L310 172H107"),
        dot(679, 140), dot(429, 140), dot(107, 108, true), dot(107, 172, true),
        text(565, 187, "Shorter queries"), text(684, 27, "Target"));
      case "roles": return diagram("The selected source stops, the assistant is rescored, or a tool result goes to its recorded call.",
        path("M663 100H552L441 28H155 M552 100H155 M552 100L441 172H155"), dot(663, 100),
        dot(155, 28, true), dot(155, 100), dot(155, 172), text(665, 140, "Selected turn"),
        text(269, 20, "User: stop"), text(278, 91, "Assistant: rescore"), text(308, 164, "Tool result: follow call"));
      case "patterns": return diagram("Direct path, chain through an intermediate, two sources and missing source",
        path("M35 104H142 M221 104H328 M420 82L534 104L420 126"), path("M613 104H720", true),
        ...[35, 142, 221, 274, 328, 420, 534, 613].map(x => dot(x, x === 420 ? 82 : 104)), dot(420, 126), dot(720, 104, true),
        text(89, 169, "Direct"), text(274, 169, "Chain"), text(475, 169, "Multi-source"), text(666, 169, "Missing source"));
      case "mix": return diagram("The same target may have both a chain and multiple source branches",
        path("M676 99H534L372 51H181 M534 99L372 146H181"),
        dot(676, 99), dot(534, 99), dot(372, 51), dot(372, 146), dot(181, 51, true), dot(181, 146, true),
        text(676, 139, "Target"), text(480, 194, "Intermediate turns"), text(112, 99, "2 sources"));
      case "peaks": return diagram("Reported modal depth: 3 for ConFETTI and 7 for TauBench, on a shared depth axis",
        path("M62 134H702"), ...[0, 3, 7, 12, 16].map(n => text(62 + n * 40, 166, String(n))),
        path("M182 65V134 M342 103V134"), dot(182, 134), dot(342, 134, true),
        text(182, 43, "ConFETTI peak"), text(390, 82, "TauBench peak"),
        text(390, 196, "Longest path (hops)"));
      case "error": return diagram("Gold trace from the answer through flight cancellation and its call to the earlier hotel-only request",
        path("M674 105H478L346 91L98 47 M346 91L98 142"), dot(674, 105),
        dot(478, 105), dot(346, 91), dot(98, 47), dot(98, 142, true),
        text(672, 152, "T9 · Answer"), text(478, 188, "T8 · Flight cancelled"),
        text(345, 65, "T7 · Call"), text(108, 24, "T0 · Initial request"), text(108, 178, "T2 · Hotel only"));
      case "Depth": return diagram("Stop at eight hops; strong scorers flatten earlier on ConFETTI than on TauBench",
        path("M701 108H179"), path("M179 108H31", true), path("M179 62V154"),
        ...Array.from({ length: 8 }, (_, i) => dot(701 - i * 70, 108)), text(180, 39, "TauBench ~8"),
        text(421, 76, "ConFETTI ~4"), text(690, 157, "Target"));
      case "Cutoff": return diagram("The cutoff gates candidate edges; stronger candidates can continue",
        path("M710 101H510L399 60H100"), path("M510 101L399 147H284", true), path("M268 132L295 161 M295 132L268 161"),
        dot(710, 101), dot(100, 60), text(378, 38, "Keep stronger edges"), text(161, 154, "Prune weak ones"));
      case "Branches": return diagram("Keep up to three candidate branches at one turn",
        path("M690 105H521L389 34H120 M521 105H120 M521 105L389 174H120"),
        dot(690, 105), dot(120, 34, true), dot(120, 105, true), dot(120, 174, true),
        text(684, 146, "One turn"), text(213, 94, "Up to 3 branches"));
      default: throw new Error(`Unknown evidence diagram: ${name}`);
    }
  }
  function summaryView(h, card, group) {
    if (card.setting) {
      const settings = [["Depth", "8"], ["Cutoff", "0.85"], ["Branches", "3"], ["Unit", "Sentence"]];
      const defaults = h("ul", { class: "atlas-settings", "aria-label": "Reported defaults" },
        ...settings.map(([key, value]) => h("li", key === card.setting ? { class: "atlas-current", "aria-current": "true" } : {},
          h("strong", {}, value), key)));
      return card.setting === "Unit" ? h("div", { class: "atlas-segments" }, defaults,
        h("p", {}, h("strong", {}, "Sentence"), h("span", { class: "atlas-sentence" }, "The flight was cancelled")),
        h("p", {}, h("strong", {}, "Words"), ...["The", "flight", "was", "cancelled"].map(word => h("span", {}, word)))) :
        h("div", {}, graphic(card.setting), defaults);
    }
    if (group === "depth") {
      return h("div", { class: "atlas-gain", "data-cr-chart": "",
        "aria-label": "TauBench semantic source recall gains on a shared zero to fifty percentage-point scale, reported in Figure 11" },
        ...[[0.6, "1 hop · 146"], [0.3, "2 hops · 56"], [20.5, "3 hops · 269"], [28.0, "4 hops · 106"], [43.5, "5+ hops · 2,381"]]
          .map(([value, unit]) => h("p", {}, unit, h("i", {}, h("span", {
            style: `width:${value * 2}%`, "data-cr-chart-mark": "", "aria-hidden": "true",
          })), h("b", {}, `+${value.toFixed(1)} pp`))),
        h("small", {}, "TauBench targets and semantic source-recall gain · Fig. 11"));
    }
    if (card.prefix) {
      return h("div", { class: "atlas-prefix", "aria-label": "Turn prefixes in Figure 14" },
        ...[4, 3, 1].map((turns, i) => h("p", {}, `Depth ${i}`,
          ...Array.from({ length: turns }, (_, j) => h("span", {}, `T${j + 1}`)),
          ...(turns < 4 ? [h("i", { class: "atlas-empty", style: `--missing:${4 - turns}` })] : []),
          h("b", {}, ["Query T5", "Query T4", "Query T2"][i]))),
        h("small", {}, "Exact Figure 14 prefixes. The tool result leads to its call before the last query."));
    }
    if (card.graphic) return graphic(card.graphic);
    return null;
  }
  function scene({ h, frame, stepper }, { group, title, lead, notes, cards, hero }) {
    const copy = h("div", { class: "atlas-copy", role: "status" });
    const paper = h("figure", { class: "atlas-paper", "data-cr-chart": "" });
    const source = h("a", { target: "_blank", rel: "noopener noreferrer" }, "v2 PDF");
    const layout = h("div", { class: "atlas-layout" }, copy, paper);
    const el = frame(h, "Evidence atlas / reported paper figures", title, lead, layout,
      h("p", { class: "atlas-credit" }, "Tang, Barke & Agarwal · ", source,
        " · ", h("a", { href: "https://creativecommons.org/licenses/by/4.0/", target: "_blank", rel: "noopener noreferrer" }, "CC BY 4.0"),
        " · cropped to the artwork; focus outlines added"));
    cards.forEach(card => getImage(h, card));
    const show = i => {
      const card = cards[i], [w, height] = card.pixels;
      const scale = Math.min(824 / w, 530 / height);
      const zoom = h("button", { type: "button", "aria-pressed": "false" }, "Magnify focus");
      const summary = summaryView(h, card, hero);
      layout.classList.remove("atlas-zoomed");
      copy.replaceChildren(h("p", { class: "atlas-number" }, `Figure ${card.n} / ${i + 1} of ${cards.length}`),
        h("h3", {}, card.heading), ...(summary ? [h("div", { class: "atlas-hero" }, summary)] : []), h("p", {}, card.read),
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
        zoom.textContent = magnified ? "Show full figure" : "Magnify focus";
        layout.classList.toggle("atlas-zoomed", magnified);
        paper.replaceChildren(magnified ? detail() : full());
      });
      paper.replaceChildren(full());
      source.href = `https://arxiv.org/pdf/2607.22610v2#page=${card.page}`;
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
