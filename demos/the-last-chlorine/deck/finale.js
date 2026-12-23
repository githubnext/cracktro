window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .lc-finale-stage { display: grid; width: 100%; height: 100%; grid-template-columns: minmax(0, .86fr) minmax(0, 1.14fr); gap: 48px; align-items: stretch; }
    .lc-finale-reports { display: grid; grid-template-rows: 1fr 1fr auto; min-width: 0; align-self: stretch; }
    .lc-finale-report { display: grid; align-content: center; gap: 12px; padding: 18px 0; border-top: 2px solid var(--lc-line); }
    .lc-finale-report h3 { margin: 0; font: 700 24px/1.1 var(--lc-mono); color: var(--lc-muted); letter-spacing: .12em; }
    .lc-finale-report p { margin: 0; color: var(--lc-ink); font-size: 37px; line-height: 1.17; }
    .lc-finale-report p + p { font-size: 28px; color: var(--lc-muted); }
    .lc-finale-report p strong { color: var(--lc-ink); }
    .lc button.lc-finale-toggle { justify-self: start; padding: 13px 22px; min-width: 260px; border-color: var(--lc-cyan); background: var(--lc-deep); }
    .lc button.lc-finale-toggle:is(:hover, :focus-visible) { background: var(--lc-cyan); color: var(--lc-deep); }
    .cr-still .lc-finale-toggle { visibility: hidden; }
    .lc-finale-viz { margin: 0; display: grid; grid-template-rows: minmax(0, 1fr) 74px; gap: 9px; min-width: 0; min-height: 0; }
    .lc-finale-lock { display: block; width: 100%; height: 100%; }
    .lc-finale-punch { align-self: center; margin: 0; color: var(--lc-ink); font-size: 53px; font-weight: 750; line-height: 1; letter-spacing: -.025em; }
    .lc-finale-punch strong { color: var(--lc-amber); }
    .lc-finale-punch[hidden] { display: none; }
    .lc-finale-hold { opacity: 0; }
    .slide[data-step="1"] .lc-finale-hold { opacity: 1; }
    .slide.active[data-step="1"]:not(.cr-still) .lc-finale-hold { animation: lc-finale-mark .52s ease-out backwards paused; }
    html.motion-off .slide.active[data-step="1"] .lc-finale-hold { animation: none; }
    @media (prefers-reduced-motion: reduce) {
      .slide.active[data-step="1"] .lc-finale-hold { animation: none; }
    }
    @keyframes lc-finale-mark { from { opacity: 0; stroke-dashoffset: 1; } to { opacity: 1; stroke-dashoffset: 0; } }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const amber = "var(--lc-amber)";
    const cyan = "var(--lc-cyan)";
    const ink = "var(--lc-ink)";
    const muted = "var(--lc-muted)";
    const deep = "var(--lc-deep)";
    const line = "var(--lc-line)";
    const path = (d, attrs = {}) => s("path", { d, fill: "none", ...attrs });
    const label = (x, y, text, fill = ink, attrs = {}) =>
      s("text", { x, y, fill, "font-family": "var(--lc-mono)", "font-size": 24, "font-weight": 700, ...attrs }, text);
    const hull = (x, y, color, tag = false) => s("g", { transform: `translate(${x} ${y})` },
      path("M-24 -6H24 M-24 6H24", { stroke: color, "stroke-width": 4 }),
      ...[-30, 30].map(cx => s("circle", { cx, r: 20, fill: deep, stroke: color, "stroke-width": 5 })),
      tag ? s("g", {},
        path("M-30 -20Q-30 -61 14 -61", { stroke: amber, "stroke-width": 4 }),
        s("circle", { cx: 30, cy: -61, r: 24, fill: deep, stroke: amber, "stroke-width": 4 }),
        label(30, -53, "Cl", amber, { "text-anchor": "middle" })) : null);

    const lock = s("svg", {
      class: "lc-finale-lock", viewBox: "0 0 950 430", role: "img",
      "aria-label": "Sketch of hypothetical report B. Traced ethylene is on the far side of the lock, but a vinyl chloride unit with its chlorine tag is still on the near side.",
    },
      label(30, 37, "REPORT B / AT THE LAST LOCK", muted, { "letter-spacing": ".08em" }),
      s("g", { stroke: line, opacity: .45, "stroke-width": 2 },
        ...[0, 1, 2].map(i => path(`M24 ${97 + i * 14}H232Q362 ${97 + i * 14} 425 ${165 + i * 10} M517 ${338 + i * 12}Q607 ${387 - i * 16} 702 ${381 + i * 13}H918`))),
      path("M24 147H232C350 147 398 203 477 203H510V292H477C393 292 350 355 232 355H24Z", { fill: deep, stroke: line, "stroke-width": 3 }),
      path("M501 203H527C613 203 624 146 720 146H827C886 146 923 191 923 247S886 350 827 350H720C624 350 613 292 527 292H501Z", { fill: deep, stroke: cyan, "stroke-width": 3, "stroke-opacity": .56 }),
      path("M524 203C613 203 624 146 720 146H827C886 146 923 191 923 247S886 350 827 350H720C624 350 613 292 524 292Z", { fill: cyan, "fill-opacity": .07 }),
      path("M30 247H437", { stroke: line, "stroke-width": 2, "stroke-dasharray": "5 13" }),
      path("M531 247H735 M818 247H908", { stroke: cyan, "stroke-opacity": .45, "stroke-width": 2, "stroke-dasharray": "5 13" }),
      hull(398, 247, amber, true),
      hull(777, 247, cyan),
      s("g", {},
        s("rect", { x: 479, y: 184, width: 39, height: 128, rx: 5, fill: deep, stroke: amber, "stroke-width": 3 }),
        s("rect", { x: 491, y: 194, width: 15, height: 108, rx: 3, fill: amber }),
        ...[218, 243, 268].map(y => path(`M491 ${y + 13}L506 ${y}`, { stroke: deep, "stroke-width": 4 }))),
      path("M398 283V371H268 M777 281V371H677", { stroke: line, "stroke-width": 2 }),
      label(268, 404, "VINYL CHLORIDE", amber),
      label(677, 404, "TRACED ETHYLENE", cyan),
      path("M159 95H299L365 156Q399 127 448 151Q483 172 465 223Q450 284 398 294Q339 294 328 250", {
        class: "lc-finale-hold", stroke: amber, "stroke-width": 3, "stroke-linecap": "round", pathLength: 1, "stroke-dasharray": "1 1",
      }),
      label(159, 83, "STILL HERE", amber, { class: "lc-finale-hold" }));

    const report = (letter, headline, detail) => h("section", { class: "lc-finale-report" },
      h("h3", {}, `Report ${letter}`),
      h("p", {}, headline),
      h("p", {}, detail));
    const toggle = h("button", { class: "lc-finale-toggle", type: "button" }, "Reveal answer");
    const punch = h("figcaption", { class: "lc-finale-punch", hidden: true },
      "Gone does not mean ", h("strong", {}, "finished."));
    const readout = lcReadout();
    const el = lcFrame({
      kicker: "Hypothetical lab reports",
      title: "Which report proves complete conversion?",
      lead: "In both reports, the starting solvent is absent.",
      visual: h("div", { class: "lc-finale-stage" },
        h("div", { class: "lc-finale-reports" },
          report("A", "Ethylene was present at baseline.", "No tracer links it to the solvent."),
          report("B", "The solvent's tag reached ethylene.", h("strong", {}, "Vinyl chloride remains.")),
          toggle),
        h("figure", { class: "lc-finale-viz" }, lock, punch)),
      readout: readout.el,
      source: "Discussion, p. 2150 · laboratory study; reports are hypothetical",
    });
    const step = stepper(1, {
      el,
      describe: ["Neither proves complete conversion. Report A does not establish where its ethylene came from. Report B verifies that some solvent became ethylene, but vinyl chloride remains."],
      onStep(i, _total, { instant }) {
        const revealed = i === 1;
        punch.hidden = !revealed;
        toggle.textContent = revealed ? "Reset question" : "Reveal answer";
        readout.set(revealed
          ? "Neither. A leaves origin unverified. B verifies some conversion, but vinyl chloride remains."
          : "Check what each report says about where the ethylene came from and what remains.", !instant);
      },
    });
    toggle.addEventListener("click", () => window.CracktroDeck.deck()?.step(step.current() ? -1 : 1));
    return {
      el, group: "finale", ...step,
      notes: "What: These reports are hypothetical, not paper data. A gives disappearance but no proof of product origin. B establishes origin for some ethylene, but residual vinyl chloride rules out complete conversion.\nWhy: Freedman & Gossett (1989), Abstract, p. 2144; Discussion, p. 2150 (PMC203047). The tracer linked solvent carbon to ethylene in the laboratory cultures, but no bottle cleared all its vinyl chloride. That is not evidence of field cleanup.\nWhen: Give the audience time to choose. Next or Reveal answer opens the same feedback; Back or Reset question restores the exercise. Pause on the orange lock and leave the takeaway up.",
    };
  },
});
