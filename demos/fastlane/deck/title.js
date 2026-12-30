window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .fl-cover { display:grid; grid-template-columns: 1.17fr .83fr; gap:64px;
      align-items:center; padding: 105px 120px 100px; color:var(--threshold-ink); }
    .fl-copy { min-width:0; }
    .fl-kicker { color:var(--threshold-signal); font:700 29px/1.2 var(--sans);
      letter-spacing:.06em; text-transform:uppercase; margin-bottom:30px; }
    .fl-cover h1 { margin:0; font:700 66px/1.08 var(--display); letter-spacing:-.025em; }
    .fl-tagline { margin:32px 0 42px; max-width:860px;
      font:400 36px/1.3 var(--sans); color:var(--threshold-ink); }
    .fl-meta { border-top:2px solid var(--threshold-signal); padding-top:22px;
      font:400 24px/1.45 var(--sans); color:var(--threshold-muted); }
    .fl-meta a { color:var(--threshold-signal); text-underline-offset:.18em; }
    .fl-meta sup { font-size:.65em; }
    .fl-visual { width:100%; overflow:visible; }
    .fl-visual .rail { fill:none; stroke:var(--threshold-signal); stroke-width:9; stroke-linecap:round; }
    .fl-visual .defer { stroke:var(--threshold-caution); stroke-dasharray:13 14; }
    .fl-visual .token { fill:var(--threshold-paper); stroke:var(--threshold-signal); stroke-width:5; }
    .fl-visual text { fill:var(--threshold-ink); font:700 23px var(--sans); letter-spacing:.07em; }
  `,
  build({ h, s }) {
    const visual = s("svg", {
      class: "fl-visual", viewBox: "0 0 660 600", role: "img",
      "aria-label": "Conceptual illustration: test tickets approach a gate and follow run or defer lanes; neither lane guarantees a result.",
      "data-cr-preview": "visual",
    },
      s("path", { class: "rail", d: "M30 290H270 M365 290H615" }),
      s("path", { class: "rail defer", d: "M320 310C350 410 430 470 615 470" }),
      s("rect", { x: 265, y: 217, width: 105, height: 146, rx: 12, fill: "var(--threshold-panel)", stroke: "var(--threshold-signal)", "stroke-width": 5 }),
      s("path", { d: "M292 331L343 248", fill: "none", stroke: "var(--threshold-caution)", "stroke-width": 11, "stroke-linecap": "round" }),
      s("rect", { class: "token", x: 70, y: 265, width: 55, height: 50, rx: 7 }),
      s("rect", { class: "token", x: 155, y: 265, width: 55, height: 50, rx: 7 }),
      s("rect", { class: "token", x: 487, y: 265, width: 55, height: 50, rx: 7 }),
      s("rect", { x: 490, y: 445, width: 55, height: 50, rx: 7, fill: "var(--threshold-paper)", stroke: "var(--threshold-caution)", "stroke-width": 5 }),
      s("text", { x: 30, y: 235 }, "TESTS"),
      s("text", { x: 430, y: 235 }, "RUN"),
      s("text", { x: 430, y: 535 }, "DEFER"),
    );
    return {
      group: "intro",
      notes: "What: Introduce the FastLane paper and the broader predictive test selection topic; the lane and gate are a conceptual illustration, not a paper figure.\nWhy: A decision to defer a test does not establish that it would have passed.\nWhen: Leave the decision open as the talk moves to the CI trade-off.",
      el: h("section", { class: "slide fl-cover" },
        h("div", { class: "fl-copy" },
          h("div", { class: "fl-kicker" }, "Predictive Test Selection for CI"),
          h("h1", { "data-cr-preview": "title" }, "FastLane: Test Minimization for Rapidly Deployed Large-Scale Online Services"),
          h("p", { class: "fl-tagline" }, "A skipped test is an engineering decision, not a successful test."),
          h("div", { class: "fl-meta" },
            h("div", {}, "Adithya Abraham Philip", h("sup", {}, "1"), ", Ranjita Bhagwan", h("sup", {}, "1"), ", Rahul Kumar", h("sup", {}, "1"), ", Chandra Sekhar Maddila", h("sup", {}, "1"), ", Nachiappan Nagappan", h("sup", {}, "1")),
            h("div", {}, h("sup", {}, "1"), " Microsoft Research"),
            h("div", {}, "ICSE 2019 · ", h("a", { href: "https://doi.org/10.1109/ICSE.2019.00054", target: "_blank", rel: "noopener noreferrer" }, "DOI 10.1109/ICSE.2019.00054"))
          )
        ), visual
      ),
    };
  },
});