window.CracktroDeck.slide({
  id: "follow-the-gap",
  scope: true,
  css: `
    .gap-art { width:100%; height:520px; color:var(--ink); --gap-rule:color-mix(in srgb,var(--muted) 28%,transparent); }
    .gap-art svg { display:block; width:100%; height:388px; }
    .gap-head { fill:var(--muted); font:700 24px/1 var(--mono); letter-spacing:.045em; }
    .gap-card { fill:var(--paper); stroke:var(--gap-rule); stroke-width:3; }
    .gap-wire { fill:none; stroke:var(--muted); stroke-width:3; stroke-linecap:round; }
    .gap-wire-alt { stroke-dasharray:8 10; }
    .gap-scan { --cr-tween:stroke .35s ease, stroke-width .35s ease; }
    .gap-art:not([data-phase="0"]) .gap-scan { stroke:var(--blue); stroke-width:6; }
    .gap-observation { opacity:0; --cr-tween:opacity .3s ease; }
    .gap-art:not([data-phase="0"]) .gap-observation { opacity:1; }
    .gap-wait { opacity:0; }
    .gap-art[data-phase="0"] .gap-wait { opacity:1; }
    .gap-ping { --gap-branch:var(--amber); }
    .gap-quiet { --gap-branch:var(--blue); }
    .gap-branch { stroke:var(--gap-branch); stroke-width:5; }
    .gap-score { opacity:0; --cr-tween:opacity .25s ease; }
    .gap-art[data-phase="2"] .gap-score { opacity:1; }
    .gap-bar { fill:var(--gap-branch); transform:scaleX(0); transform-box:fill-box; transform-origin:left center;
      --cr-tween:transform .55s cubic-bezier(.2,.7,.25,1); }
    .gap-art[data-phase="2"] .gap-bar { transform:scaleX(var(--gap-fraction,0)); }
    .gap-art[data-phase="2"] .gap-card[data-priority] { stroke:var(--gap-branch); stroke-width:4; }
    .gap-controls { display:grid; grid-template-columns:315px 270px 112px 1fr; gap:24px; align-items:center;
      border-top:2px solid var(--gap-rule); padding:18px 24px 0; min-height:108px; box-sizing:border-box; }
    .gap-controls label { display:block; font-size:27px; font-weight:700; }
    .gap-odds { font-size:24px; color:var(--muted); font-variant-numeric:tabular-nums; }
    .gap-controls input { width:100%; margin:0; height:44px; cursor:pointer; }
    .gap-controls output { border-inline-start:4px solid var(--blue); padding-inline-start:20px;
      font-size:27px; font-weight:650; line-height:1.27; }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton }) {
    const defaultPing = 25;
    const scanUpper = 12;
    const moveUpper = 9;
    const pingGap = 6;
    const quietGap = 4;
    const scoreScale = Math.max(pingGap, quietGap);
    const paper = "https://www.roboticsproceedings.org/rss04/p9.pdf#page=5";
    const label = svgLabel({ fill: "var(--ink)", "font-size": 32, "font-weight": 700 });
    const small = svgLabel({ fill: "var(--muted)", "font-size": 24, "font-weight": 550 });
    const head = svgLabel({ class: "gap-head" });
    const card = (x, y, width, classes = "") => s("rect", { x, y, width, height: 100, rx: 12, class: `gap-card ${classes}` });
    const wire = (d, classes = "") => s("path", { d, class: `gap-wire ${classes}` });
    const axis = s("g", { class: "gap-score cr-motion" },
      s("path", { d: "M1260 330 H1554 M1260 323 V337 M1554 323 V337", fill: "none", stroke: "var(--muted)", "stroke-width": 2 }),
      small(1260, 365, "0", { "text-anchor": "middle" }),
      small(1407, 365, "p × (Vhi − Vlo)", { "text-anchor": "middle" }),
      small(1554, 365, scoreScale, { "text-anchor": "middle" }));

    function observation(id, name, gap, y, route) {
      const box = card(934, y, 282);
      const detail = small(958, y + 75, "");
      const badge = small(1192, y + 38, "", { class: "gap-score cr-motion", "text-anchor": "end" });
      const score = label(1604, y + 63, "", { id: `follow-gap-${id}-score`, "text-anchor": "end" });
      const bar = s("rect", { id: `follow-gap-${id}-bar`, x: 1260, y: y + 39, width: 294, height: 25, rx: 3,
        class: "gap-bar cr-motion", "data-cr-chart-mark": "" });
      const branch = s("g", { class: `gap-observation cr-motion gap-${id}` },
        wire(route, "gap-branch"), box, label(958, y + 38, name), detail, badge,
        s("g", { class: "gap-score cr-motion" },
          s("rect", { x: 1260, y: y + 39, width: 294, height: 25, rx: 3, fill: "var(--gap-rule)" }), bar, score));
      return {
        branch,
        paint(probability, weighted, priority) {
          detail.textContent = `${probability}% chance · gap ${gap}`;
          score.textContent = String(weighted / 100);
          bar.style.setProperty("--gap-fraction", String(weighted / (100 * scoreScale)));
          badge.textContent = priority;
          if (priority) box.setAttribute("data-priority", priority);
          else box.removeAttribute("data-priority");
        },
      };
    }

    const ping = observation("ping", "Ping", pingGap, 75, "M757 151 C822 151 829 125 892 125 H934");
    const quiet = observation("quiet", "Quiet", quietGap, 204, "M757 151 C817 151 825 254 892 254 H934");
    const tree = s("svg", { viewBox: "0 0 1632 388", "aria-hidden": "true", focusable: "false",
      "data-cr-chart": "" },
      head(24, 36, "BELIEF NOW"),
      head(402, 36, "1 / ACTION"),
      head(934, 36, "2 / OBSERVATION"),
      head(1260, 36, "WEIGHTED GAP"),
      s("path", { d: "M24 54 H1604", stroke: "var(--gap-rule)", "stroke-width": 2 }),
      s("g", { "data-cr-preview": "visual" },
      wire("M270 193 C332 193 335 151 402 151", "gap-scan cr-motion"),
      wire("M270 193 C332 193 335 290 402 290", "gap-wire-alt"),
      s("circle", { cx: 270, cy: 193, r: 10, fill: "var(--ink)" }),
      card(24, 143, 246), label(48, 187, "Belief b"), small(48, 224, "Current estimate"),
      card(402, 101, 282, "gap-scan cr-motion"), label(426, 145, "Scan"), small(426, 182, `Upper bound ${scanUpper}`),
      card(402, 240, 282), label(426, 284, "Move"), small(426, 321, `Upper bound ${moveUpper}`)),
      small(402, 374, "Highest bound ≠ proven best"),
      s("g", { class: "gap-observation cr-motion" },
        wire("M684 151 H757"), s("circle", { cx: 757, cy: 151, r: 6, fill: "var(--ink)" })),
      ping.branch, quiet.branch, axis,
      small(934, 193, "Pick the action first.", { class: "gap-wait" }));

    let phase = 0;
    let pingPercent = defaultPing;
    const odds = h("p", { class: "gap-odds" });
    const result = h("output", { id: "follow-gap-result", role: "status", "aria-live": "polite", "aria-atomic": "true" });
    const sliderLabel = "Ping probability (%)";
    const slider = rangeInput(sliderLabel, { min: 10, max: 90, step: 1, value: defaultPing }, percent => {
      pingPercent = percent;
      paint();
    });
    slider.id = "follow-gap-probability";
    result.setAttribute("for", slider.id);
    const reset = h("button", { type: "button", id: "follow-gap-reset", onclick: () => {
      slider.value = String(defaultPing);
      pingPercent = defaultPing;
      paint();
    } }, "Reset");
    const art = h("figure", { class: "gap-art" }, tree,
      h("div", { class: "gap-controls" },
        h("div", {}, h("label", { for: slider.id }, sliderLabel), odds),
        slider, reset, result));
    const scores = () => [pingPercent * pingGap, (100 - pingPercent) * quietGap];
    const outcome = (p, q) => p === q ? "Tie — either can be explored" : `${p > q ? "Ping" : "Quiet"} first`;

    function paint() {
      const [p, q] = scores();
      art.dataset.phase = String(phase);
      slider.setAttribute("aria-valuetext", `${pingPercent}% Ping, ${100 - pingPercent}% Quiet`);
      odds.textContent = `Ping ${pingPercent}% · Quiet ${100 - pingPercent}%`;
      ping.paint(pingPercent, p, p === q ? "TIED" : p > q ? "FIRST" : "");
      quiet.paint(100 - pingPercent, q, p === q ? "TIED" : q > p ? "FIRST" : "");
      const status = phase === 0 ? `At belief b: Scan has upper bound ${scanUpper}; Move has ${moveUpper}.`
        : phase === 1 ? `Scan selected. Ping has gap ${pingGap}; Quiet has gap ${quietGap}. Weigh both by their chances.`
        : `${outcome(p, q)} · Weighted gaps: Ping ${p / 100}, Quiet ${q / 100}`;
      if (result.textContent !== status) result.textContent = status;
    }

    const math = mathButton("From action bounds to an observation priority", () => {
      const [p, q] = scores();
      return [
        { text: "SYNTHETIC inputs. Algorithm 3 line 10 picks the largest upper bound on action value. The example holds both action bounds fixed while the slider changes the odds.",
          math: `U("Scan") = ${scanUpper} > U("Move") = ${moveUpper}` },
        { text: "Under Scan, the only observations are Ping and Quiet. Line 11 multiplies each observation probability by the upper minus lower value bound at its successor belief.",
          math: "p(o | b,a) * (V_(hi) - V_(lo))" },
        { text: "Use the current Ping probability multiplied by its gap.",
          math: `${pingPercent}% * ${pingGap} = ${p / 100}` },
        { text: "Quiet gets the complementary probability.",
          math: `(100% - ${pingPercent}%) * ${quietGap} = ${q / 100}` },
        { text: `${outcome(p, q)}. The two weights are equal at 40% Ping. This ranks search candidates; it neither proves the action optimal nor says when to stop. HSVI2 uses the same selection rule. See PDF pp. 4–5 for SARSOP’s depth criteria.` },
      ];
    });

    const el = frame("Search / Sampling · SYNTHETIC", "Follow the gap that matters",
      "Pick the action with the highest upper bound. Then weight each observation’s value gap by how likely it is.",
      art, [math, h("span", {}, "HSVI2 precedent and depth: PDF pp. 4–5"),
        h("a", { class: "sarsop-source", href: paper }, "RSS 2008 · PDF p. 5 · Algorithm 3, lines 10–11")]);

    return {
      group: "search", el,
      ...stepper(2, {
        el,
        describe: step => step === 1
          ? "Scan wins the action comparison by upper bound. Its observations are Ping and Quiet."
          : "The longer bar is the larger probability-weighted gap and gets sampling priority; equal bars tie.",
        onStep(step) {
          phase = step;
          paint();
        },
      }),
      stepNav: true,
      notes: "What: Follow the optimistic action, then weight its successor belief gaps by observation probability; all displayed numbers are synthetic.\nWhy: A smaller raw gap can claim more of the uncertainty if its observation is common enough. Neither choice proves optimality.\nWhen: Reveal Scan, compare the bars, then try 40% and 75% Ping. Algorithm 3 lines 10–11 choose the branch; PDF pp. 4–5 explain depth and stopping separately.",
    };
  },
});
