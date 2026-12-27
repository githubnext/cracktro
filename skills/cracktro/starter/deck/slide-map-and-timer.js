// Leave the tour anywhere, B brings you back: the live slide map plays the Five-minute tour, a detour, B, then a break
window.CracktroDeck.slide({
  id: "slide-map-and-timer",
  css: `
    /* Detour anywhere (#slide-map-and-timer): the live slide map plays a tour, a jump off it, B back, then a break */
    .ct-smt { gap: 36px; }
    .ct-smt-body { display: grid; grid-template-columns: minmax(0, 1fr) 440px; grid-template-rows: minmax(0, 1fr) auto; gap: 18px 36px; min-height: 0; }
    .ct-smt-map { position: relative; min-height: 0; border: 1px solid #3d444d; border-radius: 22px; background: #0d1117e8; overflow: hidden; }
    .ct-smt-svg { position: absolute; left: 24px; top: 76px; width: calc(100% - 48px); height: calc(100% - 96px); --cr-tween: opacity .5s; }
    .ct-smt-svg .lbl { font: 500 19px var(--mono); fill: #8b949e; letter-spacing: .04em; dominant-baseline: central; }
    .ct-smt-svg .t { --cr-tween: opacity .45s; }
    .ct-smt-svg .tile { fill: #21262d; stroke: #3d444d; stroke-width: 1.5; --cr-tween: fill .45s, stroke .45s; }
    .ct-smt-svg .hd .tile { fill: transparent; stroke-dasharray: 5 4; }
    .ct-smt-svg .num { font: 500 18px var(--mono); fill: #8b949e; text-anchor: middle; dominant-baseline: central; --cr-tween: fill .45s; }
    .ct-smt-svg .me .tile { stroke: #f0f6fc; stroke-width: 3; }
    .ct-smt-svg .me .num { fill: #f0f6fc; }
    .ct-smt:not([data-step="0"]) .ct-smt-svg .t:not(.stop, .me) { opacity: .35; }
    .ct-smt:not([data-step="0"]) .ct-smt-svg .stop .tile { fill: color-mix(in srgb, var(--ac) 75%, #0d1117); stroke: var(--ac); }
    .ct-smt:not([data-step="0"]) .ct-smt-svg .stop .num { fill: #0d1117; font-weight: 700; }
    .ct-smt[data-step="0"] .ct-smt-svg .sn, .ct-smt:not([data-step="0"]) .ct-smt-svg .stop .num:not(.sn) { display: none; }
    .ct-smt-svg path { fill: none; stroke-linecap: round; }
    .ct-smt-svg .route { stroke: var(--ac); stroke-width: 4; stroke-dasharray: 1; stroke-dashoffset: 1; --cr-tween: stroke-dashoffset 1.4s ease-in-out, opacity .45s; }
    .ct-smt:not([data-step="0"]) .ct-smt-svg .route { stroke-dashoffset: 0; }
    .ct-smt:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-smt-svg .route { opacity: .45; }
    .ct-smt-svg :is(.out, .back, .ring, .tag) { opacity: 0; --cr-tween: opacity .45s; }
    .ct-smt-svg .out { stroke: #f0f6fc; stroke-width: 3; stroke-dasharray: 9 8; }
    .ct-smt-svg .out-h { fill: #f0f6fc; stroke: none; }
    .ct-smt-svg .back { stroke: var(--ac); stroke-width: 5; }
    .ct-smt-svg .back-h { fill: var(--ac); stroke: none; }
    .ct-smt-svg .ring { fill: none; stroke: var(--ac); stroke-width: 4; }
    .ct-smt[data-step="2"] .ct-smt-svg .out { opacity: 1; }
    .ct-smt[data-step="3"] .ct-smt-svg :is(.back, .ring) { opacity: 1; }
    .ct-smt-svg .tag rect { fill: #0d1117; stroke: #6e7681; stroke-width: 1.5; }
    .ct-smt-svg .tag text { font: 600 20px var(--mono); fill: #f0f6fc; dominant-baseline: central; }
    .ct-smt-svg .tag path { stroke: #6e7681; stroke-width: 1.5; }
    .ct-smt-svg .tag.peak rect, .ct-smt-svg .tag.peak path { stroke: var(--ac); }
    .ct-smt-svg .tag.peak text { fill: var(--ac); }
    .ct-smt:is([data-step="0"], [data-step="2"]) .ct-smt-svg .tag.here, .ct-smt[data-step="1"] .ct-smt-svg .tag.stop3, .ct-smt[data-step="3"] .ct-smt-svg .tag.peak { opacity: 1; }
    .ct-smt[data-step="4"] .ct-smt-svg { opacity: .18; }
    .ct-smt-pill { position: absolute; top: 18px; right: 22px; display: flex; font: 600 20px/1 var(--mono); opacity: 0; --cr-tween: opacity .45s; }
    .ct-smt-pill > span { display: flex; gap: 12px; align-items: center; padding: 11px 16px; border: 1.5px solid #3d444d; border-radius: 10px 0 0 10px; background: #151b23; color: #f0f6fc; }
    .ct-smt-pill > b { padding: 11px 14px; border: 1.5px solid #3d444d; border-left: 0; border-radius: 0 10px 10px 0; background: #151b23; color: #9198a1; font-weight: 400; }
    .ct-smt-pill i { font-style: normal; font-size: 15px; letter-spacing: .12em; text-transform: uppercase; color: var(--ac); }
    .ct-smt-pn { color: var(--ac); }
    .ct-smt-pill .ret { display: none; }
    .ct-smt:not([data-step="0"], [data-step="4"]) .ct-smt-pill { opacity: 1; }
    .ct-smt[data-step="2"] .ct-smt-pill > :is(span, b) { border-style: dashed; }
    .ct-smt[data-step="2"] .ct-smt-pill .ret { display: inline; }
    .ct-smt[data-step="2"] .ct-smt-pill .on-tour { display: none; }
    .ct-smt-tmr { position: absolute; inset: 0; display: grid; place-content: center; opacity: 0; --cr-tween: opacity .5s; }
    .ct-smt-ring { display: grid; place-content: center; justify-items: center; gap: 14px; width: 360px; height: 360px; border: 10px solid var(--ac); border-radius: 50%; background: #0d1117f2; }
    .ct-smt-ring b { font: 700 88px/1 var(--mono); color: #f0f6fc; }
    .ct-smt-ring i { font: 600 20px/1 var(--mono); font-style: normal; letter-spacing: .16em; text-transform: uppercase; color: var(--ac); }
    .ct-smt-ring > span { font: 500 20px/1 var(--mono); color: #c9d1d9; }
    .ct-smt[data-step="4"] .ct-smt-tmr { opacity: 1; }
    .ct-smt-keys { display: grid; align-content: space-between; gap: 10px; }
    .ct-smt-k { display: grid; gap: 6px; padding: 8px 0 8px 22px; border-left: 4px solid #30363d; --cr-tween: border-color .4s, opacity .45s, transform .45s; }
    .ct-smt-k > div { display: flex; gap: 12px; align-items: center; }
    .ct-smt-k b { font: 700 28px/1.1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; --cr-tween: color .4s; }
    .ct-smt-k p { margin: 0; font-size: 22px; line-height: 1.3; color: #c9d1d9; }
    .ct-smt-k.cr-reveal-current { border-color: var(--ac); }
    .ct-smt-k.cr-reveal-current b { color: var(--ac); }
    .ct-smt-foot { grid-column: 1 / -1; margin: 0; font-size: 22px; color: #9198a1; }
    .ct-smt-foot kbd { font-size: 18px; padding: 1px 8px; }
    @media (prefers-reduced-motion: reduce) { .ct-smt-svg, .ct-smt-svg :is(.t, .tile, .num, .route, .out, .back, .ring, .tag), .ct-smt-pill, .ct-smt-tmr, .ct-smt-k { --cr-tween: none; } }
  `,
  build: ({ h, s, BANDS, TOURS, kbd, keys, head, em, at, steps }) => {
    const ID = "slide-map-and-timer";
    const tour = TOURS.quick;
    const map = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    map.setAttribute("class", "ct-smt-svg");
    map.setAttribute("aria-hidden", "true");
    const pillT = h("span", { class: "ct-smt-pt" }, tour.title);
    const pillN = h("span", { class: "ct-smt-pn" }, "3/5");
    const backTo = h("span", {}, "stop 3/5");
    let built = false;
    // live: one row per band of this deck, one tile per slide; gold tiles are the tour's stops in deck order
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck) return;
      built = true;
      const list = deck.list();
      const rows = [];
      for (const s of list) (rows.at(-1)?.group === s.group ? rows.at(-1).items : (rows.push({ group: s.group, items: [] }), rows.at(-1).items)).push(s);
      const stops = list.filter(s => tour.slides.includes(s.id)).map(s => s.id);
      const k = Math.ceil(stops.length / 2) - 1,
        at3 = `${k + 1}/${stops.length}`;
      const TW = 62,
        TH = 46,
        GAP = 10,
        RH = 80,
        L = 290;
      const cols = Math.max(...rows.map(r => r.items.length));
      const VW = L + cols * (TW + GAP) + 120,
        VH = rows.length * RH;
      map.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
      const pos = {},
        end = {};
      const tiles = [];
      rows.forEach((r, y) => {
        const label = BANDS[r.group]?.[0] ?? r.group[0].toUpperCase() + r.group.slice(1);
        tiles.push(s("text", { class: "lbl", x: 0, y: y * RH + RH / 2 }, label));
        r.items.forEach((slide, x) => {
          const cx = L + x * (TW + GAP) + TW / 2,
            cy = y * RH + RH / 2;
          pos[slide.id] = [cx, cy];
          end[cy] = cx + TW / 2;
          const n = stops.indexOf(slide.id);
          const cls = ["t", slide.header && "hd", n >= 0 && "stop", slide.id === ID && "me"].filter(Boolean).join(" ");
          tiles.push(s("g", { class: cls },
            s("rect", { class: "tile", x: cx - TW / 2, y: cy - TH / 2, width: TW, height: TH, rx: 6 }),
            s("text", { class: "num", x: cx, y: cy }, slide.index + 1),
            n >= 0 ? s("text", { class: "num sn", x: cx, y: cy }, n + 1) : null
          ));
        });
      });
      const pts = stops.map(id => pos[id]).filter(Boolean);
      const bend = (a, b, lift) => {
        const mx = (a[0] + b[0]) / 2,
          my = (a[1] + b[1]) / 2,
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          d = Math.hypot(dx, dy) || 1;
        return `Q${(mx - (dy / d) * d * lift).toFixed(1)} ${(my + (dx / d) * d * lift).toFixed(1)} ${b[0]} ${b[1]}`;
      };
      const route = pts.length ? `M${pts[0][0]} ${pts[0][1]}` + pts.slice(1).map((p, i) => bend(pts[i], p, -0.18)).join("") : "";
      const from = pos[stops[k]],
        me = pos[ID];
      const edge = (a, b, gap) => {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          d = Math.hypot(dx, dy) || 1;
        return [a[0] + (dx / d) * gap, a[1] + (dy / d) * gap];
      };
      let jumps = [], tags = [];
      if (from && me) {
        const o1 = edge(from, me, 30),
          o2 = edge(me, from, 34);
        jumps = [
          s("path", { class: "out", d: `M${o1[0]} ${o1[1] - 18}${bend([o1[0], o1[1] - 18], [o2[0], o2[1] - 18], -0.35)}`, "marker-end": "url(#ct-smt-ah1)" }),
          s("path", { class: "back", d: `M${o2[0]} ${o2[1] + 18}${bend([o2[0], o2[1] + 18], [o1[0], o1[1] + 18], -0.35)}`, "marker-end": "url(#ct-smt-ah2)" }),
          s("rect", { class: "ring", x: from[0] - TW / 2 - 9, y: from[1] - TH / 2 - 9, width: TW + 18, height: TH + 18, rx: 12 })
        ];
        const tag = (cls, target, text) => {
          const w = text.length * 12.2 + 32,
            ty = target[1],
            tx = Math.min(end[ty] + 28, VW - w - 4);
          return s("g", { class: `tag ${cls}` },
            s("path", { d: `M${target[0] + TW / 2 + 4} ${ty}H${tx}` }),
            s("rect", { x: tx, y: ty - 22, width: w, height: 44, rx: 10 }),
            s("text", { x: tx + 16, y: ty }, text)
          );
        };
        tags = [tag("here", me, "You are here"), tag("stop3", from, `On tour · stop ${at3}`), tag("peak", from, `Back at ${at3}, same step`)];
      }
      map.replaceChildren(
        s("defs", {},
          s("marker", { id: "ct-smt-ah1", viewBox: "0 0 10 10", refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: "auto-start-reverse" },
            s("path", { class: "out-h", d: "M0 0L10 5L0 10Z" })
          ),
          s("marker", { id: "ct-smt-ah2", viewBox: "0 0 10 10", refX: 7, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto-start-reverse" },
            s("path", { class: "back-h", d: "M0 0L10 5L0 10Z" })
          )
        ),
        s("path", { class: "route", pathLength: 1, d: route }),
        ...tiles,
        ...jumps,
        ...tags
      );
      pillN.textContent = at3;
      backTo.textContent = `stop ${at3}`;
    };
    const step = (n, ks, name, text) => at(n, h("div", { class: "ct-smt-k" }, h("div", {}, keys(...ks), h("b", {}, name)), h("p", {}, ...[].concat(text))));
    const el = h(
      "section",
      { class: "slide ct show ct-smt" },
      head("Present · orientation", ["Jump anywhere; ", em("B brings you back")], "This deck's own map: walk its tour, step off it, come back, then pause."),
      h(
        "div",
        { class: "ct-smt-body" },
        h(
          "div",
          { class: "ct-smt-map", role: "img", "aria-label": `This deck's slide map, one row per band. The ${tour.title} lights its five stops; from stop 3 the presenter jumps to this slide, off the tour, and the tour pill turns into a dashed way back. B returns to stop 3 at the same step. Ctrl+3 then lays a 10-minute break timer over the deck.` },
          map,
          h("div", { class: "ct-smt-pill" }, h("span", {}, h("i", { class: "on-tour" }, "Tour"), h("i", { class: "ret" }, "Back to"), pillT, pillN), h("b", {}, "✕")),
          h(
            "div",
            { class: "ct-smt-tmr", "data-cracktro-overlap": "ignore" },
            h("div", { class: "ct-smt-ring" }, h("i", {}, "Break"), h("b", {}, "10:00"), h("span", {}, "Esc → ", backTo))
          )
        ),
        h(
          "div",
          { class: "ct-smt-keys" },
          step(0, ["G"], "Map", "Every band and slide on one screen"),
          step(1, ["T"], "Tour", "A named route; only its stops are walked"),
          step(2, ["Enter"], "Detour", "Open any tile; the tour keeps your place"),
          step(3, ["B"], "Back", ["Same stop, same step; ", kbd("X"), " forgets it"]),
          step(4, ["Ctrl+3"], "Break", ["A countdown over the deck; ", kbd("↑"), " ", kbd("↓"), " set minutes"])
        ),
        h("p", { class: "ct-smt-foot" }, "Also in the map: ", kbd("D"), " designs your own view and copies its link; two collapsed guides list every key and walk through Room mode.")
      )
    );
    const st = steps(el, 4);
    el.addEventListener("cracktro:spatial-frame", () => { if (!built) build(); }, { once: true });
    return {
      id: "slide-map-and-timer",
      group: "show",
      notes:
        "What: This deck's live slide map, one row per band, playing the Five-minute tour: G opens the map, T picks a tour, Enter on a tile jumps off it, B returns to the same stop and step, and Ctrl+3 lays the break timer over the deck. D designs a shareable view; the map also holds two collapsed guides, Keyboard and touch and Room mode (start a room, invite phones).\nWhy: Questions pull a talk off its route; the map lets the presenter jump anywhere without losing the tour, and the break timer pauses the room without leaving the slide.\nWhen: Press G mid-talk to jump; press B to resume a tour or view after a detour, X to stay; press Ctrl+3 before a break (5 to 30 minutes, ↑ ↓ adjust, Space pauses, Esc closes).",
      el,
      enter(dir) {
        if (!built) build();
        if (!built) Promise.resolve().then(build);
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
