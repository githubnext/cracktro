window.CracktroDeck.slide({
  id: "try-a-misreport",
  scope: true,
  css: `
    .report-board { fill: var(--lab-panel); stroke: var(--lab-rule); stroke-width: 2; }
    .report-ink { fill: var(--lab-ink); }
    .report-hot { fill: var(--lab-hot); }
    .report-cool { fill: var(--lab-cool); }
    .report-title { font: 740 32px var(--sans); }
    .report-label { font: 650 21px var(--mono); letter-spacing: .045em; }
    .report-number { font: 750 29px var(--mono); }
    .report-rule { stroke: var(--lab-rule); stroke-width: 2; }
    .report-beam { stroke: var(--lab-ink); stroke-width: 7; stroke-linecap: round; }
    .report-pan-line { stroke: var(--lab-ink); stroke-width: 2; fill: none; }
    .report-beam, .report-pan, .report-token { transition: transform 540ms cubic-bezier(.2,.63,.23,1); }
    .report-bar { fill: var(--lab-cool); transition: transform 480ms cubic-bezier(.2,.63,.23,1), fill 260ms ease; }
    .report-bar.is-altered { fill: var(--lab-hot); }
    .report-token-disc { fill: var(--lab-hot); stroke: var(--lab-paper); stroke-width: 3; }
    .report-token-print { fill: var(--lab-paper); }
    .report-context { font-size: 25px; }
    .cr-still :is(.report-bar, .report-beam, .report-pan, .report-token) { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      .report-bar, .report-beam, .report-pan, .report-token { transition: none; }
    }
  `,
  build: ({ h, s, frame, stepper, mathButton }) => {
    const names = ["A", "B"];
    const goods = ["X", "Y"];
    const truthful = [[6, 3, 1], [3, 6, 1]];
    const decimal = tenths => (tenths / 10).toFixed(1);
    const phaseButton = h("button", { type: "button" }, "Try the misreport");
    const mirrorButton = h("button", { type: "button", "aria-pressed": "false" }, "Swap starting roles");
    const phaseLabels = ["Try the misreport", "Move the token", "Undo token move"];
    const readout = h("p", { class: "lab-readout", role: "status" });
    const text = (x, y, cls, caption = "", attrs) => s("text", { x, y, class: cls, ...attrs }, caption);
    const cells = names.map((_, i) => [360, 553, 746].map(x => {
      const y = 137 + i * 72;
      const label = text(x, y, "report-ink report-number");
      const bar = s("rect", { width: 120, height: 7, rx: 3.5, class: "report-bar", "data-cr-chart-mark": "" });
      const mark = s("g", {},
        label, s("line", { x1: x, x2: x + 120, y1: y + 14, y2: y + 14, class: "report-rule" }),
        s("g", { transform: `translate(${x} ${y + 10})` }, bar));
      return { label, bar, mark };
    }));
    const flags = names.map((_, i) => text(142, 136 + i * 72, "report-hot report-label"));
    const panX = [240, 790];
    const weights = names.map(() => text(158, 58, "report-ink report-title", "", { "text-anchor": "end" }));
    const utilityLabels = names.map(() => text(-155, 113, "report-ink report-label"));
    const pans = names.map((name, i) => s("g", { class: "report-pan" },
      s("path", { d: "M0 0 L-78 25 M0 0 L78 25", class: "report-pan-line" }),
      s("rect", { x: -180, y: 25, width: 360, height: 108, rx: 18, class: "report-board" }),
      text(-155, 58, "report-ink report-label", `${name}’S BUNDLE`),
      text(-155, 85, "report-cool report-label", `GOOD ${goods[i]}`),
      weights[i], utilityLabels[i]));
    const beam = s("line", { x1: 240, x2: 790, y1: 365, y2: 365, class: "report-beam" });
    const token = s("g", { class: "report-token" },
      s("rect", { x: -51, y: -17, width: 102, height: 30, rx: 15, class: "report-token-disc" }),
      text(0, 5, "report-token-print report-label", "TOKEN", { "text-anchor": "middle" }));
    const balanceTitle = text(515, 307, "report-ink report-title", "", { "text-anchor": "middle" });
    const check = text(515, 587, "report-label", "", { "text-anchor": "middle" });
    const svg = s("svg", { viewBox: "0 0 1030 620", role: "img" },
      s("g", { "data-cr-chart": "" },
        s("rect", { x: 10, y: 10, width: 1010, height: 247, rx: 20, class: "report-board" }),
        text(39, 58, "report-ink report-title", "Reported values"),
        ...["GOOD X", "GOOD Y", "TOKEN"].map((label, i) => text(360 + i * 193, 72, "report-ink report-label", label)),
        ...names.map((name, i) => s("g", {},
          text(39, 137 + i * 72, "report-ink report-number", name), flags[i],
          ...cells[i].map(({ mark }) => mark)))),
      balanceTitle,
      s("path", { d: "M515 365 L473 525 H557 Z", class: "report-board" }),
      beam,
      s("circle", { cx: 515, cy: 365, r: 9, class: "report-ink" }),
      ...pans, token, check);
    let liar = 0;
    const el = frame({
      id: "try-a-misreport",
      kicker: "THE INCENTIVES",
      title: "Envy-freeness can reward a misreport",
      lead: "Each person gets their favorite. Who can win the extra token?",
      detail: [
        h("div", { class: "lab-actions" }, phaseButton, mirrorButton),
        readout,
        h("p", { class: "report-context" }, "An original illustration of Theorem 4.1, not the paper’s inputs. Swap roles to test the other starting split."),
        mathButton("Why must the token move?", () => {
          const player = names[liar], other = names[1 - liar];
          const good = goods[liar], otherGood = goods[1 - liar];
          return [
            { text: `Current setup: ${other} starts with the token. If ${player} misreports, taking the token raises ${player}’s true utility from 0.6 to 0.7.`, math: "0.6 + 0.1 = 0.7" },
            { text: "Each row adds to 1. With two players, you have no envy exactly when you value your own bundle at least one half. Truthfully each player values their favorite at 0.6 and the token at 0.1, so either can start with the token." },
            { text: `${player} reports 0.4 for ${good}, 0.5 for ${otherGood}, and 0.1 for the token. ${other} still needs ${otherGood}: ${good} plus the token is worth just 0.4 to ${other}.` },
            { text: `So ${player} still gets ${good}. Under the new report, ${good} alone is below half, but ${good} plus the token is exactly half. ${other} is still above half with ${otherGood} alone, making this the unique reported envy-free split.`, math: "0.4 < 1/2 = 0.4 + 0.1" },
            { text: "Swapping the starting roles mirrors the same argument. Theorem 4.1 rules out truthfulness for minimum envy or envy-freeness whenever possible." },
          ];
        }),
      ],
      visual: svg,
      source: "§4, Thm. 4.1, p. 130",
      synthetic: true,
    });
    const describe = i => {
      const player = names[liar];
      const good = goods[liar];
      return [
        `Both are envy-free. ${names[1 - liar]} gets the token; ${player} gets true utility 0.6.`,
        `${player} reports 0.4 for ${good} and 0.5 for ${goods[1 - liar]}. The token stays at 0.1.`,
        `The token makes both bundles worth 0.5 to ${player} on paper. ${player}’s true utility rises from 0.6 to 0.7.`,
      ][i];
    };
    const reported = (i, player, good) => i === 0 || player !== liar ? truthful[player][good]
      : good === 2 ? truthful[player][good] : good === player ? 4 : 5;
    const paint = i => {
      const holder = i === 2 ? liar : 1 - liar;
      const passes = i !== 1;
      const verdict = i === 0 ? "TRUTHFUL SPLIT: NO ENVY" : passes ? "NEW SPLIT: NO REPORTED ENVY" : "OLD SPLIT: REPORTED ENVY";
      check.textContent = verdict;
      check.classList.toggle("report-hot", !passes);
      check.classList.toggle("report-cool", passes);
      balanceTitle.textContent = `How ${names[liar]} values each bundle on paper`;
      const values = names.map((_, j) => reported(i, liar, j) + (j === holder ? reported(i, liar, 2) : 0));
      const tilt = Math.sign(values[1] - values[0]) * 6;
      beam.style.transform = `translate(515px,365px) rotate(${tilt}deg) translate(-515px,-365px)`;
      const panY = panX.map(x => 365 + (x - 515) * Math.sin(tilt * Math.PI / 180));
      token.style.transform = `translate(${panX[holder] + 67}px,${panY[holder] + 79}px)`;
      cells.forEach((row, j) => {
        const altered = i > 0 && j === liar;
        flags[j].textContent = altered ? "MISREPORT" : "";
        pans[j].style.transform = `translate(${panX[j]}px,${panY[j]}px)`;
        weights[j].textContent = decimal(values[j]);
        weights[j].classList.toggle("report-hot", !passes && altered);
        const utility = decimal(truthful[j][j] + (j === holder ? truthful[j][2] : 0));
        const gain = altered && i === 2;
        utilityLabels[j].textContent = gain ? `TRUE UTILITY ${decimal(truthful[j][j])} → ${utility}` : `TRUE UTILITY ${utility}`;
        utilityLabels[j].classList.toggle("report-hot", gain);
        row.forEach(({ label, bar }, k) => {
          const value = reported(i, j, k);
          label.textContent = decimal(value);
          bar.style.transform = `scaleX(${value / 10})`;
          bar.classList.toggle("is-altered", altered && k !== 2);
        });
      });
      phaseButton.textContent = phaseLabels[i];
      mirrorButton.setAttribute("aria-pressed", String(liar === 1));
      readout.textContent = describe(i);
      svg.setAttribute("aria-label", `${names[holder]} holds the token. ${describe(i)}`);
    };
    const steps = stepper(2, { el, describe, onStep: paint });
    const reset = (dir = 1) => {
      liar = 0;
      steps.reset(dir);
    };
    phaseButton.addEventListener("click", () => window.CracktroDeck.deck().step(steps.current() === 2 ? -1 : 1));
    mirrorButton.addEventListener("click", () => {
      liar = 1 - liar;
      paint(steps.current());
    });
    return {
      el, group: "incentives", stepNav: true,
      notes: "What: A synthetic one-token witness for Theorem 4.1. The player who starts without the token benefits by misreporting.\nWhy: Enforcing reported envy-freeness can make honesty a worse choice.\nWhen: Pause when the reported envy appears, then move the token. Swap starting roles to show that the tie-break does not help.",
      ...steps,
      enter: reset,
      reset,
    };
  },
});
