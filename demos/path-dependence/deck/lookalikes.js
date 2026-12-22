window.CracktroDeck.slide({
  id: "lookalikes",
  scope: true,
  css: `
    .la-root .pd-stage { display: grid; grid-template-columns: 440px 1fr; gap: 22px; }
    .la-ref { display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto auto; gap: 8px; padding: 14px 18px; border-radius: 16px;
      background: var(--pd-panel); border: 2px solid var(--pd-path); min-height: 0; }
    .la-ref h3 { margin: 0; font: 800 32px/1 var(--display); color: var(--pd-path); }
    .la-ref svg { width: 100%; height: 100%; min-height: 0; display: block; }
    .la-tells { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; align-content: start; font-size: 21px; line-height: 1.2; }
    .la-tells li { display: grid; grid-template-columns: 36px 1fr; gap: 8px; align-items: center; padding: 4px 8px; border-radius: 10px;
      border: 2px solid transparent; transition: border-color .4s ease, background-color .4s ease; }
    .la-tells b { color: var(--pd-ink); }
    .la-tells span:last-child { color: var(--pd-muted); }
    .la-num { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--pd-path); color: var(--pd-bg); font: 800 19px/1 var(--mono); }
    .la-root[data-step="1"] .la-tells [data-tell="1"], .la-root[data-step="2"] .la-tells [data-tell="2"], .la-root[data-step="3"] .la-tells [data-tell="3"] {
      border-color: var(--pd-lock); background: color-mix(in srgb, var(--pd-lock) 14%, transparent); }
    .la-key { display: flex; gap: 22px; white-space: nowrap; font: 600 16px/1 var(--mono); color: var(--pd-muted); }
    .la-key i { display: inline-block; width: 30px; height: 0; vertical-align: 5px; margin-right: 6px; border-top: 4px solid var(--pd-blue); }
    .la-key i.la-g { border-top: 4px dashed var(--pd-path); }
    .la-def { margin: 0; font: italic 400 18px/1.3 var(--sans); color: var(--pd-muted); border-top: 2px solid var(--pd-rule); padding-top: 8px; }
    .la-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(3, 1fr); gap: 12px 16px; min-height: 0; }
    .la-cell { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 2px; padding: 8px 12px 6px; border-radius: 14px;
      background: var(--pd-panel); border: 2px solid var(--pd-rule); min-height: 0; transition: border-color .4s ease; }
    .la-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .la-cell h4 { margin: 0; font: 750 24px/1.1 var(--sans); white-space: nowrap; }
    .la-cell svg { width: 100%; height: 100%; min-height: 0; display: block; }
    .la-chip { font: 750 15px/1 var(--mono); letter-spacing: .05em; text-transform: uppercase; border-radius: 6px; padding: 5px 7px; white-space: nowrap; }
    .la-ask { color: var(--pd-muted); border: 2px dashed var(--pd-rule); }
    .la-stamp { color: var(--pd-lock); border: 2px solid var(--pd-lock); }
    .la-cell:not([data-shown]) .la-stamp, .la-cell[data-shown] .la-ask { display: none; }
    .la-cell[data-shown] { border-color: color-mix(in srgb, var(--pd-lock) 60%, var(--pd-rule)); }
    .la-cell:not([data-shown]) .la-reveal { visibility: hidden; }
    .la-axis { fill: none; stroke: var(--pd-rule); stroke-width: 2; }
    .la-look { fill: none; stroke: var(--pd-blue); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
    .la-ghost { fill: none; stroke: var(--pd-path); stroke-width: 4; stroke-dasharray: .03 .02; stroke-linecap: round; }
    .la-path { fill: none; stroke: var(--pd-path); stroke-width: 5; stroke-linecap: round; }
    .la-ring { fill: none; stroke: var(--pd-lock); stroke-width: 4; }
    .la-ineff { fill: var(--pd-lock); opacity: .2; }
    .la-lbl { fill: var(--pd-muted); font: 600 16px/1 var(--mono); }
    .la-lbl.la-b { fill: var(--pd-blue); }
    .la-lbl.la-r { fill: var(--pd-lock); }
    .la-ref .la-lbl { font-size: 20px; }
    .la-root.active .la-ref .la-draw { stroke-dasharray: 1; animation: la-draw 2.4s cubic-bezier(.3,.1,.3,1) both; }
    .la-root.active .la-cell[data-now] .la-ghost-g { animation: la-trace 1.6s ease-in-out both; }
    .la-root.active .la-cell[data-now] .la-ring { stroke-dasharray: 1; animation: la-draw .7s ease 1.5s both; }
    .la-root.active .la-cell[data-now] .la-rlbl { animation: la-in .4s ease 2s both; }
    .la-root.active .la-cell[data-now] .la-stamp { animation: la-slam .45s cubic-bezier(.2,1.6,.4,1) 1.9s both; }
    @keyframes la-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes la-trace { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
    @keyframes la-slam { from { transform: scale(2.2) rotate(-8deg); opacity: 0; } to { transform: none; opacity: 1; } }
    @keyframes la-in { from { opacity: 0; } }
    html.motion-off .la-root *, .la-root.cr-still * { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; }
    @media (prefers-reduced-motion: reduce) { .la-root * { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; } }
  `,
  build({ h, s, stepper, uid, url, frame }) {
    const lbl = (x, y, t, cls = "", a = "start") => s("text", { x, y, class: `la-lbl ${cls}`, "text-anchor": a }, t);
    const GHOST = "M14 112 H92 C150 110 186 92 214 62 S262 18 294 12";
    const LOOP = "M200 82 a13 13 0 1 1 16 8";
    const minis = {
      imprint: { d: "M14 34 H294", dot: [14, 34], note: [30, 22, "fixed at founding"], ring: [54, 74, 46, 48], why: [102, 128, "no open phase"] },
      escalate: { d: "M14 108 C90 96 190 62 294 22", band: true, note: [24, 22, "failing from day 1"], ring: [54, 104, 46, 22], why: [104, 128, "no early success"] },
      sunk: { d: "M14 112 H92 V66 H294", note: [100, 58, "one-off step"], ring: [252, 38, 48, 34], why: [196, 128, "plateaus, no avalanche"] },
      inertia: { d: "M14 108 L294 54", note: [22, 82, "steady, by design"], ring: [256, 30, 44, 28], why: [128, 22, "never accelerates", "end"] },
      reactive: { d: "M14 112 L62 74 L110 108 L158 70 L206 106 L254 72 L294 102", note: [20, 60, "A→B→C, resets"], ring: [208, 78, 34, 30], why: [250, 128, "no loop", "middle"] },
      institution: { d: "M14 112 C50 56 140 44 294 42", sediment: true, note: [294, 30, "taken for granted", "end"], ring: [208, 78, 34, 30], why: [250, 128, "no reinforcing loop", "middle"] },
    };
    const mini = (kind, name) => {
      const M = minis[kind], [rx, ry, rw, rh] = M.ring;
      return s("svg", { viewBox: "0 0 300 134", preserveAspectRatio: "xMidYMid meet", role: "img",
        "aria-label": `${name}: its persistence curve in blue; after the reveal the path's ghost curve in dashed amber is traced over it and a coral ring marks where they part: ${M.why[2]}.` },
        M.band ? s("rect", { class: "la-ineff", x: 15, y: 4, width: 280, height: 112 }) : null,
        ...(M.sediment ? [0, 1, 2].map(k => s("rect", { x: 15, y: 96 - k * 14, width: 278, height: 12, rx: 3, fill: "var(--pd-imprint)", opacity: .22 + k * .1 })) : []),
        s("path", { class: "la-axis", d: "M14 4 V116 H296" }),
        s("path", { class: "la-look", d: M.d }),
        M.dot ? s("circle", { cx: M.dot[0], cy: M.dot[1], r: 7, fill: "var(--pd-blue)" }) : null,
        lbl(M.note[0], M.note[1], M.note[2], "la-b", M.note[3]),
        s("g", { class: "la-reveal" },
          s("g", { class: "la-ghost-g" }, s("path", { class: "la-ghost", pathLength: 1, d: GHOST }), s("path", { class: "la-ghost", pathLength: 1, d: LOOP })),
          s("ellipse", { class: "la-ring", pathLength: 1, cx: rx, cy: ry, rx: rw, ry: rh }),
          s("g", { class: "la-rlbl" }, lbl(M.why[0], M.why[1], M.why[2], "la-r", M.why[3]))));
    };
    const suspects = [
      { kind: "imprint", tell: 1, name: "Imprinting" },
      { kind: "escalate", tell: 1, name: "Escalating commitment" },
      { kind: "sunk", tell: 2, name: "Sunk cost" },
      { kind: "inertia", tell: 2, name: "Structural inertia" },
      { kind: "reactive", tell: 3, name: "Reactive sequence" },
      { kind: "institution", tell: 3, name: "Institutionalizing" },
    ];
    const stampText = ["", "No open start", "No escalation", "No loop"];
    const cells = suspects.map(S => {
      const svg = mini(S.kind, S.name);
      return h("div", { class: "la-cell", "data-tell": S.tell },
        h("div", { class: "la-head" }, h("h4", {}, S.name),
          h("span", { class: "la-chip la-ask" }, "tell ?"),
          h("span", { class: "la-chip la-stamp" }, `✗ ${S.tell} ${stampText[S.tell]}`)),
        svg);
    });
    const ref = h("div", { class: "la-ref" },
      h("h3", {}, "Path dependence"),
      s("svg", { viewBox: "0 0 540 250", role: "img", "aria-label": "Reference curve: several open options early, one gets an accidental lead at a critical juncture, a feedback loop makes leaving ever harder, and only late does the path become inefficient." },
        s("defs", {}, s("marker", { id: uid("ltip"), viewBox: "0 0 10 10", refX: 6, refY: 5, markerWidth: 14, markerHeight: 14, orient: "auto", markerUnits: "userSpaceOnUse" },
          s("path", { d: "M0 0 L10 5 L0 10 Z", fill: "var(--pd-path)" }))),
        s("rect", { class: "la-ineff", x: 452, y: 6, width: 84, height: 210 }),
        s("path", { class: "la-axis", d: "M28 6 V216 H536" }),
        lbl(36, 242, "time →"), s("text", { x: 16, y: 112, class: "la-lbl", transform: "rotate(-90 16 112)", "text-anchor": "middle" }, "hard to leave →"),
        ...[["M32 196 C70 186 100 204 150 194", .9], ["M32 204 C80 212 110 190 150 200", .7], ["M32 190 C60 200 110 184 150 204", .6]].map(([d, o]) =>
          s("path", { d, fill: "none", stroke: "var(--pd-option)", "stroke-width": 3, "stroke-dasharray": "6 6", opacity: o })),
        s("circle", { cx: 150, cy: 196, r: 8, fill: "var(--pd-path)" }),
        s("path", { class: "la-path la-draw", pathLength: 1, d: "M150 196 C250 192 320 160 370 110 S460 22 532 12" }),
        s("path", { d: "M262 192 a24 24 0 1 1 28 12", fill: "none", stroke: "var(--pd-path)", "stroke-width": 3, "marker-end": url("ltip") }),
        s("text", { x: 532, y: 36, class: "la-lbl", "text-anchor": "end", style: "font-size:16px" }, "late"), s("text", { x: 532, y: 56, class: "la-lbl", "text-anchor": "end", style: "font-size:16px" }, "inefficient"),
        ...[[86, 168, 1], [250, 132, 3], [404, 134, 2]].map(([x, y, n]) => s("g", {},
          s("circle", { cx: x, cy: y, r: 16, fill: "var(--pd-path)" }),
          s("text", { x, y: y + 6, "text-anchor": "middle", fill: "var(--pd-bg)", style: "font: 800 18px var(--mono)" }, String(n))))),
      h("ol", { class: "la-tells" },
        h("li", { "data-tell": 1 }, h("span", { class: "la-num" }, "1"), h("span", {}, h("b", {}, "Open start: "), "accidental lead, success first")),
        h("li", { "data-tell": 2 }, h("span", { class: "la-num" }, "2"), h("span", {}, h("b", {}, "Escalation: "), "ever harder to leave")),
        h("li", { "data-tell": 3 }, h("span", { class: "la-num" }, "3"), h("span", {}, h("b", {}, "Loop: "), "one pattern feeds itself"))),
      h("div", { class: "la-key" }, h("span", {}, h("i", {}), "look-alike"), h("span", {}, h("i", { class: "la-g" }), "the path, traced")),
      h("p", { class: "la-def" }, "“A rigidified, potentially inefficient action pattern built up by … positive feedback processes.” PDF p. 8"));
    const el = frame("Look-alikes · PDF pp. 8–10", "Sticky isn’t path dependent: each skips a tell",
      "Six concepts also explain persistence. Trace the path over each and see where they part.",
      [ref, h("div", { class: "la-grid" }, cells)],
      h("span", {}, "Sydow, Schreyögg & Koch (2009) · PDF pp. 8–10 · sketches are schematic, not data"));
    el.classList.add("la-root");
    const describe = [
      "Tell 1, open start: the path is traced over imprinting, which is fixed high from founding, and escalating commitment, which is failing from day one; both lack the open, successful start.",
      "Tell 2, escalation: over sunk cost the path keeps climbing past a one-off plateau; over structural inertia it accelerates away from a steady, intended line. Neither escalates.",
      "Tell 3, loop: reactive sequences zigzag and reset, and institutionalizing levels off; the path's feedback loop has no counterpart in either.",
    ];
    return {
      el, group: "loops",
      notes: "What: Six concepts that also explain persistence (imprinting, escalating commitment, sunk cost, inertia, reactive sequences, institutionalizing) each lack one tell of a path.\nWhy: Calling every sticky thing path dependence empties the term; the tells keep it testable.\nWhen: Let the room guess each row's missing tell before Next traces the path over it.",
      ...stepper(3, {
        el,
        describe,
        onStep(i) {
          cells.forEach((c, k) => {
            const t = suspects[k].tell;
            if (t <= i) c.dataset.shown = ""; else delete c.dataset.shown;
            if (t === i) c.dataset.now = ""; else delete c.dataset.now;
          });
        },
      }),
    };
  },
});
