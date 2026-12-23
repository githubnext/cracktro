window.CracktroDeck.slide({
  id: "finale",
  scope: true,
  css: `
    .factory.finale { background: var(--paper); }
    .finale h2 { font-size: 64px; }
    .finale-board { position: relative; margin-top: 16px; }
    .finale-input {
      width: max-content; margin: auto; padding: 14px 28px;
      border: 2px solid var(--rule); border-radius: 48px; color: var(--ink);
      font: 650 24px/1.2 ui-monospace, monospace; letter-spacing: .06em;
    }
    .finale-branches { display: block; width: 100%; height: 106px; }
    .finale-branches path { fill: none; stroke: var(--rule); stroke-width: 5; stroke-linejoin: round; }
    .finale-branches .finale-signal {
      stroke: var(--old); stroke-width: 9; stroke-dasharray: 1;
      stroke-dashoffset: 1; transition: stroke-dashoffset .65s ease;
    }
    .finale-branches .finale-signal[data-signal="2"] { stroke: var(--active); }
    .finale:not([data-step="0"]) [data-signal="1"],
    .finale:is([data-step="2"], [data-step="3"]) [data-signal="2"] { stroke-dashoffset: 0; }
    .finale-lanes { display: grid; grid-template-columns: repeat(2, 1fr); gap: 48px; }
    .finale-lane {
      --signal: var(--old); position: relative; display: grid; align-content: start; gap: 13px;
      padding: 28px 32px 0; border-top: 6px solid var(--rule); min-width: 0;
    }
    .finale-lane[data-lane="2"] { --signal: var(--active); }
    .finale:not([data-step="0"]) [data-lane="1"],
    .finale:is([data-step="2"], [data-step="3"]) [data-lane="2"] { border-color: var(--signal); }
    .finale-icon {
      position: absolute; width: 140px; right: 32px; top: 21px;
      fill: none; stroke: var(--rule); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round;
    }
    .finale-icon .finale-stroke { stroke: var(--signal); stroke-width: 6; }
    .finale .finale-question { font-size: 29px; font-weight: 650; color: var(--dim); }
    .finale .finale-measure {
      margin: 0; color: var(--ink); font-size: 59px; line-height: 1; letter-spacing: -.05em;
    }
    .finale-unit { color: var(--signal); font: 650 22px/1.3 ui-monospace, monospace; letter-spacing: .045em; }
    .finale .finale-claim { color: var(--dim); font-size: 24px; }
    .finale-instrument {
      display: grid; gap: 12px; visibility: visible;
      transition: opacity .32s ease, transform .38s ease, visibility .38s;
    }
    .finale[data-step="0"] .finale-instrument,
    .finale[data-step="1"] [data-lane="2"] .finale-instrument {
      opacity: 0; transform: translateY(18px); visibility: hidden;
    }
    .finale-detail {
      min-height: 150px; opacity: 1; visibility: visible;
      transition: opacity .42s ease, transform .42s ease, visibility .42s;
    }
    .finale[data-step="3"] .finale-detail { opacity: 0; transform: translateY(-14px); visibility: hidden; }
    .finale-links { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-bottom: 14px; }
    .finale-links a { color: var(--ink); font-size: 21px; text-underline-offset: .23em; }
    .finale-links a:focus-visible { outline: 3px solid var(--signal); outline-offset: 4px; }
    .finale-outcome { display: grid; margin: -104px 32px 0; }
    .finale-outcome > * { grid-area: 1 / 1; }
    .finale .finale-open { align-self: end; color: var(--dim); font-size: 26px; }
    .finale:not([data-step="0"]) .finale-open { visibility: hidden; }
    .finale-rerun {
      border: 2px solid var(--rule); border-left: 6px solid var(--old); border-right: 6px solid var(--active);
      border-radius: 14px; padding: 21px 30px 24px; background: var(--panel);
      visibility: visible; transition: opacity .45s ease, transform .5s ease, visibility .5s;
    }
    .finale:not([data-step="3"]) .finale-rerun {
      opacity: 0; transform: translateY(28px); visibility: hidden;
    }
    .finale .finale-action { color: var(--ink); font-size: 46px; font-weight: 720; letter-spacing: -.03em; }
    .finale .finale-baseline { color: var(--dim); font-size: 29px; margin-top: 5px; }
    .finale .finale-note { text-align: right; color: var(--dim); font: 20px/1.3 ui-monospace, monospace; }
    .finale.still *, .finale.cr-still *, .still .finale *, .motion-off .finale * { transition: none !important; }
    @media (prefers-reduced-motion: reduce) { .finale * { transition: none !important; } }
  `,
  build({ h, s, stepper }) {
    const prRoot = "https://github.com/microsoft/onnxruntime/pull/";
    const bubble = mark => s("svg", {
      class: "finale-icon", viewBox: "0 0 128 90", "aria-hidden": "true", focusable: "false",
    }, s("path", { d: "M20 7H108Q120 7 120 19V60Q120 72 108 72H36L20 84V72Q8 72 8 60V19Q8 7 20 7Z" }),
    s("path", { class: "finale-stroke", d: mark }));
    const lane = (id, question, metric, unit, links, caveat) =>
      h("div", { class: "finale-lane", "data-lane": id },
        bubble(id === "1" ? "M30 26V54" : "M29 32H99M29 49H77"),
        h("p", { class: "finale-question" }, question),
        h("div", { class: "finale-instrument" },
          h("h3", { class: "finale-measure" }, metric),
          h("p", { class: "finale-unit" }, unit),
          h("div", { class: "finale-detail" },
            h("div", { class: "finale-links" }, links.map(([pr, label]) =>
              h("a", { href: prRoot + pr, "aria-label": `${label}, pull request ${pr}` }, label))),
            h("p", { class: "finale-claim" }, caveat))));
    const routes = ["M852 0V24L414 78V106", "M852 0V24L1290 78V106"];
    const fork = s("svg", {
      class: "finale-branches", viewBox: "0 0 1704 106", "aria-hidden": "true", focusable: "false",
    }, routes.map(d => s("path", { d })),
    routes.map((d, i) => s("path", { d, class: "finale-signal", pathLength: 1, "data-signal": i + 1 })));
    const el = h("section", { class: "slide factory finale" },
      h("p", { class: "factory-eyebrow" }, "Exit the factory / Diagnostic fork"),
      h("h2", {}, "Measure the delay where the user feels it"),
      h("div", { class: "finale-board" },
        h("div", { class: "finale-input" }, "WHERE IS THE ANSWER SLOW?"),
        fork,
        h("div", { class: "finale-lanes" },
          lane("1", "Nothing has appeared yet", "Time to first token", "PREFILL · ONCE PER PROMPT",
            [[34489, "Wider sums"], [34613, "Chunked prefill"], [34687, "Vector scans"]],
            "Wider sums fix accuracy, not necessarily latency."),
          lane("2", "The answer starts, then trickles", "Tokens per second", "DECODE · REPEATS AFTER THE FIRST TOKEN",
            [[34501, "Shared cache"], [34589, "Local TopK"], [34719, "Shared INT4 reads"]],
            "Fewer TopK dispatches barely moved decode throughput."))),
      h("div", { class: "finale-outcome" },
        h("p", { class: "finale-open" }, "The symptom tells you what to measure."),
        h("div", { class: "finale-rerun" },
          h("p", { class: "finale-action" }, "Changed a kernel? Rerun the same workload."),
          h("p", { class: "finale-baseline" }, "Each PR uses its own baseline. Don’t add the gains."))),
      h("p", { class: "finale-note" }, "Diagnostic schematic · no timescale"));
    const instruments = [...el.querySelectorAll(".finale-instrument")];
    const details = [...el.querySelectorAll(".finale-detail")];
    const rerun = el.querySelector(".finale-rerun");
    const navigation = stepper(3, {
      el,
      describe: [
        "If nothing has appeared, measure time to first token. Wider sums fix accuracy, not necessarily latency.",
        "If the answer has started but trickles out, measure tokens per second. Fewer TopK dispatches barely moved that metric.",
        "Rerun the same workload for the metric you chose. Each pull request uses its own baseline; do not add the gains.",
      ],
      onStep(step) {
        const hide = (item, hidden) => {
          item.inert = hidden;
          item.setAttribute("aria-hidden", String(hidden));
        };
        instruments.forEach((item, i) => hide(item, step <= i));
        details.forEach(item => hide(item, step === 3));
        hide(rerun, step !== 3);
      },
    });
    return { group: "finale", ...navigation, el,
      experience: { soundtrack: {
        echo: { instrument: "bloom", motif: ["return", "feed"], beats: 1.5, everyBars: 4.5, gain: .065, cutoff: 850 },
      } },
      notes: "What: Diagnose the delay by asking whether the first token has arrived.\nWhy: Accuracy, kernel work, and user-facing performance are different measures, and each PR compares with its own baseline.\nWhen: After changing a kernel, rerun the same workload and measure the wait you set out to fix." };
  },
});
