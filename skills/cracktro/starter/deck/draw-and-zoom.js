// Point and zoom: each key's effect lands on one sample slide, then Esc releases the zoom but keeps the ink
window.CracktroDeck.slide({
  id: "draw-and-zoom",
  css: `
    /* Point and zoom (#draw-and-zoom): each key's effect lands on one sample slide */
    .ct-dz-board { display: grid; grid-template-columns: minmax(0, 1fr) 860px; gap: 48px; align-items: start; }
    .ct-dz-rail { display: grid; gap: 8px; align-content: start; }
    .ct-dz-tool { display: grid; grid-template-columns: 132px 1fr; gap: 20px; align-items: start; padding: 16px 0; border-top: 1px solid #30363d; }
    .ct-dz-tool > .ct-keys kbd { font-size: 24px; }
    .ct-dz-tool b { display: block; font: 700 30px/1.2 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; transition: color .4s; }
    .ct-dz-tool p { margin: 4px 0 0; font-size: 24px; line-height: 1.4; color: #c9d1d9; }
    .ct-dz-tool p kbd { min-width: 1.3em; padding: 0 8px; border-bottom-width: 3px; font-size: 18px; }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"]).ct-dz-tool b { color: var(--ac); }
    .ct-dz-stage { position: relative; width: 860px; height: 484px; overflow: hidden; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117; }
    .ct-dz-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .ct-dz-svg .zoom { transition: transform .6s cubic-bezier(.2,.9,.2,1); }
    .ct-dz[data-step="2"] .ct-dz-svg .zoom { transform: scale(1.6); }
    .ct-dz-svg :is(.bar, .hot) { fill: #3d444d; }
    .ct-dz-svg .ph { fill: #3d444d; }
    .ct-dz-svg .ph.dim, .ct-dz-svg .base { fill: #30363d; stroke: #30363d; }
    .ct-dz-svg .base { stroke-width: 2; }
    .ct-dz-svg .ink { opacity: 0; transition: opacity .35s; }
    .ct-dz-svg .ink path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .ct-dz-svg .halo { stroke: #fff; stroke-width: 5.4; }
    .ct-dz-svg .pen { stroke: #ffe135; stroke-width: 3.6; }
    .ct-dz:not([data-step="0"]) .ct-dz-svg .ink { opacity: 1; }
    .ct-dz-svg .cursor { fill: #f0f6fc; stroke: #010409; stroke-width: 2; stroke-linejoin: round; opacity: 0; transition: opacity .3s; }
    .ct-dz[data-step="2"] .ct-dz-svg .cursor { opacity: 1; }
    .ct-dz-dock { position: absolute; top: 16px; right: 16px; display: flex; gap: 8px; }
    .ct-dz-dock i { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid #3d444d; border-radius: 10px; background: #0d1117; color: #8b949e; transition: color .35s, border-color .35s, box-shadow .35s; }
    .ct-dz-dock svg { width: 24px; height: 24px; }
    .ct-dz:not([data-step="0"]) .ct-dz-dock .draw, .ct-dz[data-step="2"] .ct-dz-dock .zoom { color: #ffe135; border-color: #ffe135; box-shadow: inset 0 -3px #ffe135; }
    .ct-dz-tag { position: absolute; left: 24px; bottom: 18px; padding: 8px 18px; border: 1px solid var(--ac); border-radius: 999px; background: #0d1117e8; color: var(--ac); font: 600 22px/1.3 var(--mono); opacity: 0; transition: opacity .4s; }
    .ct-dz[data-step="2"] .ct-dz-tag.peak, .ct-dz[data-step="3"] .ct-dz-tag.end { opacity: 1; }
    .ct-dz-cap { position: absolute; right: 16px; bottom: 18px; padding: 6px 10px; border-radius: 8px; background: #0d1117e8; color: #6e7681; font: 500 16px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    @media (prefers-reduced-motion: reduce) { .ct-dz-svg :is(.zoom, .ink, .cursor), .ct-dz-dock i, .ct-dz-tag { transition: none; } }
  `,
  build: ({ h, kbd, keys, head, em, at, steps }) => {
    // A mock slide in 860 x 484 units; the ink mirrors the engine's arrow and box (white outline under the colour).
    const T = [530, 160];
    const bars = [150, 200, 170, 290, 190, 230]
      .map((v, i) => `<rect class="${i === 3 ? "hot" : "bar"}" x="${150 + i * 110}" y="${390 - v}" width="70" height="${v}" rx="4"/>`)
      .join("");
    const ink = d => `<path d="${d}" class="halo"/><path d="${d}" class="pen"/>`;
    const view = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    view.setAttribute("class", "ct-dz-svg");
    view.setAttribute("viewBox", "0 0 860 484");
    view.setAttribute("aria-hidden", "true");
    view.innerHTML = `
        <g class="zoom" style="transform-origin: ${T[0]}px ${T[1]}px">
          <rect class="ph" x="40" y="40" width="300" height="22" rx="11"/><rect class="ph dim" x="40" y="78" width="400" height="14" rx="7"/>
          ${bars}<path class="base" d="M120 390H820"/>
          <g class="ink box">${ink("M466 86H564V402H466Z")}</g>
          <g class="ink arrow">${ink("M700 210L572 160M594.5 188.1L572 160L607.6 154.6")}</g>
        </g>
        <path class="cursor" transform="translate(${T[0]} ${T[1]})" d="M0 0V34L9 25L16 41L23 38L16 22H28Z"/>`;
    // the engine's own dock icons (draw arrows, zoom), pressed while their tool is on
    const dock = h("div", { class: "ct-dz-dock" });
    dock.innerHTML = [
      ["draw", '<path d="M19 19 6 6M6 6h8M6 6v8"/>'],
      ["zoom", '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.9-4.9M10.5 7.5v6M7.5 10.5h6"/>'],
    ]
      .map(([k, svg]) => `<i class="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></i>`)
      .join("");
    const tool = (n, ks, name, text) => at(n, h("div", { class: "ct-dz-tool" }, keys(...ks), h("div", {}, h("b", {}, name), h("p", {}, ...[].concat(text)))));
    const el = h(
      "section",
      { class: "slide ct show ct-dz" },
      head("Present · pointing", ["Point and zoom ", em("without leaving the slide")], "Two keys layer over any slide, and the slide underneath never changes. Try them here."),
      h(
        "div",
        { class: "ct-dz-board" },
        h(
          "div",
          { class: "ct-dz-rail" },
          h("div", { class: "ct-demo-label" }, "Mid-talk, on any slide"),
          tool(1, ["Ctrl+2"], "Draw", ["Drag an arrow, ", kbd("Ctrl"), "+drag a box; ", kbd("R"), " ", kbd("G"), " ", kbd("B"), " recolour"]),
          tool(2, ["Ctrl+1"], "Zoom", ["Magnifies around the pointer; ", kbd("+"), " ", kbd("-"), " set the level"]),
          tool(3, ["Esc"], "Release", "Zoom goes; ink stays till a second Esc")
        ),
        h(
          "div",
          { class: "ct-dz-stage", role: "img", "aria-label": "A sample slide of six bars. An arrow and a box mark the fourth bar, zoom magnifies around it, then Esc removes the zoom and the ink remains." },
          view,
          dock,
          h("div", { class: "ct-dz-tag peak" }, "Ink and zoom, on one point"),
          h("div", { class: "ct-dz-tag end" }, "The arrow stays with this slide"),
          h("div", { class: "ct-dz-cap" }, "Sample slide · no data")
        )
      )
    );
    const st = steps(el, 3);
    return {
      id: "draw-and-zoom",
      group: "show",
      notes:
        "What: Pointing tools that layer over any slide: Ctrl+2 enters draw mode (drag an arrow, Ctrl+drag a box, R G B O Y P recolour, Ctrl+Z undo), Ctrl+1 zooms around the pointer, and Esc releases the zoom. The slide on the right is a mock with no data.\nWhy: A room needs to find one detail without the presenter leaving the deck; the tools combine on the same point, the slide underneath never changes, and drawings stay with their slide and sync to a linked presenter window.\nWhen: Whenever the audience must look at one thing; try Ctrl+2 and drag on this slide now, then press Esc twice to clear.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
