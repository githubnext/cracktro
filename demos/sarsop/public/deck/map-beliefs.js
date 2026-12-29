window.CracktroDeck.slide({
  id: "map-beliefs",
  scope: true,
  css: `
    .mb-map { font-family:var(--sans); fill:var(--ink); }
    .mb-field { fill:color-mix(in srgb,var(--muted) 5%,var(--paper)); stroke:var(--rule); stroke-width:2.5; }
    .mb-reachable,.mb-alternate { --mb-ink:var(--amber); }
    .mb-optimal,.mb-retained { --mb-ink:var(--blue); }
    .mb-region,.mb-trace,.mb-node {
      opacity:0;
      --cr-tween:opacity 400ms ease;
    }
    .mb-region { fill:color-mix(in srgb,var(--mb-ink) 10%,var(--paper)); stroke:var(--mb-ink); stroke-width:2.5; }
    .mb-region.mb-reachable { stroke-dasharray:10 8; }
    .mb-trace {
      fill:none; stroke:var(--mb-ink); stroke-width:6; stroke-linecap:round;
      stroke-dasharray:1 1; stroke-dashoffset:1;
      --cr-tween:stroke-dashoffset 430ms ease-out var(--mb-delay,0ms), opacity 260ms ease-out;
    }
    .mb-observation { --mb-delay:330ms; }
    .mb-end { fill:var(--paper); stroke:var(--mb-ink); stroke-width:5; }
    .mb-choice { fill:var(--mb-ink); }
    .mb-node { --cr-tween:opacity 240ms ease; }
    :where([data-step="1"]) .mb-choice { --cr-tween:opacity 240ms ease 210ms; }
    :where([data-step="1"]) .mb-end { --cr-tween:opacity 240ms ease 550ms; }
    .mb-closed { fill:none; stroke:var(--paper); stroke-width:4; stroke-linecap:round; }
    .mb-tag { fill:var(--mb-ink); font:750 31px/1 var(--mono); }
    .mb-copy { font-size:30px; font-weight:680; }
    .mb-detail { fill:var(--muted); font-size:26px; }
    .mb-start { fill:var(--paper); stroke:var(--blue); stroke-width:4; }
    .mb-pin { fill:var(--blue); }
    .mb-after,.mb-final { visibility:hidden; }
    :is([data-step="1"],[data-step="2"],[data-cr-reframe]) .mb-after,
    :is([data-step="2"],[data-cr-reframe]) .mb-final { visibility:visible; }
    :is([data-step="1"],[data-step="2"],[data-cr-reframe]) .mb-initial,
    :is([data-step="2"],[data-cr-reframe]) .mb-before { visibility:hidden; }
    :is([data-step="1"],[data-step="2"],[data-cr-reframe]) :is(.mb-region.mb-reachable,.mb-trace,.mb-node),
    :is([data-step="2"],[data-cr-reframe]) .mb-region.mb-optimal { opacity:1; }
    :is([data-step="1"],[data-step="2"],[data-cr-reframe]) .mb-trace { stroke-dashoffset:0; }
    :is([data-step="2"],[data-cr-reframe]) .mb-alternate .mb-trace {
      stroke-width:3.5; stroke-dasharray:.034 .026; opacity:.7;
    }
    :is(.cr-still,.still,.motion-off) :is(.mb-region,.mb-trace,.mb-node),
    [data-cr-reframe] :is(.mb-region,.mb-trace,.mb-node) { --cr-tween:none; }
    @media (prefers-reduced-motion:reduce) {
      .mb-map :is(.mb-region,.mb-trace,.mb-node) { --cr-tween:none; }
    }
  `,
  build: ({ h, s, svgLabel, stepper, mathButton, frame }) => {
    const label = svgLabel();
    const text = (x, y, value, className = "mb-copy", anchor) =>
      label(x, y, value, { class: className, ...(anchor ? { "text-anchor": anchor } : {}) });
    const ring = (cx, cy) => s("circle", { class: "mb-end mb-node cr-motion", cx, cy, r: 10 });
    const trace = (d, observation = false) => s("path", {
      class: `mb-trace cr-motion${observation ? " mb-observation" : ""}`, d,
      pathLength: 1, "data-cr-chart-mark": "",
    });
    const choice = (x, y) => s("rect", {
      class: "mb-choice mb-node cr-motion", x: x - 10, y: y - 10, width: 20, height: 20,
      transform: `rotate(45 ${x} ${y})`, rx: 2,
    });
    const histories = s("g", { "data-cr-preview": "visual" },
      s("path", {
        class: "mb-region mb-reachable cr-motion",
        d: "M218 197C237 147 292 103 373 103H1379C1473 103 1517 160 1530 228L1550 359C1562 437 1497 484 1410 484H378C276 484 208 440 190 358C176 294 190 249 218 197Z",
      }),
      s("path", {
        class: "mb-region mb-optimal cr-motion",
        d: "M245 287C260 255 317 246 372 247C487 249 588 260 693 253C821 246 933 226 1081 225H1358C1429 225 1476 282 1476 345V391C1476 432 1434 461 1367 461H338C272 461 228 427 226 381C224 349 229 320 245 287Z",
      }),
      text(322, 148, "R(b₀)", "mb-tag mb-reachable mb-after"),
      text(552, 425, "R*(b₀)", "mb-tag mb-optimal mb-final"),
      s("g", { class: "mb-alternate" },
        trace("M367 319C504 319 535 199 722 199"),
        trace("M722 199H1108", true),
        choice(722, 199),
        ring(1108, 199),
        s("path", { class: "mb-closed mb-final", d: "M717 204L727 194" }),
        text(695, 184, "Alternate action", "mb-copy mb-after mb-before", "end"),
        text(695, 184, "Nonoptimal action", "mb-copy mb-final", "end")),
      s("g", { class: "mb-retained" },
        trace("M367 319C494 319 567 329 722 329"),
        trace("M722 329C872 329 966 278 1108 278", true),
        trace("M722 329C872 329 966 390 1108 390", true),
        choice(722, 329),
        ring(1108, 278),
        ring(1108, 390),
        text(696, 298, "Another action", "mb-copy mb-after mb-before", "end"),
        text(696, 298, "Optimal action", "mb-copy mb-final", "end"),
        text(1141, 288, "Possible observation", "mb-copy mb-after"),
        text(1141, 400, "Rare, but possible", "mb-copy mb-after")),
      s("circle", { class: "mb-start", cx: 367, cy: 319, r: 17 }),
      s("circle", { class: "mb-pin", cx: 367, cy: 319, r: 7 }),
      text(367, 373, "b₀ · start belief", "mb-copy", "middle"),
    );
    const art = s("svg", {
      class: "mb-map", viewBox: "0 0 1632 520", role: "img", "data-cr-chart": "",
      "aria-label": "Schematic belief histories begin at a fixed b₀. Taking any action and following all possible observations reaches R(b₀), within B. R*(b₀) is nested inside R(b₀) and takes the union across all optimal policies. In the example, the nonoptimal action is not followed; the optimal action can still lead to a rare observation.",
    },
    s("rect", { class: "mb-field", x: 8, y: 10, width: 1616, height: 500, rx: 24 }),
    text(42, 64, "B", "mb-copy"),
    text(81, 64, "All beliefs", "mb-detail"),
    histories,
    text(445, 148, "Any actions · possible observations", "mb-detail mb-after"),
    text(698, 425, "Union over all optimal policies", "mb-detail mb-final"),
    text(1141, 209, "Possible observation", "mb-detail mb-after"),
    text(367, 406, "70% clear, 30% blocked", "mb-detail", "middle"),
    text(934, 316, "Which beliefs can follow from here?", "mb-copy mb-initial", "middle"));

    const math = mathButton("Beliefs, policies, and reachable sets", [
      { text: "A belief assigns probabilities to the hidden states s in S. A policy takes a belief and prescribes an action.",
        math: ["b(s) >= 0, sum_(s ∈ S) b(s) = 1", "pi : B -> A"] },
      { text: "From b₀, R allows any action and any observation with positive probability given the current belief and action. The starting belief is included without taking a step." },
      { text: "With an optimal policy, the policy prescribes the actions, but the observations still branch. R* takes the union over all optimal policies, not just one.",
        math: ["R^∗(b_0) = ⋃_(pi^∗) R_(pi^∗)(b_0)", "B ⊇ R(b_0) ⊇ R^∗(b_0)"] },
    ]);
    const el = frame(
      "02 / Belief space",
      "A policy chooses actions, not outcomes",
      "A belief assigns probabilities to hidden states. A policy maps each belief to an action.",
      art,
      [math, h("span", {}, "Schematic, not to scale or from a solved model. SARSOP aims to sample near the unknown R*(b₀).")],
    );
    return {
      group: "belief",
      el,
      notes: "What: Example histories from one fixed belief distinguish reachability from optimal reachability.\nWhy: Optimal policies constrain action choices; even rare possible observations still count. Routes and regions are schematic, not solutions.\nWhen: After the alternate-route hook, before the four planning problems.",
      ...stepper(2, {
        el,
        describe: [
          "From b₀, reveal R(b₀): any actions and all possible observations count. The drawn histories are examples.",
          "Reveal R*(b₀): the nonoptimal action is not followed, but the rare observation still branches from the optimal action. Take the union across all optimal policies.",
        ],
      }),
    };
  },
});
