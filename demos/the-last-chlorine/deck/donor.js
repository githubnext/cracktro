window.CracktroDeck.slide({
  id: "donor",
  scope: true,
  css: `
    .lc-donor-board {
      display:grid; grid-template-columns:1.13fr 1fr; gap:26px;
      width:100%; min-width:0; color:var(--lc-ink);
    }
    .lc-donor-panel {
      display:flex; flex-direction:column; gap:18px; min-width:0;
      padding:24px 28px; border:1px solid var(--lc-line); border-radius:14px;
      background:var(--lc-deep);
    }
    .lc-donor-index, .lc-donor-label {
      color:var(--lc-muted); font:700 19px/1.3 var(--lc-mono); letter-spacing:.08em;
      text-transform:uppercase;
    }
    .lc-donor-panel h3 { margin:4px 0 0; font-size:35px; line-height:1.12; }
    .lc-donor-signals {
      display:grid; grid-template-columns:1fr 1fr 1fr; align-items:center;
      gap:10px 12px; min-width:0;
    }
    .lc-donor-column { font-size:22px; font-weight:700; line-height:1.12; }
    .lc-donor-signal { font-size:24px; font-weight:700; line-height:1.12; }
    .lc-donor-signal span {
      display:block; margin-top:5px; color:var(--lc-muted); font-size:18px; font-weight:400;
    }
    .lc-donor-cell {
      display:flex; align-items:center; gap:9px; min-height:76px; padding:8px 12px;
      border:1px dashed var(--lc-line); border-radius:8px;
    }
    .lc-donor-cell.is-shown { border-style:solid; }
    .lc-donor-status {
      opacity:0; transform:translateX(-12px); --cr-tween:opacity .32s ease, transform .38s ease;
      display:flex; align-items:center; gap:9px; font-size:21px; font-weight:700; line-height:1.12;
    }
    .lc-donor-cell.is-shown .lc-donor-status { opacity:1; transform:none; }
    .lc-donor-status svg { flex:none; width:45px; height:38px; overflow:visible; color:var(--lc-ink); }
    .lc-donor-cell.is-slow svg { color:var(--lc-amber); }
    .lc-donor-mark { --cr-tween:transform .48s ease; }
    .lc-donor-cell:not(.is-shown) .lc-donor-bubble { transform:translateY(12px); }
    .lc-donor-cell:not(.is-shown) .lc-donor-rise-low { transform:translateY(4px); }
    .lc-donor-cell:not(.is-shown) .lc-donor-rise-high { transform:translateY(22px); }
    .lc-donor-cell:not(.is-shown) .lc-donor-arrow { transform:translateX(-11px); }
    .lc-donor-cell:not(.is-shown) .lc-donor-pause { transform:translateY(-9px); }
    .lc-donor-panel .lc-donor-sketch-label, .lc-donor-result p {
      margin:0; color:var(--lc-muted); font-size:21px; line-height:1.3;
    }
    .lc-donor-next {
      align-self:start; margin-top:auto; padding:11px 16px; border:1px solid var(--lc-line);
      border-radius:8px; background:transparent; color:var(--lc-ink); font:700 20px/1.15 var(--lc-mono);
      cursor:pointer;
    }
    .lc-donor-next:hover, .lc-donor-next:focus-visible { border-color:currentColor; }
    .lc-donor-next:focus-visible { outline:2px solid currentColor; outline-offset:4px; }
    .lc-donor-next[aria-disabled="true"] { color:var(--lc-muted); cursor:default; }
    .lc-donor-tickets { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
    .lc-donor-ticket {
      position:relative; min-width:0; min-height:175px; padding:22px 18px 16px;
      border:1px dashed var(--lc-line); border-radius:8px;
    }
    .lc-donor-ticket::before {
      content:""; position:absolute; inset:0 12px auto; height:6px; border-inline:1px solid var(--lc-line);
      border-bottom:1px solid var(--lc-line); border-radius:0 0 4px 4px;
    }
    .lc-donor-ticket h4 { margin:0; font-size:23px; line-height:1.18; }
    .lc-donor-measure {
      margin-top:12px; opacity:0; transform:translateY(14px);
      --cr-tween:opacity .35s ease, transform .42s ease;
    }
    .lc-donor-value { font:700 42px/1.1 var(--lc-mono); white-space:nowrap; }
    .lc-donor-value span { font-size:23px; }
    .lc-donor-duration { margin-top:6px; color:var(--lc-muted); font:700 20px/1.2 var(--lc-mono); }
    .lc-donor-h2:not(.is-shown) { visibility:hidden; }
    .lc-donor-h2.is-shown .lc-donor-ticket { border-style:solid; }
    .lc-donor-h2.is-shown .lc-donor-measure { opacity:1; transform:none; }
    .lc-donor-result { opacity:0; --cr-tween:opacity .4s ease; }
    .lc-donor-h2.is-shown .lc-donor-result { opacity:1; }
    .lc-donor-result strong { color:var(--lc-amber); }
    .slide[data-cr-reframe] .lc-donor-h2 { visibility:visible; }
    .slide[data-cr-reframe] :is(.lc-donor-status, .lc-donor-measure, .lc-donor-result) { opacity:1; transform:none; }
    .slide[data-cr-reframe] .lc-donor-mark { transform:none; }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const bubble = (cx, cy, movement = "lc-donor-bubble") => s("circle", {
      class: `lc-donor-mark ${movement}`, cx, cy, r: 4,
    });
    const glyphs = {
      level: () => [bubble(9, 21), bubble(24, 21), bubble(39, 21)],
      rise: () => [bubble(9, 30, "lc-donor-rise-low"), bubble(24, 20), bubble(39, 10, "lc-donor-rise-high")],
      slow: () => [
        s("path", { class: "lc-donor-mark lc-donor-arrow", d: "M7 20h17m-6-6 6 6-6 6" }),
        s("path", { class: "lc-donor-mark lc-donor-pause", d: "M34 14v12m7-12v12" }),
      ],
      fast: () => [s("path", { class: "lc-donor-mark lc-donor-arrow", d: "m7 11 10 9L7 29m13-18 10 9-10 9m13-18 10 9-10 9" })],
    };
    const mark = shape => s("svg", {
      viewBox: "0 0 48 40", "aria-hidden": "true", fill: "none",
      stroke: "currentColor", "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round",
    }, ...glyphs[shape]());
    const cell = (shape, label, slow) => {
      const status = h("div", { class: "lc-donor-status" }, mark(shape), h("span", {}, label));
      const el = h("div", { class: `lc-donor-cell${slow ? " is-slow" : ""}` }, status);
      return { el, show(on) {
        el.classList.toggle("is-shown", on);
        status.setAttribute("aria-hidden", String(!on));
      } };
    };
    const methaneLevel = cell("level", "Leveled off", true);
    const methaneRose = cell("rise", "Rose again", false);
    const pceSlow = cell("slow", "Slowed", true);
    const pceFast = cell("fast", "Sped up again", false);
    const next = h("button", { class: "lc-donor-next", type: "button" }, "Next comparison →");
    next.addEventListener("click", event => {
      event.stopPropagation();
      if (next.getAttribute("aria-disabled") !== "true") window.CracktroDeck.deck().step(1);
    });
    const methanol = h("div", { class: "lc-donor-panel" },
      h("header", {},
        h("div", { class: "lc-donor-index" }, "Fig. 3 / Qualitative"),
        h("h3", {}, "No methanol → methanol again")),
      h("div", { class: "lc-donor-signals" },
        h("span", { class: "lc-donor-label" }, "Signal"),
        h("span", { class: "lc-donor-column" }, "No methanol added"),
        h("span", { class: "lc-donor-column" }, "Methanol added again"),
        h("div", { class: "lc-donor-signal" }, "Methane output", h("span", {}, "Cumulative")),
        methaneLevel.el, methaneRose.el,
        h("div", { class: "lc-donor-signal" }, "PCE degradation", h("span", {}, "Solvent loss")),
        pceSlow.el, pceFast.el),
      h("p", { class: "lc-donor-sketch-label" }, "Response symbols only; no time or amount scale."),
      next);
    const ticket = (label, amount, duration) => {
      const measure = h("div", { class: "lc-donor-measure" },
        h("div", { class: "lc-donor-value" }, amount, h("span", {}, " µmol")),
        h("div", { class: "lc-donor-duration" }, duration));
      return {
        measure,
        el: h("div", { class: "lc-donor-ticket" }, h("h4", {}, label), measure),
      };
    };
    const withH2 = ticket("With added H₂", "13.7", "over 216 days");
    const withoutH2 = ticket("Without added H₂", "3.48", "over 198 days");
    const outcome = h("div", { class: "lc-donor-result" },
      h("p", {}, "Different durations. These totals measure PCE consumed, not ethylene yield."),
      h("p", {}, "With H₂, the main product was ", h("strong", {}, "vinyl chloride (VC)"), "."));
    const hydrogen = h("div", { class: "lc-donor-panel lc-donor-h2" },
      h("header", {},
        h("div", { class: "lc-donor-index" }, "Fig. 4 / Reported totals"),
        h("h3", {}, "PCE consumed")),
      h("div", { class: "lc-donor-tickets" }, withH2.el, withoutH2.el),
      outcome);
    const visual = h("div", { class: "lc-donor-board" }, methanol, hydrogen);
    const readout = lcReadout();
    const descriptions = [
      "No methanol was added: cumulative methane leveled off while PCE degradation slowed.",
      "After methanol was added again, methane output rose and PCE degradation sped up.",
      "With added H₂, 13.7 µmol of PCE was consumed in 216 days, versus 3.48 µmol in 198 days without added H₂. The main product with H₂ was vinyl chloride, not ethylene.",
    ];
    const el = lcFrame({
      kicker: "Limits / Electron supply",
      title: "Without more methanol, PCE loss slowed.",
      lead: "Electron donors supply reducing power. Follow methane output and solvent loss as separate signals.",
      visual,
      readout: readout.el,
      source: "p. 2149 · Figs. 3–4",
    });
    return {
      group: "limits", el,
      ...stepper(descriptions.length, {
        el, describe: descriptions,
        onStep(i, total, { instant }) {
          methaneLevel.show(i >= 1);
          pceSlow.show(i >= 1);
          methaneRose.show(i >= 2);
          pceFast.show(i >= 2);
          hydrogen.classList.toggle("is-shown", i >= 3);
          for (const part of [withH2.measure, withoutH2.measure, outcome]) {
            part.setAttribute("aria-hidden", String(i < 3));
          }
          next.setAttribute("aria-disabled", String(i === total));
          next.textContent = ["Show methanol pause →", "Resume methanol →", "Compare added hydrogen →", "Comparisons shown"][i];
          readout.set(i === total
            ? "More of the starting solvent was consumed. That doesn't tell you how much ethylene formed."
            : i ? descriptions[i - 1] : "What changes if the culture gets no more methanol?", !instant);
        },
      }),
      notes: "What: Follow cumulative methane and PCE loss before and after methanol is added again, then compare separate bottles with and without added hydrogen.\nWhy: Donor supply sustained dechlorination, but greater PCE consumption was not evidence of greater ethylene yield.\nWhen: Ask what each signal measures before advancing to the reported totals. Point out the unequal observation periods and the principal product.",
    };
  },
});
