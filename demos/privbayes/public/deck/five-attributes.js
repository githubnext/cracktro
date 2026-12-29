window.CracktroDeck.slide({
  id: "five-attributes",
  scope: true,
  css: `
    .fa-art { width:100%; height:566px; }
    .fa-art > svg { display:block; width:100%; height:100%; overflow:visible; }
    .fa-joint { fill:#e4e1d6; stroke:var(--ink); stroke-width:3; }
    .fa-jgrid { stroke:#cfcabb; stroke-width:1.2; }
    .fa-edge { fill:none; stroke:var(--rule); stroke-width:3.5; }
    .fa-hot { fill:none; stroke:var(--blue); stroke-width:5; stroke-dasharray:var(--len); stroke-dashoffset:var(--len);
      transition:stroke-dashoffset 900ms cubic-bezier(.3,.1,.2,1) 200ms; }
    .fa-hot[data-on] { stroke-dashoffset:0; }
    .fa-table { transform:scale(0); transition:transform 1000ms cubic-bezier(.2,.8,.2,1.05); }
    .fa-table[data-on] { transform:scale(1); }
    .fa-table rect { fill:var(--blue); }
    .fa-tgrid { stroke:white; stroke-opacity:.42; stroke-width:1; }
    .fa-fade { opacity:0; transition:opacity 450ms ease 300ms; }
    .fa-fade[data-on] { opacity:1; }
    .fa-total { transform:scale(0); transition:transform 1000ms cubic-bezier(.2,.8,.2,1) 150ms; }
    .fa-total[data-on] { transform:scale(1); }
    .fa-total rect { fill:var(--blue); }
  `,
  build({ h, s, svgLabel, stepper, frame, mathButton, uid, url, paperUrl }) {
    const V = 20;
    const order = ["age", "education", "workclass", "title", "income"];
    const parents = {
      age: [], education: ["age"], workclass: ["age"], title: ["age", "education", "workclass"], income: ["workclass", "title"],
    };
    const sup = ["", "¹", "²", "³", "⁴", "⁵"];
    const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const cells = Object.fromEntries(order.map(n => [n, V ** (1 + parents[n].length)]));
    const joint = V ** order.length;
    const total = order.reduce((sum, n) => sum + cells[n], 0);
    const J = { x: 16, y: 16, w: 520 };
    const perPx = joint / (J.w * J.w);
    const side = n => Math.sqrt(n / perPx);
    const share = (100 * total / joint).toFixed(1);
    const fewer = (joint / total).toFixed(2);
    const titleShare = Math.round(100 * cells.title / total);
    const perCellGain = joint / cells.title;

    const pos = { age: [730, 300], education: [960, 140], workclass: [960, 430], title: [1240, 270], income: [1500, 430] };
    const half = n => side(n === "title" || n === "income" ? cells[n] : 0) / 2;

    const name = svgLabel({ fill: "var(--ink)", "font-size": 26, "font-weight": 740, "text-anchor": "middle" });
    const count = svgLabel({ fill: "var(--blue)", "font-size": 20, "font-weight": 700, "text-anchor": "middle", "font-family": "var(--mono)" });
    const big = svgLabel({ fill: "var(--ink)", "font-size": 30, "font-weight": 740, "text-anchor": "middle" });
    const mono = svgLabel({ fill: "var(--ink)", "font-size": 22, "font-weight": 700, "text-anchor": "middle", "font-family": "var(--mono)" });
    const blue = svgLabel({ fill: "var(--blue)", "font-size": 24, "font-weight": 760 });
    const blueMono = svgLabel({ fill: "var(--blue)", "font-size": 20, "font-weight": 700, "font-family": "var(--mono)" });
    const callBig = svgLabel({ fill: "var(--blue)", "font-size": 64, "font-weight": 800 });
    const callSmall = svgLabel({ fill: "var(--ink)", "font-size": 22, "font-weight": 700 });

    const marker = s("marker", { id: uid("arrow"), viewBox: "0 0 12 12", refX: 11, refY: 6, markerWidth: 13, markerHeight: 13,
      markerUnits: "userSpaceOnUse", orient: "auto" }, s("path", { d: "M0 0 L12 6 L0 12 Z", fill: "var(--muted)" }));

    // Joint table: grey block, 20×20 grid; each grid square is 8,000 cells.
    const step = J.w / 20;
    const jGrid = [];
    for (let i = 1; i < 20; i++) {
      jGrid.push(s("line", { class: "fa-jgrid", x1: J.x + i * step, y1: J.y, x2: J.x + i * step, y2: J.y + J.w }));
      jGrid.push(s("line", { class: "fa-jgrid", x1: J.x, y1: J.y + i * step, x2: J.x + J.w, y2: J.y + i * step }));
    }
    const jointG = s("g", {},
      s("rect", { class: "fa-joint", x: J.x, y: J.y, width: J.w, height: J.w }), jGrid,
      s("rect", { x: J.x, y: J.y, width: J.w, height: J.w, fill: "none", stroke: "var(--ink)", "stroke-width": 3 }),
      s("rect", { x: J.x + 110, y: J.y + J.w - 108, width: J.w - 220, height: 84, fill: "#e4e1d6" }),
      big(J.x + J.w / 2, J.y + J.w - 70, "one joint table"),
      mono(J.x + J.w / 2, J.y + J.w - 36, `20${sup[5]} = ${fmt(joint)} cells`));

    // All five tables packed together, flown into the joint table's corner at the last step.
    const tw = side(total), T = { x: J.x + 16, y: J.y + 16 };
    const totalG = s("g", { class: "fa-total cr-motion", "data-cr-chart-mark": "", style: `transform-origin:${T.x}px ${T.y}px` },
      s("rect", { x: T.x, y: T.y, width: tw, height: tw }));
    const totalLabel = s("g", { class: "fa-fade" },
      s("rect", { x: T.x + tw + 8, y: T.y + 2, width: 300, height: 66, fill: "#e4e1d6" }),
      blue(T.x + tw + 16, T.y + 28, "all five node tables"),
      blueMono(T.x + tw + 16, T.y + 58, `${fmt(total)} · ${share}%`));

    const clip = (from, to) => {
      const [x1, y1] = pos[from], [x2, y2] = pos[to];
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const boxT = r => Math.min(r / Math.abs(dx || 1e-9), r / Math.abs(dy || 1e-9));
      const t1 = half(from) ? boxT(half(from) + 8) : 18 / L;
      const t2 = half(to) ? boxT(half(to) + 10) : 20 / L;
      return [x1 + dx * t1, y1 + dy * t1, x2 - dx * t2, y2 - dy * t2];
    };
    const path = ([a, b, c, d]) => `M${a.toFixed(1)} ${b.toFixed(1)} L${c.toFixed(1)} ${d.toFixed(1)}`;
    const edges = order.flatMap(c => parents[c].map(p => s("path", { d: path(clip(p, c)), class: "fa-edge", "marker-end": url("arrow") })));
    const hot = parents.title.map(p => {
      const seg = clip(p, "title");
      const len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]).toFixed(1);
      return s("path", { d: path(seg), class: "fa-hot cr-motion", "data-cr-chart-mark": "", style: `--len:${len}` });
    });

    // Each node IS its table, area-scaled.
    const tables = order.map(n => {
      const [x, y] = pos[n], w = side(cells[n]);
      const kids = [s("rect", { x: x - w / 2, y: y - w / 2, width: w, height: w })];
      if (n === "title") {
        for (let i = 1; i < 20; i++) {
          const o = i * w / 20;
          kids.push(s("line", { class: "fa-tgrid", x1: x - w / 2 + o, y1: y - w / 2, x2: x - w / 2 + o, y2: y + w / 2 }));
          kids.push(s("line", { class: "fa-tgrid", x1: x - w / 2, y1: y - w / 2 + o, x2: x + w / 2, y2: y - w / 2 + o }));
        }
      }
      return s("g", { class: "fa-table cr-motion", "data-cr-chart-mark": "", style: `transform-origin:${x}px ${y}px` }, kids);
    });
    const cnt = n => `20${sup[1 + parents[n].length]} = ${fmt(cells[n])}`;
    const counts = [];
    const lab = (n, nx, ny, cx, cy, anchor) => {
      const c = count(cx, cy, cnt(n));
      c.classList.add("fa-fade");
      if (anchor) c.setAttribute("text-anchor", anchor);
      counts.push(c);
      const t = name(nx, ny, n);
      if (anchor) t.setAttribute("text-anchor", anchor);
      return [t, c];
    };
    const [ax, ay] = pos.age, [ex, ey] = pos.education, [wx, wy] = pos.workclass, [tx, ty] = pos.title, [ix, iy] = pos.income;
    const ht = half("title");
    const labels = [
      lab("age", ax - 22, ay + 2, ax - 22, ay + 28, "end"),
      lab("education", ex, ey - 44, ex, ey - 18),
      lab("workclass", wx, wy + 46, wx, wy + 72),
      lab("title", tx, ty - ht - 38, tx, ty - ht - 12),
      lab("income", ix, iy + half("income") + 36, ix, iy + half("income") + 62),
    ];
    const dots = ["age", "education", "workclass"].map(n => s("circle", { cx: pos[n][0], cy: pos[n][1], r: 3, fill: "var(--ink)", class: "fa-dot" }));

    const callout = s("g", { class: "fa-fade" },
      callBig(tx + ht + 22, ty + 10, `${titleShare}%`),
      callSmall(tx + ht + 24, ty + 42, "of the network's cells"));
    const privacy = s("g", { class: "fa-fade" },
      s("text", { x: 640, y: 548, fill: "var(--ink)", "font-size": 25, "font-weight": 720 },
        "Same rows, fewer cells → every table holds ",
        s("tspan", { fill: "var(--blue)" }, `≥${perCellGain}× more rows per cell`)));

    const description = s("desc", { id: uid("desc") });
    const svg = s("svg", { viewBox: "0 0 1656 566", role: "img", "aria-labelledby": uid("title"), "aria-describedby": uid("desc"),
      "data-cr-preview": "visual" },
      s("title", { id: uid("title") }, "Network N1 drawn with each node as its own conditional table to area scale, beside the joint table at the same scale"),
      description, s("defs", {}, marker),
      s("g", { "data-cr-chart": "" }, jointG, totalG, totalLabel, edges, hot, dots, tables, labels, callout, privacy));
    const art = h("figure", { class: "fa-art" }, svg);

    const descs = [
      `One joint table over all five attributes: 20⁵ = ${fmt(joint)} cells. The network's nodes wait as bare points.`,
      "Each node grows into its own table over itself and its parents, to the same area scale: title, with three parents, is the giant; the rest are specks.",
      `Title is ${titleShare}% of the network's ${fmt(total)} cells; all five fill ${share}% of the joint table, so every table holds at least ${perCellGain}× more rows per cell.`,
    ];
    function paint(st) {
      tables.forEach(g => g.toggleAttribute("data-on", st > 0));
      counts.forEach(c => c.toggleAttribute("data-on", st > 0));
      [totalG, totalLabel, callout, privacy, ...hot].forEach(e => e.toggleAttribute("data-on", st === 2));
      description.textContent = descs[st];
    }
    paint(0);

    const math = mathButton("Counting the cells", () => [
      { text: "Illustrative sizes. The paper gives no domain sizes for network N1; this slide borrows its §1 assumption that every attribute takes 20 values (PDF p. 1)." },
      { text: "The joint table has one cell per combination of the five attributes.", math: `20⁵ = ${fmt(joint)}` },
      { text: "Equation 4 (PDF p. 4, §2.2) replaces it with one conditional table per attribute-parent pair of Table 1 (PDF p. 3). A table for X given parents Π has 20^(1+|Π|) cells.",
        math: "Pr_N[A] = Pr[age] · Pr[education | age] · Pr[workclass | age] · Pr[title | age, education, workclass] · Pr[income | workclass, title]" },
      { text: "Cell counts, in that order:", math: `20 + 400 + 400 + 160,000 + 8,000 = ${fmt(total)}` },
      { text: `Share of the joint table: ${fmt(total)} / ${fmt(joint)} = ${share}%, so ${fmt(joint)} / ${fmt(total)} ≈ ${fewer}× fewer cells in total. Title's table (degree k = 3, 20^(k+1) = 160,000 cells) is ${titleShare}% of the five.` },
      { text: `Rows per cell. Every table counts all n rows. The joint table spreads them over ${fmt(joint)} cells; the biggest node table over 160,000, so even it averages ${fmt(joint)} / 160,000 = ${perCellGain}× more rows per cell, and the smaller tables more still. Noise of a fixed scale per cell is then smaller relative to each count (the §1 motivation).` },
      { text: "Area scale: the joint block is 520 px on a side, about 11.8 cells per px². Title is about 116 px, income 26 px, education and workclass under 6 px, age about 1 px." },
      { text: "Why the product is allowed: each attribute is assumed independent of its non-descendants given its parents. Where that holds, the product equals the joint distribution; otherwise it approximates it." },
    ]);

    const el = frame("Model / Bayesian network",
      "One node with three parents costs 95% of the network",
      "Each node stores a table over itself and its parents. All squares share one area scale.",
      art, [math, h("span", { class: "pb-tag" }, "ILLUSTRATIVE · 20 VALUES PER ATTRIBUTE (PAPER'S §1)"),
        h("a", { class: "pb-source", href: paperUrl(3) }, "SIGMOD 2014 · PDF pp. 3–4 · Fig. 1, Table 1, Eq. 4")]);

    return {
      group: "model", el, stepNav: true,
      notes: "Illustrative sizes: the paper's network N1 with its §1 assumption of 20 values per attribute; the paper gives no domain sizes for N1.\nWhat: Each node of N1 drawn as its own conditional table, area-scaled, beside the 3,200,000-cell joint table: title (160,000 cells) is 95% of the network's 168,820 cells, which fill 5.3% of the joint table.\nWhy: Conditional independence lets PrivBayes keep a few low-dimensional tables; the node with the most parents (degree k) dominates the cost, and fewer cells mean at least 20× more rows per cell.\nWhen: Show the joint block, grow each node into its table, then pack all five into the block's corner and light title's three parent edges.",
      ...stepper(2, { el, describe: descs.slice(1), onStep: paint }),
    };
  },
});
