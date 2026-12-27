(() => {
  const id = "finale";
  const title = "A small good can make a large gap";
  const source = "§2, Thm. 2.1, pp. 126–127";
  const readouts = {
    waiting: "Cable waiting. Both teams are unenvied.",
    case: "Case tray: max envy 0 (below α = 3).",
    hub: "Hub tray: max envy 3 (at α = 3).",
  };
  const css = `
    .kit-board .kit-sheet { fill: var(--lab-panel); stroke: var(--lab-rule); stroke-width: 2; }
    .kit-board .kit-metal { fill: var(--lab-paper); stroke: var(--lab-rule); stroke-width: 2; }
    .kit-board .kit-route, .kit-board .kit-slot { fill: none; stroke: var(--lab-rule); stroke-width: 2.5; stroke-dasharray: 7 7; }
    .kit-board .kit-route { stroke-linecap: round; stroke-linejoin: round; }
    .kit-board .kit-corner, .kit-board .kit-score-rule { fill: none; stroke: var(--lab-rule); stroke-width: 2; }
    .kit-board .kit-index { font: 650 18px/1 var(--mono); letter-spacing: .13em; fill: var(--lab-ink); }
    .kit-board .kit-team { font: 800 38px/1 var(--sans); fill: var(--lab-ink); }
    .kit-board .kit-score { font: 800 42px/1 var(--sans); fill: var(--lab-ink); }
    .kit-board .kit-part { font: 700 20px/1 var(--mono); letter-spacing: .07em; fill: var(--lab-ink); }
    .kit-board .kit-icon { fill: none; stroke: currentColor; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .kit-board .kit-cable { color: var(--lab-cool); transition: transform 480ms cubic-bezier(.2,.68,.28,1); }
    .kit-board[data-choice="case"] .kit-cable { transform: translate(-163px, 268px); }
    .kit-board[data-choice="hub"] .kit-cable { transform: translate(340px, 268px); }
    .kit-board[data-choice="case"] .kit-case-tray { stroke: var(--lab-cool); stroke-width: 4; }
    .kit-board[data-choice="hub"] .kit-hub-tray { stroke: var(--lab-hot); stroke-width: 4; }
    .kit-board[data-choice="hub"] .kit-hub-score { fill: var(--lab-hot); }
    .kit-board .kit-link {
      fill: none; stroke: var(--lab-hot); stroke-width: 6; stroke-linecap: round;
      stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: opacity 160ms;
    }
    .kit-board[data-choice="hub"] .kit-link {
      stroke-dashoffset: 0; opacity: 1;
      transition: stroke-dashoffset 240ms 310ms, opacity 180ms 310ms;
    }
    .kit-board .kit-status { font: 730 26px/1 var(--sans); fill: var(--lab-cool); }
    .kit-board[data-choice="hub"] .kit-status { fill: var(--lab-hot); }
    @media (prefers-reduced-motion: reduce) {
      .kit-board .kit-cable, .kit-board .kit-link { transition: none !important; }
    }
  `;

  window.CracktroDeck.slide({
    id: "finale",
    scope: true,
    css,
    build: services => {
      const { h, s, stepper, frame, mathButton } = services;
      const box = (className, x, y, width, height, rx) => s("rect", { class: className, x, y, width, height, rx });
      const text = (className, x, y, value, anchor = "start") =>
        s("text", { class: className, x, y, "text-anchor": anchor }, value);
      const path = (className, d, attrs) => s("path", { class: className, d, ...attrs });
      const tile = (x, y, label, drawing) => s("g", { transform: `translate(${x} ${y})` },
        box("kit-metal", -72, -57, 144, 114, 12),
        s("g", { class: "kit-icon" }, drawing),
        text("kit-part", 0, 37, label, "middle"));

      const aValue = text("kit-score", 413, 320, "1", "middle");
      const bValue = text("kit-score kit-hub-score", 916, 320, "1", "middle");
      const outcome = text("kit-status", 515, 566, "", "middle");
      const tray = (kind, x, team, score, part) => s("g", {},
        box(`kit-metal kit-${kind}-tray`, x, 246, 443, 260, 22),
        path("kit-corner", `M${x + 22} 332h399 M${x + 22} 482h399`),
        path("kit-score-rule", `M${x + 323} 267v46`),
        text("kit-index", x + 27, 270, `${kind.toUpperCase()} TRAY`),
        text("kit-team", x + 26, 320, `Team ${team}`),
        text("kit-index", x + 371, 270, "VALUE", "middle"),
        score,
        box("kit-slot", x + 238, 343, 144, 114, 12),
        part);
      const visual = s("svg", { class: "kit-board", viewBox: "0 0 1030 620", role: "img" },
        box("kit-sheet", 10, 10, 1010, 600, 28),
        path("kit-corner", "M34 67V34h33 M963 34h33v33 M34 553v33h33 M963 586h33v-33"),
        text("kit-index", 515, 53, "NEXT GOOD", "middle"),
        box("kit-slot", 443, 75, 144, 114, 12),
        path("kit-route", "M515 192v15m0 0H265v25m-7-7 7 7 7-7 M515 207h250v25m-7-7 7 7 7-7"),
        tray("case", 42, "A", aValue, tile(180, 400, "CASE", [
          s("rect", { x: -37, y: -32, width: 74, height: 42, rx: 7 }),
          path("", "M-13 -32v-7h26v7 M-37 -14h74 M-16 -17v8 M16 -17v8"),
        ])),
        tray("hub", 545, "B", bValue, tile(683, 400, "HUB", [
          s("rect", { x: -36, y: -34, width: 73, height: 48, rx: 8 }),
          s("circle", { cx: -22, cy: -20, r: 2, fill: "currentColor" }),
          s("circle", { cx: -11, cy: -20, r: 2, fill: "currentColor" }),
          path("", "M9 -5H24 M37 -20h12v20H37 M49 -10h5"),
        ])),
        s("g", { transform: "translate(515 132)" },
          s("g", { class: "kit-cable" },
            tile(0, 0, "CABLE", [
              path("", "M-25 -17H0c16 0 16-15 29-15h4c14 0 14 22 1 22H9"),
              s("rect", { x: -44, y: -27, width: 19, height: 20, rx: 3 }),
              path("", "M-44 -21h-7v8h7 M9 -15H-2v10H9"),
            ]))),
        path("kit-link", "M737 390h67v-7", { pathLength: 1 }),
        outcome);

      let choice = "waiting";
      const readout = h("p", { class: "lab-readout", role: "status", "aria-atomic": "true" });
      const button = (kind, key, label) => h("button", {
        type: "button", "data-tray": kind, "aria-keyshortcuts": key, "aria-pressed": "false",
        onclick: () => select(kind),
      }, label);
      const caseButton = button("case", "A", "Case tray");
      const hubButton = button("hub", "B", "Hub tray");
      function paint(kind) {
        choice = kind;
        const hub = kind === "hub";
        visual.dataset.choice = kind;
        bValue.textContent = hub ? "4" : "1";
        outcome.textContent = hub ? "A → B: envy 3" : kind === "case" ? "A = B: no envy" : "A = B: both eligible";
        const state = kind === "waiting" ? "The cable is waiting. The case and the hub are each worth 1."
          : hub ? "The cable connects to the hub. Team A’s kit is worth 1 and Team B’s is worth 4."
            : "The cable joins the case but makes no connection. Both kits are worth 1.";
        visual.setAttribute("aria-label", `Synthetic kit puzzle. ${state}`);
        if (readout.textContent !== readouts[kind]) readout.textContent = readouts[kind];
        caseButton.setAttribute("aria-pressed", String(kind === "case"));
        hubButton.setAttribute("aria-pressed", String(hub));
      }

      const math = mathButton("The cable and the envy cap", () => [
        {
          text: `Current choice: ${readouts[choice]}`,
          math: choice === "hub" ? "4 - 1 = 3 = alpha" : choice === "case" ? "1 - 1 = 0 < alpha" : "v({c}) = v({h}) = 1",
        },
        {
          text: "Both teams use the same monotone rule. The empty kit is worth 0. A kit with hub h and cable k is worth 4; every other nonempty kit, including any singleton, is worth 1. Team A starts with case c and Team B with hub h, so both are unenvied and either may receive k.",
          math: ["v(∅) = 0", "v({c}) = v({h}) = v({k}) = 1", "v({h,k}) = v({c,h,k}) = 4"],
        },
        {
          text: "Give the cable to A (case): the kits tie at 1. Give it to B (hub): A envies B by 3; B does not envy A. Both outcomes satisfy the cap.",
          math: ["v({c,k}) - v({h}) = 1 - 1 = 0", "v({h,k}) - v({c}) = 4 - 1 = 3"],
        },
        {
          text: "α is the greatest gain from adding one good to any bundle. From the empty kit the gain is 1. From any nonempty kit the gain is at most 4 − 1 = 3, reached by completing the hub–cable pair.",
          math: "alpha = max_(S, g ∉ S) (v(S ∪ {g}) - v(S)) = 4 - 1 = 3",
        },
        {
          text: "Proof locator: Lipton et al., EC 2004, §2, Theorem 2.1 (printed pp. 126–127). Nobody envies the recipient before the gift, so even after adding up to α of value in another team’s eyes, their new envy cannot exceed α.",
        },
      ]);

      const el = frame({
        id, kicker: "THE PAYOFF PUZZLE", title, synthetic: true, source,
        lead: "Both trays are unenvied. Where should the cable go?",
        visual,
        detail: [
          h("p", {}, "Both teams value a nonempty kit at 1 unless it has both hub and cable. Then it’s worth 4."),
          h("div", { class: "lab-actions", role: "group", "aria-label": "Place the cable" }, caseButton, hubButton),
          h("p", { class: "lab-toggle-hint" }, "A / B to try either tray"),
          readout,
          math,
        ],
      });
      const stepped = stepper(2, {
        el: visual,
        onStep: step => paint(["waiting", "case", "hub"][step]),
        describe: [readouts.case, readouts.hub],
      });
      function select(kind) {
        const target = kind === "case" ? 1 : 2;
        const controller = window.CracktroDeck.deck();
        while (stepped.current() !== target) {
          if (!controller.step(Math.sign(target - stepped.current()))) break;
        }
      }
      return {
        el,
        group: "finale",
        notes: "What: A synthetic cable allocation with two eligible recipients and two different envy outcomes.\nWhy: The cap α is the largest marginal gain, not the largest singleton value; it bounds envy without choosing an envy-minimizing outcome.\nWhen: Ask for a prediction before moving the cable. Step once to the case (envy 0), then once to the hub (envy 3). Let the connector finish drawing, then compare both outcomes to the cap.",
        ...stepped,
        onKey(event) {
          if (event.altKey || event.ctrlKey || event.metaKey || event.target?.closest?.("input, textarea, select, [contenteditable]")) return false;
          const key = event.key.toLowerCase();
          if (key !== "a" && key !== "b") return false;
          if (!event.repeat) select(key === "a" ? "case" : "hub");
          return true;
        },
      };
    },
  });
})();
