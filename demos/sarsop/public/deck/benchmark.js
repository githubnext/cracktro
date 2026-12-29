(() => {
  const title = "Three go left. Which goes right?";
  const pdf = "https://www.roboticsproceedings.org/rss04/p9.pdf";
  // Checked transcription in research/table-i.tsv, with reward in base units.
  const rock = ["Rock Sample (7,8)", [400, "21.27", "0.13"], [250, "21.27", "0.09"]];
  const similar = [
    ["Underwater Navigation", [72, "722.59", "1.30"], [720, "721.45", "0.75"]],
    ["Grasping", [8, "320.00", "0.16"], [60, "319.88", "0.14"]],
    ["Homecare", [960, "16.86", "0.45"], [2880, "16.88", "0.37"]],
  ];
  const matched = [
    ["Integrated Exploration", [5400, "1,580,000", "30,000"], [5400, "1,410,000", "20,000"], [7200, "1,430,000", "20,000"]],
    ["Tag", [6, "−6.13", "0.12"], [6, "−7.43", "0.11"], [7200, "−6.40", "0.10"]],
  ];
  const format = spec => window.CracktroMeasurements.format(spec);
  const secs = value => format({ value, unit: "s", digits: 0 });
  const reward = ([, mean, ci]) => `${mean} ± ${ci}`;
  const exact = ([task, sa, hs, later]) =>
    `${task}: SARSOP ${reward(sa)} at ${secs(sa[0])}; ${task === rock[0] ? "masked " : ""}HSVI2 ${reward(hs)} at ${secs(hs[0])}${later ? `, or ${reward(later)} at ${secs(later[0])} (two-hour cutoff)` : ""}.`;
  const masking = "The authors attribute the reversal to α-vector masking: HSVI2 computes only selected vector entries. Rock Sample’s rover position is fully observed, and rock states are independent.";
  const withoutMask = "Without masking, HSVI2 reported 18.98 ± 0.09 at 400 s.";
  const delta = "§IV-B calls Rock Sample and Homecare the “two largest” when assigning δ. Table I’s state counts instead rank Integrated Exploration (15,517), Rock Sample (12,545), then Homecare (5,408).";
  const limits = "± is a 95% confidence interval half-width for simulated policy reward, not for time or the difference between solvers. Similar or equal reported means do not establish equivalence. Paper results only; no independent rerun.";
  const steps = [
    "Sort the four tasks by which solver took less planning time at similar reported reward. Three go left: SARSOP vs HSVI2 took 72 vs 720 s in Underwater Navigation, 8 vs 60 s in Grasping, and 960 vs 2,880 s in Homecare. Only Rock Sample (7,8) goes right: masked HSVI2 took 250 s and SARSOP 400 s; both reported 21.27 mean reward, with 95% reward interval half-widths of ±0.09 and ±0.13 respectively. Table I, PDF p. 8.",
  ];

  window.CracktroDeck.slide({
    id: "benchmark",
    scope: true,
    css: `
      .bench-art { width:100%; height:544px; display:grid; grid-template-rows:368px 120px 36px; gap:10px; }
      .bench-sarsop { --runner:var(--blue); }
      .bench-hsvi { --runner:var(--amber); }
      .bench-ledger { display:grid; grid-template-rows:56px 1fr; row-gap:10px; }
      .bench-lanes, .bench-guide { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; }
      .bench-lanes span { display:flex; align-items:center; justify-content:center; gap:13px;
        font:750 26px/1 var(--sans); color:var(--runner,var(--muted)); border-bottom:4px solid currentColor; }
      .bench-lanes .bench-hsvi { grid-column:3; }
      .bench-lanes .bench-axis { font:700 19px/1 var(--mono); border-bottom:2px dashed var(--rule); }
      .bench-lanes b { font:750 36px/1 var(--sans); }
      .bench-lanes small { font:inherit; }
      .bench-field { position:relative; display:grid; align-content:start; justify-items:center; gap:10px; }
      .bench-guide { position:absolute; inset:0; pointer-events:none; }
      .bench-guide span { border-radius:8px; background:color-mix(in srgb,var(--runner,var(--muted)) 7%,var(--paper)); }
      .bench-guide .bench-queue { background:none; border:2px dashed var(--rule); }
      .bench-ticket { --offset:calc(100% + 16px); --cr-tween:transform 440ms cubic-bezier(.2,.68,.22,1);
        position:relative; width:calc((100% - 32px) / 3); height:68px; }
      .bench-ledger[data-revealed] .bench-ticket[data-side="left"] { transform:translateX(calc(-1 * var(--offset))); }
      .bench-ledger[data-revealed] .bench-ticket[data-side="right"] { transform:translateX(var(--offset)); }
      .sarsop .bench-pick, .bench-result { box-sizing:border-box; width:100%; height:100%; display:grid;
        grid-template-columns:45px minmax(0,1fr) auto; align-items:center; gap:14px; padding:0 18px;
        border:2px solid var(--rule); border-radius:8px; background:var(--paper); color:var(--ink); text-align:left; }
      .sarsop .bench-pick:hover { border-color:var(--blue); background:color-mix(in srgb,var(--blue) 8%,var(--paper)); }
      .bench-num, .bench-cue { color:var(--muted); font:720 22px/1 var(--mono); }
      .bench-cue { color:var(--blue); }
      .bench-name { font:760 26px/1.05 var(--sans); }
      .bench-result { border-color:var(--runner); border-inline-start-width:8px; }
      .bench-readout { display:grid; align-content:center; gap:4px; }
      .bench-times, .bench-exception { font:650 21px/1.1 var(--sans); color:var(--muted); }
      .bench-times b, .bench-exception, .bench-arrow { color:var(--runner); }
      .bench-arrow { font:750 32px/1 var(--sans); }
      .bench-slip { display:grid; grid-template-columns:1.06fr .72fr 1fr 1fr; align-items:center; gap:22px;
        padding:12px 24px; border-inline-end:8px solid var(--amber); border-block:2px solid var(--rule);
        background:color-mix(in srgb,var(--amber) 7%,var(--paper)); }
      .bench-slip span { display:block; }
      .bench-slip .bench-meta { color:var(--muted); font:650 20px/1.2 var(--sans); }
      .bench-slip strong { color:var(--runner,var(--ink)); font:740 40px/1.1 var(--mono); }
      .bench-slip .bench-mean { font-size:57px; letter-spacing:-.055em; }
      .bench-sealed { display:grid; place-items:center; border-block:2px solid var(--rule);
        color:var(--muted); font:660 24px/1.3 var(--sans); }
      .bench-status { color:var(--ink); font:700 23px/1.3 var(--sans); }
      .bench-status:focus-visible { outline:4px solid var(--amber); outline-offset:2px; }
      .bench-ledger:is(.stage[data-overview] *) .bench-face { visibility:hidden; }
      .bench-ledger:is(.stage[data-overview] *) .bench-lanes :is(.bench-axis,small) { display:none; }
      .bench-ledger:is(.stage[data-overview] *) .bench-lanes span { font-size:48px; }
      .bench-ledger:is(.stage[data-overview] *) .bench-ticket { --cr-tween:none; }
      .bench-ledger:is(.stage[data-overview] *) .bench-ticket[data-side="left"] {
        transform:translateX(calc(-1 * var(--offset))); background:var(--blue);
        clip-path:polygon(0 50%,10% 0,100% 0,100% 100%,10% 100%); }
      .bench-ledger:is(.stage[data-overview] *) .bench-ticket[data-side="right"] {
        transform:translateX(var(--offset)); background:var(--amber);
        clip-path:polygon(0 0,90% 0,100% 50%,90% 100%,0 100%); }
      .bench-art [hidden] { display:none; }
    `,
    build({ h, preview, stepper, frame, mathButton }) {
      const sa = rock[1], hs = rock[2];
      const gap = sa[0] - hs[0];
      let prediction = null;
      const tickets = [
        ["underwater", similar[0]], ["grasping", similar[1]], ["rock-sample", rock], ["homecare", similar[2]],
      ].map(([id, run], index) => {
        const [name, sarsop, hsvi] = run;
        const left = sarsop[0] < hsvi[0];
        const number = () => h("span", { class: "bench-num", "aria-hidden": "true" }, String(index + 1).padStart(2, "0"));
        const pick = h("button", { class: "bench-pick bench-face", type: "button", "data-task": id,
          "aria-label": `Pick ${name} as the timing exception`,
          onclick(event) {
            event.stopPropagation();
            prediction = id;
            window.CracktroDeck.deck().step(1);
          },
        }, number(), h("span", { class: "bench-name" }, name), h("span", { class: "bench-cue", "aria-hidden": "true" }, "?"));
        const result = h("div", { class: `bench-result bench-face bench-${left ? "sarsop" : "hsvi"}`, hidden: true },
          number(), h("div", { class: "bench-readout" }, h("span", { class: "bench-name" }, name),
            left ? h("span", { class: "bench-times" }, h("b", {}, `SARSOP ${secs(sarsop[0])}`), ` · HSVI2 ${secs(hsvi[0])}`)
              : h("span", { class: "bench-exception" }, "Masked HSVI2 took less time")),
          h("span", { class: "bench-arrow", "aria-hidden": "true" }, left ? "←" : "→"));
        const mark = h("div", { class: "bench-ticket cr-motion", "data-side": left ? "left" : "right",
          "data-cr-chart-mark": "" }, pick, result);
        return { id, name, pick, result, mark };
      });
      const ledger = preview(h("div", { class: "bench-ledger", "data-cr-chart": "", role: "group",
        "aria-label": "Planning time by task at similar reported reward. Left means SARSOP took less time; right means HSVI2 took less time. Position does not show the size of the difference." },
        h("div", { class: "bench-lanes", "aria-hidden": "true" },
          h("span", { class: "bench-sarsop" }, h("b", {}, "←"), "SARSOP", h("small", {}, "took less time")),
          h("span", { class: "bench-axis" }, "TASK SLOTS"),
          h("span", { class: "bench-hsvi" }, "HSVI2", h("small", {}, "took less time"), h("b", {}, "→"))),
        h("div", { class: "bench-field" },
          h("div", { class: "bench-guide", "aria-hidden": "true" },
            h("span", { class: "bench-sarsop" }), h("span", { class: "bench-queue" }), h("span", { class: "bench-hsvi" })),
          tickets.map(ticket => ticket.mark))),
      "visual", [.04, .34, .92, .61]);
      const sealed = h("p", { class: "bench-sealed" }, "Direction only: ticket position shows who took less time, not by how much.");
      const rockEndpoint = (runner, name, run) =>
        h("div", { class: `bench-${runner}` }, h("span", { class: "bench-meta" }, name),
          h("strong", {}, secs(run[0])), h("span", { class: "bench-meta" }, `±${run[2]} reward CI half-width`));
      const slip = h("div", { class: "bench-slip", hidden: true, role: "group", "aria-label": "Rock Sample exact evidence" },
        h("div", {}, h("span", { class: "bench-name" }, rock[0]), h("span", { class: "bench-meta" }, `${secs(gap)} less planning time · 95% reward CIs`)),
        h("div", {}, h("strong", { class: "bench-mean" }, sa[1]), h("span", { class: "bench-meta" }, "Same reported mean reward")),
        rockEndpoint("hsvi", "Masked HSVI2", hs), rockEndpoint("sarsop", "SARSOP", sa));
      const status = h("p", { class: "bench-status", role: "status", tabindex: "-1" });
      const art = h("figure", { class: "bench-art" }, ledger, sealed, slip, status);
      const toggle = h("button", { class: "bench-toggle", type: "button", onclick(event) {
        event.stopPropagation();
        window.CracktroDeck.deck().step(ledger.hasAttribute("data-revealed") ? -1 : 1);
      } });
      const math = mathButton("Read the solver times and reward estimates", [
        { text: `Table I (PDF p. 8), Kurniawati, Hsu and Lee (2008). Entries are estimated mean total reward ± 95% confidence interval half-width, at the quoted planning time. ${exact(rock)}` },
        { text: `At that equal reported mean, masked HSVI2 took ${secs(gap)} less planning time. ${masking} ${withoutMask} The masking explanation and unmasked figure are in the text immediately below Table I.`, math: `${sa[0]} - ${hs[0]} = ${gap}` },
        { text: `Compare planning times at similar reported reward: ${similar.map(exact).join(" ")}` },
        { text: `Now hold the initial solver time fixed within each task: ${matched.map(exact).join(" ")} The two-hour rows are additional HSVI2 endpoints, not equal-budget comparisons.` },
        { text: `PDF p. 7, §IV-B assigns δ = 10⁻² to Rock Sample and Homecare and 10⁻⁴ to the rest. ${delta} This discrepancy does not establish a correction to either setting.` },
        { text: limits },
      ]);
      const lead = h("span", {});
      const el = frame("Benchmark / RSS 2008", title, lead,
        art, [toggle, math, h("span", {}, "Equal reported means do not establish equivalence · no independent rerun"),
          h("a", { class: "sarsop-source", href: `${pdf}#page=8`, title: "RSS 2008, Table I" }, "Table I · PDF p. 8")]);
      const presenter = stepper(1, {
        el, describe: steps,
        onStep(i, _count, { instant }) {
          const focused = tickets.find(ticket => ticket.pick === document.activeElement);
          const chosen = instant ? null : tickets.find(ticket => ticket.id === prediction);
          ledger.toggleAttribute("data-revealed", i === 1);
          for (const { pick, result } of tickets) {
            pick.hidden = i === 1;
            result.hidden = i === 0;
          }
          slip.hidden = i === 0;
          sealed.hidden = i === 1;
          lead.textContent = i ? "At similar reported reward, the faster solver depended on the task."
            : "At similar reported reward, pick the task where HSVI2 took less planning time.";
          toggle.textContent = i ? "Reset the prediction" : "Reveal without picking";
          status.textContent = i
            ? chosen?.id === "rock-sample" ? "You found the lone exception. No uniform speedup."
              : chosen ? `${chosen.name} goes left. Rock Sample alone goes right.`
                : "Three left, one right. No uniform speedup."
            : "";
          if (!instant && i && focused) status.focus({ preventScroll: true });
          if (!instant && !i && document.activeElement === status) (chosen ?? tickets[0]).pick.focus({ preventScroll: true });
          if (!i || instant) prediction = null;
        },
      });
      return {
        el, group: "bench",
        notes: `What: Invite a prediction before revealing which solver took less planning time at similar reported reward. ${steps[0]}\nWhy: ${masking} ${withoutMask} Equal reported means do not establish equivalence; no independent rerun.\nWhen: After proving when a branch can be cut, before the later APPL repository. Reading and Show the math separate the two matched-time reward comparisons, the extra two-hour HSVI2 rows, and the δ caveat.`,
        ...presenter,
        enter(dir) {
          prediction = null;
          presenter.enter(dir);
        },
      };
    },
  });
})();
