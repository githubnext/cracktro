window.CracktroDeck.slide({
  id: "appl",
  scope: true,
  css: `
    .appl-stage { display:grid; grid-template-columns:570px minmax(0,1fr); gap:42px;
      min-height:500px; align-items:center; --appl-wash:color-mix(in srgb,var(--blue) 10%,var(--paper)); }
    .appl-model { align-self:center; }
    .appl-label { color:var(--muted); font:750 24px/1.2 var(--mono);
      text-transform:uppercase; letter-spacing:.08em; }
    .appl-model h3 { color:var(--blue); font:700 39px/1.2 var(--mono); margin:8px 0 0; }
    .appl-model figcaption { color:var(--ink); font-size:29px; }
    .appl-doors { display:block; width:100%; height:auto; margin:10px 0; }
    .appl-door { fill:var(--appl-wash); stroke:var(--blue); stroke-width:4; }
    .appl-stripe { fill:none; stroke:var(--blue); stroke-width:8; stroke-linecap:round; opacity:.4; }
    .appl-sonar { fill:none; stroke:var(--amber); stroke-width:6; stroke-linecap:round; }
    .appl-track { display:grid; gap:14px; padding-left:38px; border-left:2px solid var(--rule); min-width:0; }
    .appl-terminal { padding:21px 28px 24px; border:2px solid var(--blue); border-left-width:8px;
      border-radius:8px; background:var(--appl-wash); }
    .appl-console { display:grid; margin-top:14px; }
    .appl-console > * { grid-area:1 / 1; }
    .appl-console code { color:var(--ink); font:700 32px/1.2 var(--mono); white-space:nowrap; }
    .appl-stage:not([data-step="0"]) .appl-setup { visibility:hidden; }
    .appl-handoff { display:grid; align-items:center; grid-template-columns:auto 1fr; gap:18px; }
    .appl-file { display:inline-flex; align-items:center; gap:15px; padding:12px 20px;
      background:var(--appl-wash); border:2px solid var(--blue); color:var(--blue); font:750 33px/1.2 var(--mono); }
    .appl-file svg { width:34px; height:34px; flex:none; }
    .appl-route { display:flex; align-items:center; gap:15px; color:var(--muted); font-size:26px; }
    .appl-route::after { content:""; flex:1; height:2px; background:var(--rule); }
    .appl-evaluator { border-left:8px solid var(--amber); padding:17px 22px;
      background:color-mix(in srgb,var(--amber) 10%,var(--paper)); border-radius:8px; }
    .appl-decision { display:flex; align-items:baseline; gap:18px; margin-top:9px; font-size:29px; }
    .appl-decision strong { color:var(--amber); font:700 53px/1.05 Georgia,serif; }
    .appl-stage [data-step="1"] { --appl-rise:var(--reveal-1, 1); }
    .appl-stage [data-step="2"] { --appl-rise:var(--reveal-2, 1); }
    .appl-stage .cr-reveal-item { outline:none; transition:none; }
    .appl-stage .cr-reveal-item:not(.cr-reveal-future) {
      opacity:var(--appl-rise); transform:translateY(calc(16px * (1 - var(--appl-rise)))); }
    .appl-stage .cr-reveal-future { visibility:hidden; opacity:0; }
    .appl-stage .appl-doors[data-cr-part="visual"] .cr-reveal-future:is(.stage[data-overview] *) {
      visibility:visible; opacity:1; transform:none; }
    .appl-pin { font:600 23px var(--mono); }
  `,
  build: ({ h, s, hbib, frame, preview, reveal, svgLabel }) => {
    const label = svgLabel({ fill: "var(--ink)", "font-size": 26, "font-weight": 750, "text-anchor": "middle" });
    const door = (x, side) => s("g", { transform: `translate(${x} 0)` },
      s("path", { class: "appl-door", d: "M0 255V34H142V255Z" }),
      s("path", { class: "appl-stripe", d: "M27 76l35 18m-35 19 27 14m-27 22 17 9" }),
      s("circle", { cx: 113, cy: 153, r: 6, fill: "var(--blue)" }),
      label(71, 295, side));
    const doors = preview(s("svg", { class: "appl-doors", viewBox: "0 0 570 322", role: "img" },
      s("path", { d: "M8 256H562", stroke: "var(--rule)", "stroke-width": 3 }),
      door(40, "Left door"), door(388, "Right door"),
      s("g", { "data-step": 2, class: "cr-motion" },
        s("path", { class: "appl-sonar", d: "M246 114q-15 20 0 40m-17-52q-25 32 0 64m95-52q15 20 0 40m17-52q25 32 0 64" }),
        s("circle", { cx: 285, cy: 134, r: 8, fill: "var(--amber)" }),
        label(285, 211, "Listen", { fill: "var(--amber)", "font-size": 34 }))),
      "visual", [.04, .34, .92, .61]);
    const fileIcon = window.CracktroDeck.aw.iconSvg("file", "currentColor");
    fileIcon.setAttribute("aria-hidden", "true");
    const art = h("div", { class: "appl-stage" },
      h("figure", { class: "appl-model" },
        h("p", { class: "appl-label" }, "Model input"),
        h("h3", {}, "Tiger.pomdpx"), doors,
        h("figcaption", {}, "One hidden tiger. Both doors equally likely at the start.")),
      h("div", { class: "appl-track" },
        h("div", { class: "appl-terminal" },
          h("p", { class: "appl-label" }, "Offline solve · Unix"),
          h("div", { class: "appl-console" },
            h("p", { class: "appl-setup" }, "Plan before opening either door."),
            h("code", { "data-step": 1, class: "cr-motion" }, "./pomdpsol ../examples/POMDPX/Tiger.pomdpx"))),
        h("div", { class: "appl-handoff cr-motion", "data-step": 1 },
          h("code", { class: "appl-file" }, fileIcon, "out.policy"),
          h("span", { class: "appl-route" }, "Default policy file")),
        h("div", { class: "appl-evaluator cr-motion", "data-step": 2 },
          h("p", { class: "appl-label" }, "pomdpsim reads policy + model"),
          h("div", { class: "appl-decision" },
            h("span", {}, "At the initial belief"),
            h("span", { "aria-hidden": "true" }, "→"),
            h("strong", {}, "Listen"),
            h("span", {}, "(conceptual decision)")))));
    const revision = "d9141104392fd0a7b35327fdf7d40ef4b71a13ca";
    const tiger = `https://github.com/AdaCompNUS/sarsop/blob/${revision}/README.md#L77-L106`;
    const el = frame("07 / Companion code", "Solve Tiger offline. Then decide.",
      "A documented APPL example, not a rerun of the RSS benchmark.", art,
      [hbib("appl-code", "APPL repository"), h("span", { class: "appl-pin" }, `commit ${revision.slice(0, 12)}`),
        h("a", { class: "sarsop-source", href: tiger, target: "_blank", rel: "noopener noreferrer" }, "Open the Tiger example ↗")]);
    return {
      el, group: "bench",
      graph: {
        operators: { handoff: { op: "StepRise", params: { count: 2 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 320, value: 1 }],
        } },
        stepMs: 320, stillMs: 0,
      },
      notes: "What: Follow the Tiger model into the documented offline solver, then the policy file into the evaluator.\nWhy: A policy uses a belief to pick an action even when the state is hidden. Listening is conceptual, not captured solver output.\nWhen: After the RSS benchmark, to distinguish the later APPL example from a reproduction.",
      ...reveal(art, 2, {
        describe: [
          "Reveal the pinned Unix solve command and its default output, out.policy.",
          "Pass the policy and model to pomdpsim; at the initial belief, illustrate the choice to listen.",
        ],
        figure: { el: doors, labels: [
          "Two closed doors. The hidden tiger is initially equally likely behind either one.",
          "The doors remain closed while the solver computes a policy offline.",
          "Sound waves between the doors illustrate listening rather than opening either door.",
        ] },
      }),
    };
  },
});
