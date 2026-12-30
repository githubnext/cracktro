window.CracktroDeck.slide({
  id: "marginal-value",
  scope: true,
  css: `
    .mv-slide { display:grid; grid-template-rows:auto 1fr auto; padding:72px 100px 80px;
      color:var(--threshold-ink); font:500 27px/1.35 var(--sans); font-variant-numeric:tabular-nums; }
    .mv-slide p, .mv-slide h1 { margin:0; }
    .mv-kicker { color:var(--threshold-signal); font-size:21px; font-weight:700; letter-spacing:.09em; text-transform:uppercase; }
    .mv-slide h1 { padding:12px 0 16px; font:700 66px/1.08 var(--display); }
    .mv-context { color:var(--threshold-muted); }
    .mv-grid { align-self:center; display:grid; grid-template-columns:202px repeat(13, 1fr) 560px;
      align-items:center; border-bottom:1px solid var(--threshold-muted); }
    .mv-head { align-self:stretch; padding:0 0 18px; border-bottom:1px solid var(--threshold-muted);
      color:var(--threshold-muted); font-size:22px; font-weight:700; }
    .mv-shared { grid-column:span 10; text-align:center; color:var(--threshold-signal); }
    .mv-extra { grid-column:span 3; text-align:center; color:var(--threshold-caution); }
    .mv-test { display:flex; gap:24px; align-items:center; }
    .mv-test strong { width:50px; font:700 56px/1 var(--display); }
    .mv-result { padding-left:54px; }
    .mv-result strong { display:block; font:700 38px/1.2 var(--display); }
    .mv-result span { color:var(--threshold-muted); font-size:24px; }
    .mv-mark { justify-self:center; width:34px; height:34px; background:var(--threshold-signal); border-radius:50%; }
    .mv-base { z-index:1; }
    .mv-link { justify-self:center; width:4px; height:100%; transform:translateY(-50%); }
    .mv-stem { display:block; height:100%; background:var(--threshold-signal); transform-origin:top; }
    .mv-repeat { box-sizing:border-box; width:44px; height:44px; border:5px solid var(--threshold-signal); background:var(--threshold-paper); }
    .mv-new { border-radius:3px; background:var(--threshold-caution); rotate:45deg; }
    .mv-choice strong, .mv-rule strong { color:var(--threshold-caution); }
    .mv-rule { font-size:31px; }
    .mv-rule strong { font:700 44px/1.2 var(--display); margin-right:16px; }
    .mv-rule p { margin-top:10px; font-size:24px; color:var(--threshold-muted); }
  `,
  build({ h }) {
    const stride = 140;
    const duration = 1300;
    const reducedMotion = window.CracktroDeck.reducedMotion();
    const animations = [];
    function reveal(node, from, delay, ms) {
      const animation = new Animation(new KeyframeEffect(node, [
        { transform: from }, { transform: "none" },
      ], { duration: ms, delay, fill: "both", easing: "cubic-bezier(.2,.8,.25,1)" }), document.timeline);
      animation.pause();
      animation.currentTime = reducedMotion ? duration : 0;
      animations.push(animation);
      return node;
    }
    const position = (row, column) => `grid-area:${row} / ${column}`;
    const test = (row, name, cost) => h("div", { class: "mv-test", style: position(row, 1) },
      h("strong", {}, name), `${cost} s`);
    const result = (row, label, detail) => h("div", {
      class: row === 4 ? "mv-result mv-choice" : "mv-result", style: position(row, 15),
    }, h("strong", {}, label), h("span", {}, detail));
    const mark = (row, column, kind) => h("span", {
      class: `mv-mark ${kind}`, style: position(row, column), "data-cr-chart-mark": "", "aria-hidden": "true",
    });
    const shared = Array.from({ length: 10 }, (_, i) => i + 2);
    const chart = h("div", {
      class: "mv-grid", style: `grid-template-rows:auto repeat(3, ${stride}px)`,
      "data-cr-chart": "", role: "group", "aria-label": "Each column is one regression. A and B flag the same ten. Only C flags the other three.",
    },
      h("div", { class: "mv-head" }, "Test · cost/change"),
      h("div", { class: "mv-head mv-shared" }, "Same 10 changes"),
      h("div", { class: "mv-head mv-extra" }, "3 other changes"),
      h("div", { class: "mv-head mv-result" }, "Distinct catches in 100 changes"),
      ...shared.map(column => h("span", { class: "mv-link", style: position(3, column), "aria-hidden": "true" },
        reveal(h("span", { class: "mv-stem" }), "scaleY(0)", 0, 680))),
      test(2, "A", 10),
      ...shared.map(column => mark(2, column, "mv-base")),
      result(2, "A alone: 10 catches", "10 s/change"),
      test(3, "B", 90),
      ...shared.map(column => reveal(mark(3, column, "mv-repeat"), `translateY(-${stride}px)`, 0, 680)),
      result(3, "A + B: 10 catches", "0 new · 100 s/change"),
      test(4, "C", 20),
      ...[12, 13, 14].map((column, i) => reveal(mark(4, column, "mv-new"), "scale(0)", 680 + i * 120, 380)),
      result(4, "A + C: 13 catches", "3 new · 30 s/change")
    );
    return {
      group: "prototype",
      graph: {
        signals: { coverage: reducedMotion ? 0 : duration },
        render({ values }) {
          const time = reducedMotion ? duration : values["--coverage"] * duration;
          for (const animation of animations) animation.currentTime = time;
        },
      },
      notes: "What: SYNTHETIC replay of 100 changes with one distinct regression per affected change. A and B catch the same ten events. Only C catches three others.\nWhy: A second flag for the same regression adds nothing. With A chosen, adding B costs 9,000 seconds across the replay for zero new catches. C costs 2,000 seconds for three.\nWhen: After choosing A, try the proposed greedy rule on optional tests. Recompute new catches per extra second after each pick. Costs are fixed per change, serial, with no setup. This is not production evidence.",
      el: h("section", { class: "slide mv-slide" },
        h("header", {},
          h("p", { class: "mv-kicker" }, "Prototype · SYNTHETIC replay · 100 changes"),
          h("h1", {}, "What does the next test catch that A missed?"),
          h("p", { class: "mv-context" }, "Each column shows one affected change with one distinct regression. The other 87 changes had none.")
        ),
        chart,
        h("footer", { class: "mv-rule" },
          h("strong", {}, "Pick C next."),
          "Proposed greedy rule: choose the test with the most new catches per extra second.",
          h("p", {}, "Recount after each pick. A test’s own failure probability ignores overlap. Tests run serially at fixed cost, with no setup.")
        )
      ),
    };
  },
});
