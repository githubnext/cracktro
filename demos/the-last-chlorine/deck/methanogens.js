window.CracktroDeck.slide({
  id: "methanogens",
  scope: true,
  css: `
    .lc-bes-board {
      display:grid; grid-template-columns:2.06fr 1fr; gap:26px;
      width:100%; min-width:0; color:var(--lc-ink);
    }
    .lc-bes-panel {
      min-width:0; padding:25px 26px; border:1px solid var(--lc-line);
      border-radius:14px; background:var(--lc-deep);
    }
    .lc-bes-index {
      color:var(--lc-muted); font:700 19px/1.3 var(--lc-mono); letter-spacing:.08em;
      text-transform:uppercase;
    }
    .lc-bes-panel h3 { margin:4px 0 18px; font-size:35px; line-height:1.12; }
    .lc-bes-grid {
      display:grid; grid-template-columns:.73fr repeat(3,minmax(0,1fr));
      gap:10px; align-items:stretch;
    }
    .lc-bes-head { align-self:end; margin:0 0 3px; font-size:22px; font-weight:700; }
    .lc-bes-row { align-self:center; font-size:29px; font-weight:700; }
    .lc-bes-row span { display:block; margin-bottom:4px; color:var(--lc-muted); font:700 18px/1.2 var(--lc-mono); }
    .lc-bes-cell {
      display:grid; align-content:center; gap:12px; min-height:112px; padding:10px 8px;
      border:1px dashed var(--lc-line); border-radius:8px;
    }
    .lc-bes-cell.is-shown { border-style:solid; }
    .lc-bes-signal {
      display:flex; gap:7px; align-items:center; color:var(--lc-ink);
      font-size:20px; font-weight:700; line-height:1.1;
    }
    .lc-bes-signal svg { flex:none; width:45px; height:25px; overflow:visible; }
    .lc-bes-channel { fill:none; stroke:var(--lc-line); stroke-width:2; }
    .lc-bes-token { fill:currentColor; }
    .lc-bes-gate { stroke:var(--lc-amber); stroke-width:4; stroke-linecap:round; }
    .lc-bes-record { opacity:0; --cr-tween:opacity .3s ease; }
    .lc-bes-record .lc-bes-token {
      transform:translateX(-8px); --cr-tween:transform .42s cubic-bezier(.15,.65,.25,1);
    }
    .lc-bes-record .lc-bes-gate { transform:translateY(-13px); --cr-tween:transform .36s ease; }
    .lc-bes-cell.is-shown .lc-bes-record { opacity:1; }
    .lc-bes-cell.is-shown .lc-bes-token, .lc-bes-cell.is-shown .lc-bes-gate { transform:none; }
    .lc-bes-record .lc-bes-signal + .lc-bes-signal { margin-top:10px; }
    .lc-bes-panel .lc-bes-aside, .lc-bes-panel .lc-bes-legend {
      margin:0; color:var(--lc-muted); font-size:21px; line-height:1.28;
    }
    .lc-bes-panel .lc-bes-legend { margin-top:18px; }
    .lc-bes-inference { display:flex; flex-direction:column; }
    .lc-bes-fork { width:100%; height:110px; color:var(--lc-muted); }
    .lc-bes-fork path {
      fill:none; stroke:currentColor; stroke-width:2.5; stroke-linecap:round;
      stroke-dasharray:1; stroke-dashoffset:1;
      --cr-tween:stroke-dashoffset .60s cubic-bezier(.3,.55,.3,1);
    }
    .lc-bes-inference.is-shown .lc-bes-fork path { stroke-dashoffset:0; }
    .lc-bes-fork rect { fill:var(--lc-deep); stroke:currentColor; stroke-width:2; }
    .lc-bes-branches { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .lc-bes-branch {
      padding:12px; border:1px solid var(--lc-line); border-radius:8px;
      font-size:19px; line-height:1.2; color:var(--lc-muted);
    }
    .lc-bes-branch strong { display:block; margin-bottom:5px; color:var(--lc-ink); font-size:22px; }
    .lc-bes-branches, .lc-bes-boundary { opacity:0; transform:translateY(10px); --cr-tween:opacity .36s ease, transform .36s ease; }
    .lc-bes-inference.is-shown .lc-bes-branches, .lc-bes-inference.is-shown .lc-bes-boundary { opacity:1; transform:none; }
    .lc-bes-inference .lc-bes-boundary {
      margin:16px 0 0; padding-top:12px; border-top:1px solid var(--lc-line);
      color:var(--lc-ink); font-size:22px; font-weight:700; line-height:1.22;
    }
    .slide[data-cr-reframe] :is(.lc-bes-record, .lc-bes-branches, .lc-bes-boundary) { opacity:1; transform:none; }
    .slide[data-cr-reframe] :is(.lc-bes-token, .lc-bes-gate) { transform:none; }
    .slide[data-cr-reframe] .lc-bes-fork path { stroke-dashoffset:0; }
  `,
  build({ h, s, stepper, lcFrame, lcReadout }) {
    const signal = (label, stopped = false) => h("div", { class: "lc-bes-signal" },
      s("svg", { viewBox: "0 0 48 28", "aria-hidden": "true" },
        s("path", { class: "lc-bes-channel", d: "M3 14h41" }),
        s("circle", { class: "lc-bes-token", cx: stopped ? 14 : 35, cy: 14, r: 4 }),
        stopped ? s("path", { class: "lc-bes-gate", d: "M25 5v18" }) : null),
      h("span", {}, label));
    const cell = (...signals) => {
      const record = h("div", { class: "lc-bes-record" }, ...signals);
      const el = h("div", { class: "lc-bes-cell" }, record);
      return { el, show(on) {
        el.classList.toggle("is-shown", on);
        record.setAttribute("aria-hidden", String(!on));
      } };
    };
    const tceBefore = cell(signal("Methane on"), signal("TCE degraded"));
    const pceBefore = cell(signal("Methane on"), signal("PCE degraded"));
    const tceFirst = cell(signal("Methane off", true), signal("TCE stop reported", true));
    const pceFirst = cell(signal("Methane off", true), signal("PCE still declined"));
    const tceRepeat = cell(h("p", { class: "lc-bes-aside" }, "No repeat shown for TCE"));
    const pceRepeat = cell(signal("Methane off", true), signal("PCE stop reported", true));
    tceBefore.show(true);
    pceBefore.show(true);
    const test = h("div", { class: "lc-bes-panel" },
      h("div", { class: "lc-bes-index" }, "Figs. 5–6 / Mixed cultures"),
      h("h3", {}, "Same inhibitor, different responses"),
      h("div", { class: "lc-bes-grid" },
        h("span", {}),
        h("div", { class: "lc-bes-head" }, "Before BES"),
        h("div", { class: "lc-bes-head" }, "First BES addition"),
        h("div", { class: "lc-bes-head" }, "After repeated BES"),
        h("div", { class: "lc-bes-row" }, h("span", {}, "FIG. 5"), "TCE"),
        tceBefore.el, tceFirst.el, tceRepeat.el,
        h("div", { class: "lc-bes-row" }, h("span", {}, "FIG. 6"), "PCE"),
        pceBefore.el, pceFirst.el, pceRepeat.el),
      h("p", { class: "lc-bes-legend" }, "Switches show whether activity continued, not its rate or concentration."));
    const branches = h("div", { class: "lc-bes-branches" },
      h("div", { class: "lc-bes-branch" }, h("strong", {}, "Direct role"), "Methane-producing microbes may take part in dechlorination."),
      h("div", { class: "lc-bes-branch" }, h("strong", {}, "Indirect support"), "They may affect other microbes that do the chemistry."));
    const boundary = h("p", { class: "lc-bes-boundary" }, "The test did not identify who converted vinyl chloride to ethylene.");
    const inference = h("div", { class: "lc-bes-panel lc-bes-inference" },
      h("div", { class: "lc-bes-index" }, "Interpretation"),
      h("h3", {}, "A role, not an identity"),
      s("svg", { class: "lc-bes-fork", viewBox: "0 0 420 110", "aria-hidden": "true" },
        s("path", { d: "M210 27v18q0 12-14 12h-75q-18 0-18 18v27", pathLength: 1 }),
        s("path", { d: "M210 27v18q0 12 14 12h75q18 0 18 18v27", pathLength: 1 }),
        s("rect", { x: 200, y: 7, width: 20, height: 20, rx: 4 })),
      branches,
      boundary);
    const readout = lcReadout();
    const descriptions = [
      "First BES addition: methane stopped immediately in both cultures. The authors reported TCE degradation stopped immediately, but PCE still declined.",
      "The authors reported PCE degradation stopped after repeated BES additions. Fig. 5 shows no repeat for TCE.",
      "The mixed-culture test suggested a role for methanogens, but could not distinguish a direct role from indirect support or assign the last step.",
    ];
    const el = lcFrame({
      kicker: "Limits / Inhibitor test",
      title: "Methane production stopped. PCE still fell.",
      lead: "BES inhibits methane production. Compare the immediate response in the TCE and PCE cultures.",
      visual: h("div", { class: "lc-bes-board" }, test, inference),
      readout: readout.el,
      source: "pp. 2149–2150 · Figs. 5–6",
    });
    return {
      group: "limits", el,
      ...stepper(descriptions.length, {
        el, describe: descriptions,
        onStep(i, total, { instant }) {
          tceFirst.show(i >= 1);
          pceFirst.show(i >= 1);
          tceRepeat.show(i >= 2);
          pceRepeat.show(i >= 2);
          inference.classList.toggle("is-shown", i >= 3);
          branches.setAttribute("aria-hidden", String(i < 3));
          boundary.setAttribute("aria-hidden", String(i < 3));
          readout.set(i ? descriptions[i - 1] : "Before the inhibitor, both cultures made methane and degraded their starting solvent.", !instant);
        },
      }),
      notes: "What: Compare the response to BES in mixed cultures degrading TCE and PCE. Both stopped producing methane immediately; PCE degradation continued until repeated BES additions.\nWhy: The authors took this as indirect evidence for a role of methanogens. Changing one activity in a mixed community can change another without implicating the same organisms in both.\nWhen: Pause at the first addition and ask which switch is still open. Keep the identity of the organisms carrying out the vinyl chloride to ethylene step unresolved.",
    };
  },
});
