// The deck is a grid: a live map of this deck; → threads this band and wraps, ↓ skips to the next band and ↑ comes back,
// then ↓ ladders down every band while → would walk every slide
window.CracktroDeck.slide({
  id: "bands-lines-and-columns",
  css: `

    /* The deck is a grid (#bands-lines-and-columns): a live map of this deck; → threads one band, ↓ and ↑ hop between bands, ↓ ladders the deck */
    .ct-blc-body { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 40px; align-items: start; min-height: 0; }
    .ct-blc-map { position: relative; display: grid; gap: 24px; align-content: start; padding: 22px 34px 22px 26px; border-radius: 22px; background: #0d1117d0; border: 1px solid #30363d; }
    .ct-blc-row { z-index: 1; display: grid; grid-template-columns: 280px auto; gap: 28px; align-items: start; }
    .ct-blc-row > span { font: 500 22px/52px var(--mono); color: #8b949e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ct-blc-row.cur > span { color: #f0f6fc; }
    .ct-blc-line { display: flex; gap: 14px; align-items: flex-start; }
    .ct-blc-col { display: grid; gap: 6px; justify-items: center; }
    .ct-blc-c { display: block; width: 52px; height: 52px; border-radius: 10px; background: #30363d; --cr-tween: background .4s, box-shadow .4s, opacity .4s; }
    .ct-blc-c.hd { background: #0d1117; box-shadow: inset 0 0 0 3px #3d444d; }
    .ct-blc-c.kid { width: 34px; height: 34px; border-radius: 7px; }
    .ct-blc-c.me { background: #cae8ff; box-shadow: 0 0 0 5px #79c0ff55; }
    .ct-blc:is([data-step="2"], [data-step="3"]) .ct-blc-c.skip { opacity: .3; }
    .ct-blc[data-step="4"] .ct-blc-c.lad { box-shadow: inset 0 0 0 4px var(--ac); }
    .ct-blc-svg { position: absolute; left: 0; top: 0; z-index: 0; overflow: visible; pointer-events: none; }
    .ct-blc-svg path { fill: none; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
    .ct-blc-svg > g { opacity: var(--ct-blc-tip, 0); }
    .ct-blc-svg .ln { stroke-dasharray: 1; stroke-dashoffset: var(--ct-blc-dash, 1); --cr-tween: stroke-dashoffset .9s cubic-bezier(.4,0,.2,1), opacity .4s; }
    .ct-blc-svg .tip { opacity: var(--ct-blc-tip, 0); --cr-tween: opacity .25s .7s; }
    .ct-blc:not([data-step="0"]) .ct-blc-svg .r,
    .ct-blc:is([data-step="2"], [data-step="3"], [data-step="4"]) .ct-blc-svg .d,
    .ct-blc:is([data-step="3"], [data-step="4"]) .ct-blc-svg .u,
    .ct-blc[data-step="4"] .ct-blc-svg :is(.snake, .lad) { --ct-blc-dash: 0; --ct-blc-tip: 1; }
    .ct-blc-svg .r path { stroke: #e6edf3; }
    .ct-blc-svg :is(.d, .u, .lad) path { stroke: var(--ac); }
    .ct-blc-svg .snake path { stroke: #6e7681; stroke-width: 3; }
    .ct-blc[data-step="2"] .ct-blc-svg .r, .ct-blc[data-step="3"] .ct-blc-svg :is(.r, .d) { opacity: .3; }
    .ct-blc[data-step="4"] .ct-blc-svg :is(.r, .d, .u) { opacity: 0; }
    .ct-blc .cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
    .ct-blc-rail { display: grid; gap: 18px; align-content: start; }
    .ct-blc-legend { display: flex; flex-wrap: wrap; gap: 10px 22px; font: 400 21px/1 var(--mono); color: #8b949e; }
    .ct-blc-legend span { display: inline-flex; gap: 10px; align-items: center; }
    .ct-blc-legend .ct-blc-c { width: 24px; height: 24px; border-radius: 6px; box-shadow: none; }
    .ct-blc-legend .ct-blc-c.hd { box-shadow: inset 0 0 0 2px #3d444d; }
    .ct-blc-legend .ct-blc-c.kid { width: 16px; height: 16px; border-radius: 4px; }
    .ct-blc-k { display: grid; grid-template-columns: 64px 1fr; gap: 18px; align-items: start; padding-top: 16px; border-top: 1px solid #30363d; }
    .ct-blc-k kbd { font-size: 30px; }
    .ct-blc-k p { margin: 0; font-size: 28px; line-height: 1.3; color: #c9d1d9; }
    .ct-blc-k p b { color: #f0f6fc; font-weight: 600; }
    .ct-blc-k small { display: block; margin-top: 6px; font-size: 21px; color: #8b949e; }
    .ct-blc-k.d kbd, .ct-blc-k.u kbd { border-color: var(--ac); color: var(--ac); }
    .ct-blc-peak { display: grid; grid-template-columns: auto 1fr; gap: 6px 18px; align-items: baseline; padding: 20px 26px; border-radius: 18px;
      background: #151b23e0; border: 1px solid color-mix(in srgb, var(--ac) 55%, #30363d); }
    .ct-blc-peak b { font: 700 54px/1 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: var(--ac); white-space: nowrap; }
    .ct-blc-peak b.r { color: #8b949e; }
    .ct-blc-peak span { font-size: 26px; color: #c9d1d9; }
    @media (prefers-reduced-motion: reduce) { .ct-blc-svg :is(.ln, .tip), .ct-blc-c { --cr-tween: none; } }
  `,
  build: ({ h, s, kbd, head, em, at, steps }) => {
    const ID = "bands-lines-and-columns";
    const map = h("div", {
      class: "ct-blc-map",
      role: "img",
      "data-cr-preview": "visual",
      "aria-label": "A live map of this deck: one row per band, a themed header first, one square per slide and small squares for examples below their pattern. The right arrow threads along this band and wraps into the next band's header; the down arrow jumps straight to that header and the up arrow comes back to this slide; the down arrow alone visits every band from the top while the right arrow walks every slide.",
    });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ct-blc-svg");
    svg.setAttribute("aria-hidden", "true");
    const skipN = h("b", {}, "the rest of this band");
    const downN = h("b", {}, "↓"),
      bandN = h("span", {}, "visits every band"),
      rightN = h("b", { class: "r" }, "→"),
      slideN = h("span", {}, "walks every slide");
    let rowsBuilt = false,
      built = false;
    const cells = new Map();
    // a polyline with rounded corners, then an arrowhead at its last point
    const line = (pts, r = 18) =>
      pts
        .map((p, i) => {
          if (!i) return `M${p[0]} ${p[1]}`;
          const a = pts[i - 1],
            b = pts[i + 1];
          if (!b) return `L${p[0]} ${p[1]}`;
          const d1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1,
            d2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1,
            k1 = Math.min(r, d1 / 2) / d1,
            k2 = Math.min(r, d2 / 2) / d2;
          return `L${p[0] - (p[0] - a[0]) * k1} ${p[1] - (p[1] - a[1]) * k1}Q${p[0]} ${p[1]} ${p[0] + (b[0] - p[0]) * k2} ${p[1] + (b[1] - p[1]) * k2}`;
        })
        .join("");
    const tip = ([x, y], [dx, dy]) => {
      const n = Math.hypot(dx, dy) || 1,
        ux = dx / n,
        uy = dy / n;
      return `M${x - 16 * ux + 11 * uy} ${y - 16 * uy - 11 * ux}L${x} ${y}L${x - 16 * ux - 11 * uy} ${y - 16 * uy + 11 * ux}`;
    };
    const arrow = (cls, d, end, dir) => s("g", { class: cls },
      s("path", { class: "ln", pathLength: 1, d }),
      s("path", { class: "tip", d: tip(end, dir) })
    );
    // live: one row per band from the runtime's slide list, examples stacked under their pattern
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck) return;
      const list = deck.list(),
        groups = [...new Set(list.map(s => s.group))],
        mine = list.find(s => s.id === ID)?.group;
      if (!rowsBuilt) {
        rowsBuilt = true;
        map.replaceChildren(
          svg,
          ...groups.map(g => {
            const items = list.filter(s => s.group === g);
            return h(
              "div",
              { class: `ct-blc-row${g === mine ? " cur" : ""}`, "data-g": g },
              h("span", {}, items.find(s => s.header)?.heading || g),
              h(
                "div",
                { class: "ct-blc-line" },
                items
                  .filter(s => !s.parent)
                  .map(s => {
                    const cell = h("i", { class: `ct-blc-c${s.header ? " hd" : ""}${s.id === ID ? " me" : ""}`, title: s.heading });
                    cells.set(s.id, cell);
                    return h(
                      "div",
                      { class: "ct-blc-col" },
                      cell,
                      items
                        .filter(k => k.parent === s.id)
                        .map(k => {
                          const kid = h("i", { class: "ct-blc-c kid", title: k.heading });
                          cells.set(k.id, kid);
                          return kid;
                        })
                    );
                  })
              )
            );
          })
        );
      }
      if (!map.offsetWidth) return; // not laid out yet: measure on a later tick
      built = true;
      /** @type {NodeListOf<HTMLDivElement>} */
      const rowEls = map.querySelectorAll(".ct-blc-row");
      const mains = groups.map(g => list.filter(s => s.group === g && !s.parent)),
        box = el => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, s: el.offsetWidth / 2 }),
        r = groups.indexOf(mine),
        main = list.filter(s => !s.parent);
      svg.setAttribute("width", String(map.offsetWidth));
      svg.setAttribute("height", String(map.offsetHeight));
      svg.setAttribute("viewBox", `0 0 ${map.offsetWidth} ${map.offsetHeight}`);
      const firsts = mains.map(m => box(cells.get(m[0].id)));
      // gap centre below row i, clear of any examples hanging in it
      const gapY = i => (rowEls[i].offsetTop + rowEls[i].offsetHeight + rowEls[i + 1].offsetTop) / 2;
      // the whole deck as → walks it, row by row (peak, faint) and ↓ dropping from each band's first slide (peak, accent)
      const snake = [];
      mains.forEach((m, i) => {
        const a = firsts[i],
          z = box(cells.get(m[m.length - 1].id));
        snake.push([a.x, a.y]);
        if (i < mains.length - 1) snake.push([z.x + z.s + 22, z.y], [z.x + z.s + 22, gapY(i)], [a.x - a.s - 22, gapY(i)], [a.x - a.s - 22, firsts[i + 1].y]);
      });
      const ladder = [];
      for (let i = 0; i + 1 < firsts.length; i++) {
        const a = firsts[i],
          b = firsts[i + 1];
        /** @type {[number, number]} */
        const end = [b.x, b.y - b.s - 6];
        ladder.push(
          s("path", { class: "ln", pathLength: 1, d: `M${a.x} ${a.y + a.s + 6}V${end[1]}` }),
          s("path", { class: "tip", d: tip(end, [0, 1]) })
        );
        cells.get(mains[i + 1][0].id).classList.add("lad");
      }
      cells.get(mains[0][0].id).classList.add("lad");
      const local = [];
      const k = mains[r]?.findIndex(s => s.id === ID) ?? -1;
      if (k >= 0 && r + 1 < mains.length) {
        const me = box(cells.get(ID)),
          z = box(cells.get(mains[r][mains[r].length - 1].id)),
          hd = firsts[r + 1],
          y = gapY(r),
          xr = z.x + z.s + 26,
          xl = hd.x - hd.s - 26,
          meB = me.y + me.s + 8,
          hdT = hd.y - hd.s - 8,
          mid = (meB + hdT) / 2,
          wrapEnd = [hd.x - hd.s - 8, hd.y];
        local.push(
          arrow("r", line([[me.x + me.s + 8, me.y], [xr, me.y], [xr, y], [xl, y], [xl, hd.y], wrapEnd]), wrapEnd, [1, 0]),
          arrow("d", `M${me.x + 6} ${meB}C${me.x + 6} ${mid + 12} ${hd.x + 12} ${mid - 12} ${hd.x + 12} ${hdT}`, [hd.x + 12, hdT], [0, 1]),
          arrow("u", `M${hd.x - 12} ${hdT}C${hd.x - 12} ${mid - 12} ${me.x - 6} ${mid + 12} ${me.x - 6} ${meB}`, [me.x - 6, meB], [0, -1])
        );
        // ↓ skips the rest of this band: its later main-line slides and every example hanging below this band
        const later = mains[r].slice(k + 1);
        later.forEach(s => cells.get(s.id).classList.add("skip"));
        list.filter(s => s.parent && s.group === mine && later.some(l => l.id === s.parent)).forEach(s => cells.get(s.id).classList.add("skip"));
        skipN.textContent = `${later.length} slide${later.length === 1 ? "" : "s"}`;
      }
      svg.replaceChildren(
        s("g", { class: "snake" }, s("path", { class: "ln", pathLength: 1, d: line(snake, 14) })),
        s("g", { class: "lad" }, ladder),
        ...local
      );
      downN.textContent = `↓ ×${groups.length - 1}`;
      bandN.textContent = `visits all ${groups.length} bands`;
      rightN.textContent = `→ ×${main.length - 1}`;
      slideN.textContent = `walks ${main.length - 1} slides to the same place`;
    };
    const el = h(
      "section",
      { class: "slide ct nav ct-blc" },
      head("Navigate · the grid", ["→ reads a band, ↓ ", em("skips"), " to the next"], "This deck, live: one row per band, one square per slide. Press → to move."),
      h(
        "div",
        { class: "ct-blc-body" },
        map,
        h(
          "div",
          { class: "ct-blc-rail" },
          h(
            "div",
            { class: "ct-blc-legend" },
            h("span", {}, h("i", { class: "ct-blc-c me" }), "you are here"),
            h("span", {}, h("i", { class: "ct-blc-c hd" }), "band header"),
            h("span", {}, h("i", { class: "ct-blc-c" }), "slide"),
            h("span", {}, h("i", { class: "ct-blc-c kid" }), "example")
          ),
          at(1, h("div", { class: "ct-blc-k r" }, kbd("→"), h("p", {}, "Reads on, square by square, then wraps into the next band"))),
          at(2, h("div", { class: "ct-blc-k d" }, kbd("↓"), h("p", {}, "Jumps to the next band's header, skipping ", skipN, h("small", {}, "PgDn always jumps; in a column, ↓ walks its examples first")))),
          at(3, h("div", { class: "ct-blc-k u" }, kbd("↑"), h("p", {}, "Comes back up to the same spot"))),
          at(4, h("div", { class: "ct-blc-peak" }, downN, bandN, rightN, slideN))
        )
      )
    );
    const st = steps(el, 4);
    el.addEventListener("cracktro:spatial-frame", () => { if (!built) build(); }, { once: true });
    return {
      id: "bands-lines-and-columns",
      group: "move",
      notes:
        "What: A live map of this deck, drawn from the runtime's own slide list: one row per band with its themed header first, one square per slide and small squares for examples. The steps trace → from here, then ↓ and ↑, then ↓ down every band from the top.\nWhy: The deck is a grid, so the arrows move two ways: → reads every slide and wraps into the next band, ↓ skips to the next band's header and ↑ comes back to the same spot. A few ↓ presses visit every band; → walks every slide.\nWhen: Press ↓ or PgDn to skip a band you don't need and ↑ to return; plan each band as one story the room can skip as a whole.",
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
