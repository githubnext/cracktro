window.CracktroDeck.slide({
  id: "hook",
  scope: true,
  css: `
    .slide.pd.pd-hook { grid-template: auto auto minmax(0, 1fr) auto / minmax(0, 1fr); row-gap: 18px; padding: 64px 110px 70px 120px; }
    .slide.pd.pd-hook h2 { font-size: 66px; line-height: 1; letter-spacing: -.045em; max-width: 1640px; }
    .pd-hook h2 em { font-style: normal; color: var(--pd-path); }
    .pd-hook .hk-scene { width: 100%; height: 100%; min-height: 0; overflow: visible; }
    .pd-hook .hk-m { font-family: var(--mono); font-weight: 650; letter-spacing: .03em; }
    .pd-hook .hk-stack { transform-box: view-box; transform-origin: 470px 640px; --cr-tween: transform 1.4s cubic-bezier(.3,1.9,.45,1) .2s; }
    .pd-hook[data-beat="1"] .hk-stack { transform: rotate(1.6deg); }
    .pd-hook .hk-sheet { transform-box: fill-box; }
    .pd-hook.active .hk-sheet { animation: hk-drop .42s cubic-bezier(.55,0,.9,.5) both paused; animation-delay: var(--d); }
    @keyframes hk-drop { 0% { transform: translateY(-820px); opacity: 0; } 15% { opacity: 1; } 85% { transform: translateY(4px); } 100% { transform: none; opacity: 1; } }
    .pd-hook .hk-stamp { transform-box: fill-box; transform-origin: center; }
    .pd-hook.active .hk-stamp { animation: hk-stamp .28s cubic-bezier(.3,1.6,.5,1) both paused; animation-delay: calc(var(--d) + .42s); }
    @keyframes hk-stamp { from { transform: scale(2.2); opacity: 0; } to { transform: none; opacity: 1; } }
    .pd-hook .hk-big-stamp { opacity: .92; }
    .pd-hook.active .hk-big-stamp { animation: hk-thud .35s cubic-bezier(.3,1.6,.5,1) 2.3s both paused; }
    @keyframes hk-thud { from { opacity: 0; transform: translate(150px, 330px) rotate(-14deg) scale(1.8); } to { opacity: .92; transform: translate(150px, 330px) rotate(-14deg); } }
    .pd-hook .hk-ghost { transform-box: view-box; transform-origin: 1120px 600px; opacity: 0; }
    .pd-hook.active[data-beat="1"] .hk-ghost { animation: hk-hunt 3.6s ease-in-out 1.2s infinite paused; }
    @keyframes hk-hunt { 0% { opacity: 0; transform: rotate(-70deg); } 20% { opacity: .55; transform: rotate(25deg); } 40% { opacity: .4; transform: rotate(-35deg); } 60% { opacity: .3; transform: rotate(10deg); } 80%, 100% { opacity: 0; transform: rotate(-5deg); } }
    .pd-hook .hk-gauge { opacity: 0; transform: translateX(60px); --cr-tween: opacity .6s ease .5s, transform .8s cubic-bezier(.2,.8,.25,1) .5s; }
    .pd-hook[data-beat="1"] .hk-gauge { opacity: 1; transform: none; }
    .pd-hook .hk-pre { --cr-tween: opacity .5s ease; }
    .pd-hook[data-beat="1"] .hk-pre { opacity: 0; }
    .pd-hook .pd-foot { grid-row: 4; }
    .pd-hook.cr-still *, html.motion-off .pd-hook * { animation: none !important; --cr-tween: none !important; }
    @media (prefers-reduced-motion: reduce) { .pd-hook * { animation: none !important; --cr-tween: none !important; } }
  `,
  build({ preview, hbib, h, s, stepper }) {
    const N = 80, SW = 380, SH = 7, X0 = 70, Y0 = 640;
    const sheets = [];
    for (let i = 0; i < N; i++) {
      const x = X0 + 0.006 * i * i + Math.sin(i * 2.7) * 6, y = Y0 - (i + 1) * SH;
      const rot = (Math.sin(i * 1.9) * 1.2 + i * 0.03).toFixed(2);
      const sx = 40 + ((i * 37) % 220);
      sheets.push(s("g", { transform: `translate(${x.toFixed(1)} ${y}) rotate(${rot} ${SW / 2} 3)` },
        s("g", { class: "hk-sheet", style: `--d:${200 + i * 24}ms` },
          s("rect", { width: SW, height: SH - 1.4, rx: 1, fill: "var(--pd-ink)" }),
          s("rect", { class: "hk-stamp", x: sx, y: .6, width: 70, height: SH - 2.6, fill: "var(--pd-lock)", style: `--d:${200 + i * 24}ms` }))));
    }
    const cx = 1120, cy = 600, R = 380, ticks = [];
    for (let k = 0; k <= 20; k++) {
      const a = Math.PI - (k / 20) * Math.PI, big = k % 5 === 0;
      const r1 = R - (big ? 44 : 24);
      ticks.push(s("line", { x1: (cx + R * Math.cos(a)).toFixed(1), y1: (cy - R * Math.sin(a)).toFixed(1), x2: (cx + r1 * Math.cos(a)).toFixed(1), y2: (cy - r1 * Math.sin(a)).toFixed(1), stroke: "var(--pd-muted)", "stroke-width": big ? 5 : 2.5 }));
    }
    const scene = s("svg", {
      class: "hk-scene", viewBox: "0 0 1700 700", preserveAspectRatio: "xMidYMid meet", role: "img",
      "aria-label": "A leaning stack of 80 thin slips, each with a red PATH DEPENDENT stamp.",
    },
      s("line", { x1: 40, y1: Y0 + 2, x2: 520, y2: Y0 + 2, stroke: "var(--pd-rule)", "stroke-width": 3 }),
      s("g", { class: "hk-stack" }, ...sheets,
        s("g", { class: "hk-big-stamp", transform: "translate(150 330) rotate(-14)" },
          s("rect", { x: -24, y: -44, width: 338, height: 64, rx: 8, fill: "var(--pd-bg)", "fill-opacity": .88, stroke: "var(--pd-lock)", "stroke-width": 7 }),
          s("text", { x: 145, y: 6, "text-anchor": "middle", "font-size": 32, class: "hk-m", fill: "var(--pd-lock)", "font-weight": 850 }, "PATH DEPENDENT"))),
      s("text", { x: 40, y: 674, "font-size": 18, class: "hk-m", fill: "var(--pd-muted)" }, "1 SLIP = 1 PAPER · ≈4.3% OF ARTICLES, 1995–2008"),
      s("text", { x: 40, y: 698, "font-size": 18, class: "hk-m", fill: "var(--pd-muted)" }, "AUTHORS’ QUICK SEARCH, METHOD NOT REPORTED"),
      s("g", { class: "hk-gauge" },
        s("rect", { x: 680, y: 30, width: 880, height: 660, rx: 34, fill: "var(--pd-panel)", stroke: "var(--pd-muted)", "stroke-width": 3 }),
        s("text", { x: cx, y: 82, "text-anchor": "middle", "font-size": 30, class: "hk-m", fill: "var(--pd-ink)" }, "IS IT REALLY PATH DEPENDENT?"),
        s("path", { d: `M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}`, fill: "none", stroke: "var(--pd-muted)", "stroke-width": 5 }),
        ...ticks,
        s("text", { x: cx - R + 10, y: cy + 50, "text-anchor": "middle", "font-size": 28, class: "hk-m", fill: "var(--pd-muted)" }, "NO"),
        s("text", { x: cx + R - 10, y: cy + 50, "text-anchor": "middle", "font-size": 28, class: "hk-m", fill: "var(--pd-muted)" }, "YES"),
        s("line", { class: "hk-ghost", x1: cx, y1: cy, x2: cx, y2: cy - R + 70, stroke: "var(--pd-muted)", "stroke-width": 5, "stroke-dasharray": "10 12", "stroke-linecap": "round" }),
        s("circle", { cx, cy, r: 26, fill: "var(--pd-panel-2)", stroke: "var(--pd-muted)", "stroke-width": 4 }),
        s("circle", { cx, cy, r: 7, fill: "var(--pd-bg)" }),
        s("text", { x: cx, y: 368, "text-anchor": "middle", "font-size": 30, class: "hk-m", fill: "var(--pd-ink)" }, "DIAGNOSTIC INDICATORS:"),
        s("text", { x: cx, y: 482, "text-anchor": "middle", "font-size": 80, fill: "var(--pd-lock)", "font-weight": 850, style: "font-family: var(--display); letter-spacing: -.03em" }, "none available"),
        s("text", { x: cx, y: 522, "text-anchor": "middle", "font-size": 19, class: "hk-m", fill: "var(--pd-muted)" }, "AUTHORS’ ASSESSMENT, 2009 (P. 1)")));
    preview(scene, "visual", undefined, [0, 0, .4, 1]);
    const el = h("section", { class: "slide pd pd-hook" },
      h("p", { class: "pd-kicker" }, "Organization research · 1995–2008"),
      preview(h("h2", {}, h("em", {}, "80+"), " papers invoked path dependence; the authors found no diagnostic indicators."), "title"),
      scene,
      h("div", { class: "pd-foot" }, [hbib("sydow-2009", "Sydow, Schreyögg & Koch (2009)"), " · PDF p. 1 and footnote 1"]));

    const descriptions = [
      "Eighty thin slips drop one by one onto a leaning stack, one slip per paper, each landing with a small red stamp; then a large PATH DEPENDENT stamp thuds across the pile. A small line below: one slip equals one paper, about 4.3 percent of articles in three top journals from 1995 to 2008, from the authors' quick search with the method not reported.",
      "The stack tilts a little further. Beside it a large meter appears, asking is it really path dependent, with a dial from no to yes and no needle: a faint dashed ghost of a needle swings, never settles, and fades. Inside the dial: diagnostic indicators, none available, the authors' 2009 assessment on page 1.",
    ];
    return {
      el, group: "hook",
      notes: "What: More than eighty papers invoked path dependence, yet, in the authors’ assessment, no indicators were available to check whether anything actually was.\nWhy: The gap motivates the whole talk: by the end the audience gets the missing needle.\nWhen: Open cold; let the stamps land, then pause on the empty dial.",
      ...stepper(1, {
        el,
        describe: descriptions.slice(1),
        onStep(i) {
          el.dataset.beat = String(i);
          scene.setAttribute("aria-label", descriptions[i]);
        },
      }),
    };
  },
});
