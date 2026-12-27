window.CracktroDeck.slide({
  id: "no-loop-no-path",
  scope: true,
  css: `
    .pd-nl .nl-stage { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 14px; height: 100%; }
    .pd-nl .nl-art { display: block; width: 100%; height: 100%; min-height: 0; overflow: visible; }
    .pd-nl .nl-art text { fill: var(--pd-ink); }
    .pd-nl .nl-art .nl-m { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .pd-nl .nl-art .mut { fill: var(--pd-muted); }
    .pd-nl .nl-art .opt { fill: var(--pd-option); }
    .pd-nl .nl-art .amb { fill: var(--pd-path); }
    .pd-nl .nl-art .lck { fill: var(--pd-lock); }
    .pd-nl .nl-art .blu { fill: var(--pd-blue); }
    .pd-nl .pd-lead { max-width: none; }
    .pd-nl .nl-region { --cr-tween: opacity .7s ease; }
    .pd-nl .nl-p1, .pd-nl .nl-p2 { opacity: .3; }
    .pd-nl[data-beat="1"] .nl-p2 { opacity: .75; }
    .pd-nl .nl-head { --cr-tween: transform 1.2s cubic-bezier(.65,0,.25,1); transform: translateX(1150px); }
    .pd-nl[data-beat="1"] .nl-head, .pd-nl[data-beat="2"] .nl-head, .pd-nl[data-beat="3"] .nl-head, .pd-nl[data-beat="4"] .nl-head { transform: translateX(922px); }
    .pd-nl .nl-head { --cr-tween: transform 1.2s cubic-bezier(.65,0,.25,1), opacity .5s ease; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-head { opacity: 0; }
    .pd-nl .nl-stop { opacity: 0; --cr-tween: opacity .5s ease; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-stop { opacity: 1; }
    .pd-nl .nl-trail { stroke-dasharray: 1 1; stroke-dashoffset: 0; --cr-tween: stroke-dashoffset 1.2s cubic-bezier(.65,0,.25,1), opacity .7s ease; }
    .pd-nl.active[data-beat="0"] .nl-trail { animation: nl-draw 1.4s ease .2s both paused; }
    @keyframes nl-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    .pd-nl[data-beat="1"] .nl-trail { stroke-dashoffset: var(--rw); opacity: .5; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-trail { stroke-dashoffset: var(--rw); opacity: 0; }
    .pd-nl .nl-ring { transform-box: view-box; transform-origin: 800px 250px; transform: scale(.3);
      --cr-tween: transform 1s cubic-bezier(.3,1.3,.5,1) .5s, opacity .6s ease; }
    .pd-nl[data-beat="1"] .nl-ring, .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-ring { transform: none; }
    .pd-nl .nl-ring .nl-in { opacity: 0; --cr-tween: opacity .5s ease .9s; }
    .pd-nl[data-beat="1"] .nl-ring .nl-in { opacity: 1; }
    .pd-nl .nl-spin { transform-box: view-box; transform-origin: 800px 250px; }
    .pd-nl.active .nl-spin { animation: nl-spin 6s linear infinite paused; }
    @keyframes nl-spin { to { transform: rotate(360deg); } }
    .pd-nl .nl-arcs { transform-box: view-box; transform-origin: 800px 250px; --cr-tween: opacity 1s ease .2s, transform 1.2s cubic-bezier(.5,0,.3,1); }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-arcs { opacity: 0; transform: rotate(-240deg) scale(.6); }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-spin { animation: none; }
    .pd-nl .nl-empty, .pd-nl .nl-reject { opacity: 0; --cr-tween: opacity .6s ease .9s; }
    .pd-nl .nl-empty .nl-dash { transform-box: view-box; transform-origin: 800px 250px; transform: rotate(90deg) scale(.7); --cr-tween: transform 1s cubic-bezier(.2,.8,.25,1) .9s; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-empty .nl-dash { transform: none; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-ring .nl-in { --cr-tween: opacity .3s ease; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-empty, .pd-nl:is([data-beat="3"], [data-beat="4"]) .nl-reject { opacity: 1; }
    .pd-nl .nl-reject { transform-box: fill-box; transform-origin: center; transform: translateY(-60px) rotate(-3deg) scale(1.3);
      --cr-tween: opacity .3s ease .3s, transform .55s cubic-bezier(.3,1.5,.5,1) .3s; }
    .pd-nl:is([data-beat="3"], [data-beat="4"]) .nl-reject { transform: rotate(-3deg); }
    .pd-nl .nl-ghost { opacity: 0; --cr-tween: opacity .8s ease .6s; }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .nl-ghost { opacity: .4; }
    .pd-nl .nl-forks { opacity: 0; --cr-tween: opacity .3s ease; }
    .pd-nl[data-beat="4"] .nl-forks { opacity: 1; --cr-tween: opacity .6s ease .2s; }
    .pd-nl .nl-st { opacity: 0; --cr-tween: opacity .15s ease; }
    .pd-nl .nl-cp { --cr-tween: opacity .6s ease; }
    .pd-nl[data-beat="0"] :is(.s0), .pd-nl[data-beat="1"] :is(.s1), .pd-nl[data-beat="2"] :is(.s2), .pd-nl[data-beat="3"] .s3, .pd-nl[data-beat="4"] .s4 { opacity: 1; --cr-tween: opacity .4s ease .3s; }
    .pd-nl .nl-cp .box { --cr-tween: stroke .5s ease; }
    .pd-nl[data-beat="1"] .cp2 .box { stroke: var(--pd-blue); }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .cp2 .box { stroke: var(--pd-lock); }
    .pd-nl:is([data-beat="2"], [data-beat="3"], [data-beat="4"]) .cp3 text { opacity: .5; }
    .pd-nl[data-beat="4"] .nl-reject { opacity: 0; }
    .pd-nl .nl-stop { --cr-tween: opacity .5s ease; }
    .pd-nl[data-beat="4"] .nl-stop { opacity: 0; }
    .pd-nl .nl-verdict { position: relative; min-height: 96px; border-left: 8px solid var(--pd-path);
      background: var(--pd-panel); border-radius: 0 14px 14px 0; padding: 14px 28px; box-sizing: border-box; overflow: hidden; }
    .pd-nl .nl-verdict > p { display: none; font: 500 30px/1.3 var(--sans); max-width: none; }
    .pd-nl .nl-verdict b { color: var(--pd-path); font: 750 24px/1 var(--mono); letter-spacing: .05em; margin-right: 14px; }
    .pd-nl:is([data-beat="3"], [data-beat="4"]) .nl-verdict { border-left-color: var(--pd-lock); }
    .pd-nl[data-beat="0"] .nl-v0, .pd-nl[data-beat="1"] .nl-v1, .pd-nl[data-beat="2"] .nl-v2, .pd-nl[data-beat="3"] .nl-v3, .pd-nl[data-beat="4"] .nl-v4 {
      display: block; animation: nl-in .6s cubic-bezier(.2,.8,.25,1) both paused; }
    @keyframes nl-in { from { transform: translateY(46px); opacity: 0; } to { transform: none; opacity: 1; } }
    .pd-nl.cr-still *, html.motion-off .pd-nl * { animation: none !important; --cr-tween: none !important; }
    @media (prefers-reduced-motion: reduce) { .pd-nl * { animation: none !important; --cr-tween: none !important; } }
  `,
  build({ preview, hbib, h, s, stepper, uid, url, frame }) {
    let seed = 20090401;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const smooth = (pts) => {
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
      }
      return d;
    };
    const star = (x, y, r, color, w = 3, extra = {}) => s("path", {
      d: [0, 60, 120].map(a => {
        const dx = r * Math.cos(a * Math.PI / 180), dy = r * Math.sin(a * Math.PI / 180);
        return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
      }).join(" "),
      stroke: color, "stroke-width": w, "stroke-linecap": "round", fill: "none", ...extra,
    });
    const t = (x, y, str, size, cls = "", extra = {}) => s("text", { x, y, class: cls, "font-size": size, ...extra }, str);
    const m = (x, y, str, size = 21, cls = "", extra = {}) => t(x, y, str, size, `nl-m ${cls}`, extra);

    const top = [[40, 64], [480, 108], [560, 190], [640, 118], [720, 236], [800, 168], [880, 262], [960, 236], [1040, 286], [1100, 296], [1640, 296]];
    const bot = [[1640, 356], [1100, 356], [1040, 376], [960, 414], [880, 382], [800, 470], [720, 404], [640, 522], [560, 452], [480, 530], [40, 546]];
    const bandD = smooth(top) + " L" + smooth(bot).slice(1) + " Z";
    const pathPts = [[480, 320], [560, 410], [640, 238], [720, 360], [800, 250], [880, 342], [960, 292], [1040, 336], [1100, 326]];
    const pathD = smooth(pathPts);

    const p1Stars = [], p2Stars = [];
    for (let i = 0; i < 48; i++) p1Stars.push(star(70 + rnd() * 390, 90 + rnd() * 440, 10, "var(--pd-option)", 3));
    for (let i = 0; i < 30; i++) {
      const x = 500 + rnd() * 580, y = 70 + rnd() * 470;
      p2Stars.push(star(x, y, 9, "var(--pd-option)", 3, { opacity: (x > 900 ? .45 : .8).toString() }));
    }
    const lockStars = [];
    for (let x = 1130; x <= 1620; x += 54) lockStars.push(star(x, 326, 10, "var(--pd-path)", 3));

    const seg = pathPts.slice(1).map((p, i) => Math.hypot(p[0] - pathPts[i][0], p[1] - pathPts[i][1]));
    const total = seg.reduce((a, b) => a + b, 0), atLoop = seg.slice(0, 4).reduce((a, b) => a + b, 0) / total;

    const loopArc = (a0, a1) => {
      const r = 110, cx = 800, cy = 250, rad = a => a * Math.PI / 180;
      const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
      const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
      return s("path", {
        d: `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
        fill: "none", stroke: "var(--pd-path)", "stroke-width": 9, "stroke-linecap": "round", "marker-end": url("tip"),
      });
    };
    const checkpoint = (cls, x, y, w, head, states) => s("g", { class: `nl-cp ${cls}` },
      s("rect", { class: "box", x, y, width: w, height: 104, rx: 12, fill: "var(--pd-bg)", stroke: "var(--pd-rule)", "stroke-width": 3 }),
      m(x + 20, y + 36, head, 26, "", { "font-weight": 800 }),
      ...states.map(([beats, tag, tagCls, body, bodyCls = ""]) => s("g", { class: `nl-st ${beats}` },
        m(x + w - 20, y + 36, tag, 22, tagCls, { "text-anchor": "end", "font-weight": 800 }),
        t(x + 20, y + 78, body, 23, bodyCls))));

    const art = s("svg", {
      class: "nl-art", viewBox: "0 0 1680 610", role: "img", "data-cr-chart": "",
      "aria-label": "Figure 1 of the paper redrawn and rewound: a coral lock-in corridor on the right, the amber path drawn from the critical juncture into it, and three checkpoints: lock-in, loop and trigger.",
    },
      s("defs", {},
        s("marker", { id: uid("tip"), viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: "auto" },
          s("path", { d: "M0 0 L10 5 0 10 Z", fill: "var(--pd-path)" })),
        s("marker", { id: uid("ltip"), viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 3.4, markerHeight: 3.4, orient: "auto" },
          s("path", { d: "M0 0 L10 5 0 10 Z", fill: "var(--pd-lock)" })),
        s("marker", { id: uid("blk"), viewBox: "0 0 10 10", refX: 5, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto" },
          s("path", { d: "M5 0 V10", stroke: "var(--pd-lock)", "stroke-width": 3 }))),
      s("path", { d: "M30 566 H1650", stroke: "var(--pd-rule)", "stroke-width": 3 }),
      s("path", { d: "M1636 558 L1652 566 1636 574", fill: "none", stroke: "var(--pd-rule)", "stroke-width": 3 }),
      m(1662, 572, "t", 22, "mut"),
      s("path", { d: "M480 46 V566 M1100 46 V566", stroke: "var(--pd-rule)", "stroke-width": 2, "stroke-dasharray": "6 8" }),
      m(480, 598, "CRITICAL JUNCTURE", 19, "mut", { "text-anchor": "middle" }),
      m(1100, 598, "LOCK-IN", 19, "mut", { "text-anchor": "middle" }),
      m(250, 30, "PHASE I · PREFORMATION", 20, "mut", { "text-anchor": "middle" }),
      m(790, 30, "PHASE II · FORMATION", 20, "mut", { "text-anchor": "middle" }),
      m(1370, 30, "PHASE III · LOCK-IN", 20, "lck", { "text-anchor": "middle" }),
      s("path", { d: bandD, fill: "var(--pd-panel-2)", opacity: .9 }),
      s("g", { class: "nl-region nl-p1" }, ...p1Stars),
      s("g", { class: "nl-region nl-p2" }, ...p2Stars),
      s("g", { class: "nl-region nl-p3" },
        s("rect", { x: 1100, y: 290, width: 540, height: 72, rx: 8, fill: "var(--pd-lock)", opacity: .22 }),
        s("path", { d: "M1100 290 H1640 M1100 362 H1640", stroke: "var(--pd-lock)", "stroke-width": 4 }),
        s("path", { d: "M1100 326 H1640", stroke: "var(--pd-path)", "stroke-width": 6 }),
        ...lockStars,
        s("circle", { cx: 1430, cy: 150, r: 58, fill: "var(--pd-option)", opacity: .16 }),
        star(1430, 150, 30, "var(--pd-option)", 6),
        s("path", { d: "M1430 284 V196", stroke: "var(--pd-lock)", "stroke-width": 4, "stroke-dasharray": "8 8", "marker-end": url("blk") }),
        m(1475, 128, "SUPERIOR", 21, "opt"),
        m(1475, 156, "ALTERNATIVE", 21, "opt"),
        t(1475, 186, "out of reach", 22, "mut")),
      s("path", { class: "nl-trail", d: pathD, pathLength: 1, style: `--rw:${(1 - atLoop).toFixed(3)}`, fill: "none", stroke: "var(--pd-path)", "stroke-width": 7, "stroke-linecap": "round", "data-cr-chart-mark": "" }),
      s("g", { class: "nl-ghost", "aria-hidden": "true" },
        s("path", { d: pathD, fill: "none", stroke: "var(--pd-path)", "stroke-width": 4, "stroke-dasharray": "3 14", "stroke-linecap": "round" })),
      s("g", { class: "nl-ring", "data-cr-chart-mark": "" },
        s("circle", { cx: 800, cy: 250, r: 110, fill: "var(--pd-bg)", opacity: .88 }),
        s("g", { class: "nl-arcs" }, s("g", { class: "nl-spin" }, loopArc(-80, 80), loopArc(100, 260))),
        s("g", { class: "nl-in" },
          m(800, 236, "SELF-", 23, "amb", { "text-anchor": "middle" }),
          m(800, 264, "REINFORCING", 23, "amb", { "text-anchor": "middle" }),
          m(800, 292, "LOOP?", 23, "amb", { "text-anchor": "middle" })),
        s("g", { class: "nl-empty" },
          s("circle", { class: "nl-dash", cx: 800, cy: 250, r: 110, fill: "none", stroke: "var(--pd-lock)", "stroke-width": 5, "stroke-dasharray": "14 16" }),
          m(800, 244, "LOOP NOT", 26, "lck", { "text-anchor": "middle", "font-weight": 800 }),
          m(800, 276, "ESTABLISHED", 26, "lck", { "text-anchor": "middle", "font-weight": 800 }))),
      s("g", { class: "nl-stop", "aria-hidden": "true" },
        s("path", { d: "M922 46 V566", stroke: "var(--pd-lock)", "stroke-width": 5, "stroke-dasharray": "12 10" }),
        m(936, 68, "REWIND STOPS HERE", 19, "lck", { "font-weight": 800 })),
      s("g", { class: "nl-head", "aria-hidden": "true" },
        s("rect", { x: -4, y: 46, width: 8, height: 520, fill: "var(--pd-blue)" }),
        s("path", { d: "M-6 46 L-30 60 -6 74 Z M-30 46 L-54 60 -30 74 Z", fill: "var(--pd-blue)" }),
        m(14, 68, "REWIND", 19, "blu", { "font-weight": 800 })),
      checkpoint("cp3", 40, 420, 420, "③ TRIGGER", [
        ["s0 s1", "PENDING", "mut", "Event + juncture, over time"],
        ["s2 s3 s4", "NOT REACHED", "mut", "Only if ② finds a loop"]]),
      checkpoint("cp2", 560, 420, 480, "② LOOP", [
        ["s0", "PENDING", "mut", "Name the mechanism at work"],
        ["s1", "NAME IT", "blu", "Coordination · learning · expectations"],
        ["s2 s3 s4", "✗ UNPROVEN", "lck", "Loop not established"]]),
      checkpoint("cp1", 1140, 420, 500, "① LOCK-IN", [
        ["s0", "CLAIMED", "mut", "Rigid? Better option blocked?"],
        ["s1 s2", "✓ OBSERVED", "amb", "Persistence + better option observed"],
        ["s3 s4", "✓ STILL STANDS", "amb", "Persistence + better option observed"]]),
      s("g", { class: "nl-forks" },
        m(940, 140, "STILL STUCK, PATH UNPROVEN", 22, "lck", { "font-weight": 800 }),
        ...[["OTHER CAUSE?", 940, 150], ["INERTIA", 1096, 100], ["SUNK COST", 1202, 116]].map(([txt, x, w], k) => s("g", {},
          s("rect", { x, y: 160, width: w, height: 34, rx: 17, fill: k ? "none" : "var(--pd-lock)", stroke: "var(--pd-lock)", "stroke-width": 2.5 }),
          m(x + w / 2, 183, txt, 16, k ? "lck" : "", { "text-anchor": "middle", "font-weight": 800, style: k ? "" : "fill: var(--pd-bg)" }))),
        s("path", { d: "M1015 196 C1030 240 1090 262 1140 284", fill: "none", stroke: "var(--pd-lock)", "stroke-width": 5, "marker-end": url("ltip") })),
      s("g", { class: "nl-reject" },
        s("rect", { x: 615, y: 62, width: 290, height: 56, rx: 10, fill: "var(--pd-lock)" }),
        m(760, 98, "PATH CLAIM REJECTED", 22, "", { "text-anchor": "middle", "font-weight": 850, style: "fill: var(--pd-bg)" })));

    const verdict = h("div", { class: "nl-verdict", "aria-live": "off" },
      h("p", { class: "nl-v0" }, h("b", {}, "① ASK"), "Stuck while a better option sits out of reach?"),
      h("p", { class: "nl-v1" }, h("b", {}, "② ASK"), "What makes each repeat more attractive than the last?"),
      h("p", { class: "nl-v2" }, h("b", {}, "② EMPTY"), "No loop to name: the rewind stops before ③."),
      h("p", { class: "nl-v3" }, h("b", {}, "VERDICT"), "Loop not established: claim rejected as not substantiated, not disproved."),
      h("p", { class: "nl-v4" }, h("b", {}, "NO LOOP"), "Test other causes. ", h("b", {}, "LOOP SHOWN"), "Date the trigger, then aim the fix at the loop."));

    const stage = h("div", { class: "nl-stage" }, art, verdict);
    preview(art, "visual");
    const el = frame("Test any “we’re path dependent” claim", "No loop, no proven path: being stuck alone isn’t proof.",
      "To tell a path from plain stuckness, rewind Figure 1 one checkpoint at a time.", stage,
      h("span", {}, ["Test: a rough guideline, ", hbib("sydow-2009", "PDF p. 16"), " · Figure 1 redrawn, p. 4"]));
    el.classList.add("pd-nl");

    const descriptions = [
      "Checkpoint one, lock-in: the amber path runs from the critical juncture into the coral corridor, which persists while a superior teal alternative above it stays out of reach. Lock-in is only claimed so far; alone it would only assert a path.",
      "Checkpoint one now reads observed: persistence plus a better option observed. A blue rewind bar slides back from the corridor into the formation phase, erasing the amber path behind it, and pulls the self-reinforcing loop out of the path as a large spinning ring. Checkpoint two: name the mechanism, such as coordination, learning or adaptive expectations.",
      "Suppose nobody can name a loop. The ring's arrows unwind and fade into an empty dashed circle reading Loop not established, the solid amber path fades to a faint dotted ghost, unproven rather than gone, and the blue rewind bar turns into a coral line: rewind stops here. Checkpoint two reads unproven, loop not established; checkpoint three, the trigger, is not reached, because it is traced only if a loop is found.",
      "A coral stamp drops in above the empty circle: Path claim rejected. All three checkpoints stay visible: lock-in still stands, loop not established, trigger not reached. The bar reads: loop not established, path claim rejected as not substantiated, not disproved.",
      "The aim shifts. The stamp and stop line clear. Above the still-standing corridor: still stuck, path unproven. A coral arrow runs into the corridor from a filled chip, other cause?, beside our example chips inertia and sunk cost. The bar reads: no loop, test other causes; loop shown, date the trigger, then aim the fix at the loop.",
    ];
    return {
      el, group: "finale",
      notes: "What: The paper's research test rewinds Figure 1: show lock-in with a superior alternative out of reach, pull out the self-reinforcing loop, and trace the trigger only if a loop turns up.\nWhy: Without a loop at work, the authors say the path presumption has to be rejected; that turns the hook's buzzword into a test.\nWhen: Close the talk here; leave the last frame up while asking the room where their loop is.",
      ...stepper(4, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          el.dataset.beat = String(i);
          art.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
