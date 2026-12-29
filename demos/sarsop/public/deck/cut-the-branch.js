window.CracktroDeck.slide({
  id: "cut-the-branch",
  scope: true,
  css: `
    .cut-art { width:100%; height:520px; display:grid; grid-template-rows:402px 118px; }
    .cut-art > svg { display:block; width:100%; height:100%; }
    .cut-phase { fill:none; stroke:var(--rule); stroke-width:2; }
    .cut-phase[data-current] { fill:color-mix(in srgb,var(--blue) 8%,var(--paper)); stroke:var(--blue); stroke-width:3; }
    .cut-interval { stroke-width:10; }
    .cut-shrink { transform-box:fill-box; transform-origin:left center; }
    .cut-shrink, .cut-upper { --cr-tween:transform 540ms cubic-bezier(.2,.68,.22,1); }
    .cut-route { fill:none; stroke-width:7; stroke-linecap:round; }
    .cut-seal, .cut-art[data-pruned="true"] .cut-route-b { visibility:hidden; }
    .cut-art[data-pruned="true"] .cut-seal { visibility:visible; }
    .cut-controls { display:grid; grid-template-columns:238px 338px auto 1fr; align-items:center; gap:20px;
      padding:12px 24px 0; border-top:2px solid var(--rule); }
    .cut-controls label { font-size:27px; font-weight:730; }
    .cut-value { display:block; color:var(--amber); font:750 31px/1.2 var(--mono); }
    .cut-controls input { display:block; width:100%; height:40px; margin:0; cursor:pointer; }
    .cut-hint { color:var(--muted); font-size:20px; }
    .cut-controls output { border-inline-start:4px solid var(--blue); padding-inline-start:20px;
      font:500 24px/1.23 var(--sans); }
    .cut-controls output strong { display:block; font:750 28px/1.3 var(--mono); }
    .cut-art[data-pruned="true"] output { border-color:var(--amber); }
  `,
  build({ h, s, svgLabel, stepper, rangeInput, frame, mathButton, uid, url }) {
    const aLower = 6;
    const aUpper = 8;
    const bLower = 3;
    const initial = 10;
    const tie = aLower;
    const below = tie - 1;
    const paper = "https://www.roboticsproceedings.org/rss04/p9.pdf#page=5";
    const { position: x, ticks } = window.CracktroPlot.linear([0, initial], [218, 871]);
    const ink = "var(--ink)", blue = "var(--blue)", amber = "var(--amber)", muted = "var(--muted)";
    const small = svgLabel({ fill: muted, "font-size": 24, "font-weight": 550 });
    const label = svgLabel({ fill: ink, "font-size": 30, "font-weight": 740 });
    const head = svgLabel({ fill: muted, "font-size": 21, "font-weight": 740, "letter-spacing": 1.2 });
    const center = { "text-anchor": "middle" };
    const end = { "text-anchor": "end" };
    const line = (x1, y1, x2, y2, stroke, attrs = {}) => s("line", { x1, y1, x2, y2, stroke, ...attrs });
    const circle = (cx, cy, r, attrs = {}) => s("circle", { cx, cy, r, ...attrs });
    const cap = (value, y, color) => line(x(value), y - 14, x(value), y + 14, color, { "stroke-width": 5 });
    const phaseCards = [];
    function phase(left, width, title, detail) {
      const card = s("rect", { x: left, y: 4, width, height: 70, rx: 12, class: "cut-phase" });
      phaseCards.push(card);
      return s("g", {}, card, head(left + 20, 30, title, { fill: blue }), small(left + 20, 58, detail));
    }

    const bDescription = small(24, 296, "");
    const bSpan = line(x(bLower), 269, x(initial), 269, amber, {
      class: "cut-interval cut-shrink cr-motion", "data-cr-chart-mark": "",
    });
    const bEnd = s("g", {
      id: "cut-branch-b-upper", class: "cut-upper cr-motion", "data-cr-chart-mark": "",
    }, circle(0, 269, 9, { fill: amber }));
    const bRouteLabel = label(1260, 348, "", { ...center, fill: amber });
    const reachability = label(1276, 389, "", { ...center, fill: blue });
    const description = s("desc", { id: uid("description") });
    const route = (id, d, color, classes) => s("path", {
      id, d, stroke: color, class: `cut-route ${classes}`, "marker-end": url(classes),
    });
    const arrow = (id, fill) => s("marker", {
      id: uid(id), viewBox: "0 0 12 12", refX: 11, refY: 6, markerWidth: 19, markerHeight: 19,
      markerUnits: "userSpaceOnUse", orient: "auto",
    }, s("path", { d: "M0 0 L12 6 L0 12 Z", fill }));

    const visual = s("svg", { viewBox: "0 0 1632 402", role: "img",
      "aria-labelledby": uid("title"), "aria-describedby": uid("description") },
      s("title", { id: uid("title") }, "Action-value bounds and two routes to the same belief"),
      description,
      s("defs", {}, arrow("cut-route-a", blue), arrow("cut-route-b", amber)),
      phase(24, 396, "1 / SAMPLE", "Visit the weighted successor"),
      label(459, 49, "→", { ...center, fill: muted }),
      phase(498, 595, "2 / BACK UP + UPDATE", "α-vector backup: lower · update: upper"),
      label(1132, 49, "→", { ...center, fill: muted }),
      phase(1171, 437, "3 / PRUNE", "Cut only a provably worse route"),
      line(24, 93, 1608, 93, "var(--rule)", { "stroke-width": 2 }),
      line(915, 107, 915, 392, "var(--rule)", { "stroke-width": 2 }),
      s("g", { "data-cr-chart": "" },
        head(24, 123, "ACTION-VALUE BOUNDS AT BELIEF b"),
        line(x(aLower), 153, x(aLower), 327, blue, { "stroke-width": 3, "stroke-dasharray": "7 7" }),
        small(x(aLower), 150, `A lower = ${aLower}`, { ...center, fill: blue }),
        label(24, 188, "Action A", { fill: blue }), small(24, 220, `[${aLower}, ${aUpper}]`),
        line(x(aLower), 194, x(aUpper), 194, blue, { class: "cut-interval" }),
        cap(aLower, 194, blue), cap(aUpper, 194, blue),
        label(24, 264, "Action B", { fill: amber }), bDescription, bSpan, cap(bLower, 269, amber), bEnd,
        line(x(0), 327, x(initial), 327, muted, { "stroke-width": 2 }),
        ticks(5).map(({ position, value }) => s("g", {},
          line(position, 327, position, 338, muted, { "stroke-width": 2 }),
          small(position, 369, value, center))),
        small(24, 369, "Action value")),
      s("g", { "data-cr-preview": "visual" },
      head(946, 123, "TWO ROUTES, ONE SUCCESSOR BELIEF"),
      route("cut-branch-route-a", "M1009 247 C1085 247 1090 184 1172 184 H1353 C1437 184 1443 247 1501 247", blue, "cut-route-a"),
      route("cut-branch-route-b", "M1009 247 C1085 247 1090 302 1172 302 H1353 C1437 302 1443 247 1501 247", amber, "cut-route-b"),
      label(1260, 163, "A · open", { ...center, fill: blue }),
      s("g", { class: "cut-seal" },
        circle(1260, 302, 18, { fill: "var(--paper)", stroke: amber, "stroke-width": 3 }),
        s("path", { d: "M1253 295 L1267 309 M1267 295 L1253 309", stroke: amber, "stroke-width": 4, "stroke-linecap": "round" })),
      bRouteLabel,
      circle(984, 247, 24, { fill: "var(--paper)", stroke: ink, "stroke-width": 4 }),
      label(984, 257, "b", center),
      circle(1535, 247, 29, { fill: "var(--paper)", stroke: blue, "stroke-width": 4 }),
      circle(1535, 247, 11, { fill: blue }),
      small(1599, 348, "Shared successor", end),
      reachability));

    let upper = initial;
    const hint = h("p", { class: "cut-hint", id: uid("hint") }, "Arrows · keypad: 5 prune / 6 tie / 0 reset");
    const sliderLabel = "B upper bound";
    const slider = rangeInput(sliderLabel, { min: bLower, max: initial, value: initial }, paint);
    slider.id = uid("upper");
    slider.setAttribute("aria-describedby", hint.id);
    const valueReadout = h("span", { class: "cut-value", "aria-hidden": "true" });
    const decision = h("strong");
    const detail = h("span");
    const status = h("output", { role: "status", "aria-live": "polite", "aria-atomic": "true" }, decision, detail);
    status.setAttribute("for", slider.id);
    const reset = h("button", { type: "button", onclick: () => paint(initial) }, "Reset");
    slider.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const value = event.code === "Numpad5" && event.key === "5" ? below
        : event.code === "Numpad6" && event.key === "6" ? tie
        : event.code === "Numpad0" && event.key === "0" ? initial : null;
      if (value === null) return;
      event.preventDefault();
      event.stopPropagation();
      paint(value);
    });
    const art = h("figure", { class: "cut-art" }, visual,
      h("div", { class: "cut-controls" },
        h("div", {}, h("label", { for: slider.id }, sliderLabel), valueReadout),
        h("div", {}, slider, hint), reset, status));

    function comparison() {
      const pruned = upper < aLower;
      return {
        pruned,
        relation: pruned ? "<" : upper === tie ? "=" : ">",
        outcome: pruned ? "Prune B" : "Keep B",
        explanation: pruned ? "Only route B is cut. The shared successor is still reachable via A."
          : upper === tie ? "A tie cannot rule B out. Both routes still reach the successor."
            : "B is not ruled out. Both routes still reach the successor.",
      };
    }

    function paint(value) {
      upper = value;
      const { pruned, relation, outcome, explanation } = comparison();
      slider.value = String(upper);
      valueReadout.textContent = String(upper);
      bDescription.textContent = `[${bLower}, ${upper}]`;
      bSpan.style.transform = `scaleX(${(x(upper) - x(bLower)) / (x(initial) - x(bLower))})`;
      bEnd.style.transform = `translateX(${x(upper)}px)`;
      art.dataset.pruned = String(pruned);
      bRouteLabel.textContent = pruned ? "B · pruned" : "B · open";
      reachability.textContent = pruned ? "Still reachable via A" : "Reachable via either route";
      const verdict = `${outcome} · ${upper} ${relation} ${aLower}`;
      if (decision.textContent !== verdict) {
        decision.textContent = verdict;
        detail.textContent = explanation;
      }
      description.textContent = `Synthetic action-value bounds: A from ${aLower} to ${aUpper}, B from ${bLower} to ${upper}. ${outcome}. ${explanation}`;
    }

    const math = mathButton("When can action B be pruned?", () => {
      const { pruned, relation, outcome, explanation } = comparison();
      return [
        { text: `${outcome}. Here are the current bounds: \`U_B\` is B’s upper bound and \`L_A\` is A’s lower bound on action value at this same belief.`,
          math: `U_B = ${upper}, L_A = ${aLower}` },
        { text: "SARSOP’s pruning test is strict: even B’s best possible value must be worse than A’s guaranteed value. Source: Kurniawati, Hsu and Lee, RSS 2008, PDF p. 5, §III-D.",
          math: "U_B < L_A" },
        { text: explanation, math: `${upper} ${relation} ${aLower}` },
        { text: pruned ? "Because both bounds are valid in this example, B’s true value must be strictly worse than A’s."
          : "The bounds do not prove B is worse; keep the route. They do not prove B is optimal either.",
          ...(pruned ? { math: "Q_B <= U_B < L_A <= Q_A" } : {}) },
        { text: "These inputs are SYNTHETIC. The paper backs up the lower bound with an α-vector (Algorithm 2, PDF p. 4) and maintains an upper bound separately; this lab only runs the comparison." },
      ];
    });
    const el = frame("Search / Bounds · SYNTHETIC", "Prune only when the bounds separate",
      "After choosing a weighted successor, sample it and tighten the bounds before pruning.",
      art, [math, h("span", {}, "Bound comparison only · not a POMDP solver"),
        h("a", { class: "sarsop-source", href: paper }, "RSS 2008 · PDF p. 5 · §III-D")]);

    return {
      group: "search", el, stepNav: true,
      notes: "What: After selecting a weighted successor, sample it, back up the lower bound with an α-vector, update the upper bound, then test for pruning with synthetic values.\nWhy: Only a strict separation proves B worse than A at this belief. Losing B’s route does not make their shared successor unreachable.\nWhen: Advance from 10 to the tie at 6, then to 5; try the B upper bound slider or reset to 10. This is a comparison, not a POMDP solver.",
      ...stepper(2, {
        el,
        describe: [
          "B’s upper bound slides from 10 to 6. It touches A’s lower bound, so keep both routes.",
          "B’s upper bound slides to 5, below A’s lower bound of 6. Only B’s route is pruned; A still reaches the shared successor.",
        ],
        onStep(step) {
          phaseCards.forEach((card, i) => card.toggleAttribute("data-current", i === step));
          paint([initial, tie, below][step]);
        },
      }),
    };
  },
});
