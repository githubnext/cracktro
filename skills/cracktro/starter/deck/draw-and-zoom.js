// Ink and zoom only borrow the slide: Ctrl+2 points at one bar, Ctrl+1 magnifies it, Esc hands the slide back as it was
window.CracktroDeck.slide({
  id: "draw-and-zoom",
  css: `
    /* Ink and zoom only borrow the slide (#draw-and-zoom): each key on the rail lights its effect on the sample slide */
    .ct-dz-board { display: grid; grid-template-columns: minmax(0, 1fr) 860px; gap: 48px; align-items: start; }
    .ct-dz-rail { display: grid; gap: 8px; align-content: start; }
    .ct-dz-tool { display: grid; grid-template-columns: 132px 1fr; gap: 20px; align-items: start; padding: 16px 0; border-top: 1px solid #30363d; }
    .ct-dz-tool > .ct-keys kbd { font-size: 24px; transition: color .4s, border-color .4s; }
    .ct-dz-tool b { display: block; font: 700 30px/1.2 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; transition: color .4s; }
    .ct-dz-tool p { margin: 4px 0 0; font-size: 24px; line-height: 1.4; color: #c9d1d9; }
    .ct-dz-tool p kbd { min-width: 1.3em; padding: 0 8px; border-bottom-width: 3px; font-size: 18px; }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"]).ct-dz-tool b { color: var(--ac); }
    :is([data-step="1"] [data-at="1"], [data-step="2"] [data-at="2"], [data-step="3"] [data-at="3"]).ct-dz-tool > .ct-keys kbd { color: var(--ac); border-color: var(--ac); }
    .ct-dz-stage { position: relative; width: 860px; height: 484px; overflow: hidden; border: 1px solid #3d444d; border-radius: 18px; background: #0d1117; }
    .ct-dz-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .ct-dz-svg .zoom { transition: transform .6s cubic-bezier(.2,.9,.2,1) .25s; }
    .ct-dz[data-step="2"] .ct-dz-svg .zoom { transform: scale(2); }
    .ct-dz-svg .bar, .ct-dz-svg .ph { fill: #3d444d; }
    .ct-dz-svg .ph.dim { fill: #30363d; }
    .ct-dz-svg .base { stroke: #30363d; stroke-width: 2; }
    .ct-dz-svg .ink { opacity: 0; transition: opacity .35s; }
    .ct-dz-svg .ink path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .ct-dz-svg .halo { stroke: #fff; stroke-width: 5.4; }
    .ct-dz-svg .pen { stroke: #ffe135; stroke-width: 3.6; }
    .ct-dz-svg .shaft { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .5s ease-out; }
    .ct-dz:is([data-step="1"], [data-step="2"]) .ct-dz-svg .ink { opacity: 1; }
    .ct-dz:not([data-step="0"]) .ct-dz-svg .shaft { stroke-dashoffset: 0; }
    .ct-dz-svg .cursor { fill: #f0f6fc; stroke: #010409; stroke-width: 2; stroke-linejoin: round; opacity: 0; transform: var(--head); transition: opacity .3s, transform .5s ease-out; }
    .ct-dz:not([data-step="0"]) .ct-dz-svg .cursor { opacity: 1; }
    .ct-dz[data-step="1"] .ct-dz-svg .cursor { transform: var(--tail); }
    .ct-dz:is([data-step="2"], [data-step="3"]) .ct-dz-svg .cursor { transform: var(--ptr); }
    .ct-dz-dock { position: absolute; top: 16px; right: 16px; display: flex; gap: 8px; }
    .ct-dz-dock i { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid #3d444d; border-radius: 10px; background: #0d1117; color: #8b949e; transition: color .35s, border-color .35s, box-shadow .35s; }
    .ct-dz-dock svg { width: 24px; height: 24px; }
    .ct-dz:not([data-step="0"]) .ct-dz-dock .draw, .ct-dz[data-step="2"] .ct-dz-dock .zoom { color: #ffe135; border-color: #ffe135; box-shadow: inset 0 -3px #ffe135; }
    .ct-dz-tag { position: absolute; left: 24px; bottom: 18px; display: flex; gap: 12px; align-items: center; padding: 8px 18px; border: 1px solid #3d444d; border-radius: 999px; background: #0d1117e8; color: #c9d1d9; font: 600 22px/1.3 var(--mono); opacity: 0; transition: opacity .4s; }
    .ct-dz-tag kbd { padding: 0 10px; border-color: var(--ac); border-bottom-width: 3px; color: var(--ac); font-size: 20px; }
    .ct-dz-tag.peak { border-color: var(--ac); color: var(--ac); }
    .ct-dz[data-step="0"] .ct-dz-tag.s0, .ct-dz[data-step="1"] .ct-dz-tag.s1, .ct-dz[data-step="2"] .ct-dz-tag.s2, .ct-dz[data-step="3"] .ct-dz-tag.s3 { opacity: 1; }
    .ct-dz-cap { position: absolute; right: 16px; bottom: 18px; padding: 6px 10px; border-radius: 8px; background: #0d1117e8; color: #8b949e; font: 500 16px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    @media (prefers-reduced-motion: reduce) { .ct-dz-svg :is(.zoom, .ink, .shaft, .cursor), .ct-dz-dock i, .ct-dz-tag, .ct-dz-tool kbd { transition: none; } }
  `,
  build: ({ h, kbd, keys, head, em, at, steps }) => {
    // A mock slide in 860 x 484 units (0.448 of the 1920 x 1080 stage). The arrow follows the engine's ink: its head
    // is the press point, the tail is dragged out, size W/30 and a white outline under the colour, all scaled.
    const K = 860 / 1920;
    const HEAD = [540, 150],
      TAIL = [660, 210],
      PTR = [506, 168]; // where the pointer rests on the bar to zoom
    const len = Math.hypot(TAIL[0] - HEAD[0], TAIL[1] - HEAD[1]),
      ux = (TAIL[0] - HEAD[0]) / len,
      uy = (TAIL[1] - HEAD[1]) / len,
      size = (1920 / 30) * K,
      wx = size / 1.61;
    const p = (a, b) => `${(HEAD[0] + ux * a - uy * b).toFixed(1)} ${(HEAD[1] + uy * a + ux * b).toFixed(1)}`;
    const wings = `M${p(size, wx)}L${HEAD.join(" ")}L${p(size, -wx)}`;
    const shaft = `M${HEAD.join(" ")}L${TAIL.join(" ")}`;
    const bars = [150, 200, 170, 290, 190, 230].map((v, i) => `<rect class="bar" x="${150 + i * 110}" y="${390 - v}" width="70" height="${v}" rx="4"/>`).join("");
    const ink = (d, cls = "") => `<path d="${d}" class="halo ${cls}" pathLength="1"/><path d="${d}" class="pen ${cls}" pathLength="1"/>`;
    const view = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    view.setAttribute("class", "ct-dz-svg");
    view.setAttribute("viewBox", "0 0 860 484");
    view.setAttribute("aria-hidden", "true");
    // the pointer: at the head before the drag, at the tail after it, then back on the bar to zoom
    const xy = ([x, y]) => `translate(${x}px, ${y}px)`;
    view.setAttribute("style", `--head: ${xy(HEAD)}; --tail: ${xy(TAIL)}; --ptr: ${xy(PTR)}`);
    // the zoom is a scale about the pointer, as the engine keeps the point under the pointer still
    view.innerHTML = `
        <g class="zoom" style="transform-origin: ${PTR[0]}px ${PTR[1]}px">
          <rect class="ph" x="40" y="40" width="300" height="22" rx="11"/><rect class="ph dim" x="40" y="78" width="400" height="14" rx="7"/>
          ${bars}<path class="base" d="M120 390H820"/>
          <g class="ink">${ink(shaft, "shaft")}${ink(wings)}</g>
        </g>
        <path class="cursor" d="M0 0V34L9 25L16 41L23 38L16 22H28Z"/>`;
    // the engine's own dock icons (draw arrows, zoom), pressed while their tool is on
    const dock = h("div", { class: "ct-dz-dock" });
    dock.innerHTML = [
      ["draw", '<path d="M19 19 6 6M6 6h8M6 6v8"/>'],
      ["zoom", '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.9-4.9M10.5 7.5v6M7.5 10.5h6"/>'],
    ]
      .map(([k, svg]) => `<i class="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></i>`)
      .join("");
    const tool = (n, ks, name, text) => at(n, h("div", { class: "ct-dz-tool" }, keys(...ks), h("div", {}, h("b", {}, name), h("p", {}, ...[].concat(text)))));
    const tag = (s, k, text, cls = "") => h("div", { class: `ct-dz-tag s${s} ${cls}` }, k ? kbd(k) : null, text);
    const el = h(
      "section",
      { class: "slide ct show ct-dz" },
      head("Present · pointing", ["Ink and zoom ", em("only borrow the slide")], "Point at one bar, magnify it, then Esc hands the slide back as it was. Try it here."),
      h(
        "div",
        { class: "ct-dz-board" },
        h(
          "div",
          { class: "ct-dz-rail" },
          h("div", { class: "ct-demo-label" }, "Mid-talk, on any slide"),
          tool(1, ["Ctrl+2"], "Draw", ["Press on the bar, drag out the tail. ", kbd("Ctrl"), "+drag boxes; ", kbd("R"), " ", kbd("G"), " ", kbd("B"), " recolour"]),
          tool(2, ["Ctrl+1"], "Zoom", ["Magnifies around the pointer, ink too; a click holds the view, ", kbd("+"), " ", kbd("-"), " set the level"]),
          tool(3, ["Esc"], "Release", "Leaves zoom and erases the ink with it; again, leaves draw mode")
        ),
        h(
          "div",
          {
            class: "ct-dz-stage",
            role: "img",
            "aria-label":
              "A sample slide of six grey bars with no data. Ctrl+2 draws a yellow arrow onto the tallest bar; Ctrl+1 magnifies the slide twice around the pointer, arrow included; Esc leaves the zoom and erases the arrow, and the slide looks exactly as it did before.",
          },
          view,
          dock,
          tag(0, null, "“Which bar?”"),
          tag(1, "Ctrl+2", "an arrow on this slide"),
          tag(2, "Ctrl+1", "2× around the pointer", "peak"),
          tag(3, "Esc", "the slide as it was"),
          h("div", { class: "ct-dz-cap" }, "Sample slide · no data")
        )
      )
    );
    const st = steps(el, 3);
    return {
      id: "draw-and-zoom",
      group: "show",
      notes:
        "What: Pointing tools that layer over any slide: Ctrl+2 enters draw mode (press on the target and drag out an arrow, Ctrl+drag a box, R G B O Y P recolour, Ctrl+Z undo), Ctrl+1 magnifies around the pointer (2x by default; a click holds the view, + and - or the wheel set 1.25x to 6x), and Esc leaves the zoom, erasing the slide's ink with it, as in ZoomIt. The slide on the right is a mock with no data.\nWhy: A room needs to find one detail without the presenter leaving the deck; the tools combine on the same point and never change the slide underneath. Ink drawn without zoom stays on its slide across navigation and syncs to a linked presenter window until Esc clears it.\nWhen: Whenever the audience must look at one thing; try Ctrl+1 on this slide now, then Esc.",
      el,
      enter: st.enter,
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
