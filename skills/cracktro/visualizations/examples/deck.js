/* global CracktroDeck, CracktroViz */
import visualizationStudies from "./studies.mjs";

(() => {
  "use strict";
  const { h, slide, create } = CracktroDeck;

  // Both hybrids retain the planar reading when WebGL is unavailable.
  function lift(study, graph, host, input) {
    const field = study.engine === "field";
    const geometries = {};
    const bind = field ? { "scale.y": "--gain" } : { "scale.x": "--gain", "scale.y": "--gain" };
    graph.inputs = () => ({ "--dial": input.valueAsNumber / (field ? 100 : 1) });
    graph.signals = { gain: { source: "input", key: "--dial" } };
    graph.scene3D = {
      host, geometries,
      camera: { type: "orthographic", height: 7, position: field ? [3, 5, 8] : [8, 3, 4] },
      objects: field ? [{ id: "temperature", geometry: "relief", color: "#17a99a", bind }] :
        [{ id: "time", geometry: "orbit", color: "#146d83", bind },
          { id: "samples", geometry: "samples", color: "#146d83", bind }],
      options: {
        async prepare({ signal }) {
          if (field) {
            const { config } = study.views(100)[0];
            geometries.relief = await CracktroViz.transform("field", "heightField", [config, 1.7], { signal });
          } else {
            // The linear oscillator scales with its initial velocity. Time runs along Z.
            const { trajectories: [path] } = await CracktroViz.compute("dynamics", {
              model: "oscillator", parameter: 0, seeds: [[0,1]], steps: 256,
              dt: 4 * Math.PI / 256, field: 0, nullclines: 0, timeDepth: 1 / 3,
            }, { signal });
            geometries.orbit = path.geometry;
            geometries.samples = { mode: "points", positions: path.geometry.positions };
          }
        },
      },
    };
  }

  for (const [i, study] of visualizationStudies.entries()) {
    const { engine, topic, question, source, control } = study;
    slide({
      id: engine,
      build() {
        const [label, min, max, step, initial] = control;
        const input = h("input", { id: `adjust-${engine}`, type: "range", min, max, step, value: initial });
        const value = h("output", { htmlFor: input.id }, String(initial));
        const host = h("div", { class: "lab-chart" });
        const pending = h("span", { class: "lab-pending", role: "status" }, "Computing layout");
        const spatial = ["field", "math"].includes(engine) ? h("div", { class: "lab-spatial", "aria-hidden": "true" }) : null;
        const result = h("h2"), reading = h("p");
        const name = engine === "dynamics" ? "CracktroViz dynamics" : `Cracktro${engine[0].toUpperCase()}${engine.slice(1)}`;
        let current = 0, views = study.views(initial);
        const caption = h("figcaption", {}, h("b", {}, "Synthetic"), source);
        if (engine === "multivariate") {
          const trace = h("input", { type: "checkbox" });
          trace.checked = true;
          caption.append(h("label", { class: "lab-trace" }, trace, "Trace pool C"));
        }
        const buttons = views.map(({ title }, index) => {
          const button = h("button", { type: "button" }, title);
          button.addEventListener("click", () => {
            const distance = index - current;
            for (let n = 0; n < Math.abs(distance); n++) CracktroDeck.deck().step(Math.sign(distance));
          });
          return button;
        });
        const el = h("section", { class: "slide lab", "data-study": engine },
          h("header", {}, h("div", {}, h("span", { class: "lab-symbol", "aria-hidden": "true" }), "Visualization laboratory"),
            h("span", {}, topic), h("b", {}, `${String(i + 1).padStart(2, "0")} / ${visualizationStudies.length}`)),
          h("h1", {}, question),
          h("div", { class: "lab-body" },
            h("figure", {}, h("div", { class: "lab-view" }, host, pending, spatial), caption),
            h("aside", {},
              h("div", { class: "lab-engine" }, name),
              h("div", { class: "lab-buttons", role: "group", "aria-label": "Representation" }, buttons),
              h("div", { class: "lab-finding", "aria-live": "polite" }, result, reading),
              h("div", { class: "lab-control" },
                h("div", {}, h("label", { htmlFor: input.id }, label), value), input,
                h("div", { class: "lab-ends" }, h("span", {}, String(min)), h("span", {}, String(max)))))),
          h("footer", {}, "Left / Right: step through views", h("span", {}, "Alt + Left / Right: change study")));

        function onStep(index) {
          current = index;
          buttons.forEach((button, n) => button.setAttribute("aria-pressed", String(index === n)));
          result.textContent = views[index].result;
          reading.textContent = views[index].reading;
        }
        const states = () => views.map(v => v.config);
        const hooks = CracktroViz.story(engine, { el, host, states: states(), onStep,
          describe: index => `${views[index].title}: ${views[index].result}` });
        if (spatial) lift(study, hooks.graph, spatial, input);
        input.addEventListener("keydown", event => {
          if (!event.altKey && !event.metaKey && !event.ctrlKey && /^(Arrow|Home|End|Page)/.test(event.key)) event.stopPropagation();
        });
        input.addEventListener("input", async () => {
          value.value = input.value;
          views = study.views(input.valueAsNumber);
          onStep(current);
          try { await CracktroViz.update(host, states()); }
          catch (error) {
            result.textContent = "Layout failed";
            reading.textContent = error.message;
            throw error;
          }
        });
        return { el, group: "lab", ...hooks };
      },
    });
  }
  create({ scheme: "light", sound: false, css: `
    .lab { --sea:#006c68; --navy:#102a3d; --rule:#b7c8c8; background:#f1f5f3; color:var(--navy);
      padding:68px 104px; font:28px/1.4 var(--sans); font-variant-numeric:tabular-nums; }
    .lab header,.lab footer,.lab figcaption,.lab-engine,.lab-ends {
      display:flex; align-items:center; font:600 21px/1.4 var(--mono); }
    .lab header { border-bottom:2px solid var(--navy); padding-bottom:23px; text-transform:uppercase; letter-spacing:.1em; }
    .lab header div { display:flex; align-items:center; gap:21px; margin-right:auto; }
    .lab header b { color:var(--sea); padding-left:44px; margin-left:44px; border-left:2px solid var(--rule); }
    .lab-symbol { display:block; width:32px; height:32px; background:repeating-linear-gradient(90deg,var(--sea) 0 6px,transparent 6px 12px);
      transform:skew(-19deg); }
    .lab h1 { margin:34px 0 42px; font:660 69px/1.1 var(--display); letter-spacing:-.044em; }
    .lab-body { display:grid; grid-template-columns:minmax(0,1fr) 520px; gap:65px; height:648px; }
    .lab figure { margin:0; min-width:0; display:grid; grid-template-rows:minmax(0,1fr) 56px; }
    .lab-view { position:relative; background:white; border:2px solid #d2dedd; border-radius:15px; }
    .lab-chart { position:absolute; inset:18px; font:500 14px var(--sans); }
    .lab-chart svg { display:block; }
    .lab[data-study="flow"] .lab-chart text { font-size:15px; font-weight:650; paint-order:stroke; stroke:white; stroke-width:2px; }
    .lab-pending { display:none; position:absolute; inset:0; place-items:center; }
    .lab-chart[aria-busy="true"]:not(:has([data-viz-id])) + .lab-pending { display:grid; }
    .lab-spatial { position:absolute; inset:0 0 0 49%; opacity:var(--reveal-2,0); }
    .lab-view:has([data-rendered]) .lab-chart { transform:translateX(calc(-25% * var(--reveal-2,0))) scale(calc(1 - .52 * var(--reveal-2,0))); }
    .lab figcaption { gap:18px; align-self:end; color:#365267; }
    .lab figcaption b { text-transform:uppercase; color:var(--sea); font-size:19px; letter-spacing:.08em; padding-right:18px; border-right:2px solid var(--rule); }
    .lab-trace { display:flex; align-items:center; gap:10px; margin-left:auto; cursor:pointer; }
    .lab-trace input { width:25px; height:25px; accent-color:var(--sea); }
    .lab figure:has(.lab-trace input:checked) [data-viz-group="C"] { stroke:var(--navy); stroke-width:3px; }
    .lab aside { display:flex; flex-direction:column; padding:0 0 56px; }
    .lab-engine { font-size:26px; color:var(--sea); margin:4px 0 26px; }
    .lab-buttons { display:flex; gap:10px; }
    .lab-buttons button { flex:1; padding:15px 4px; font:600 23px/1.2 var(--sans); cursor:pointer; color:var(--navy);
      background:transparent; border:2px solid #779399; border-radius:9px; }
    .lab-buttons button:hover { border-color:var(--navy); }
    .lab-buttons [aria-pressed=true] { border-color:var(--navy); background:var(--navy); color:white; text-decoration:underline; text-underline-offset:5px; }
    .lab-finding h2 { margin:41px 0 15px; font:650 48px/1.1 var(--display); letter-spacing:-.04em; }
    .lab-finding p { margin:0; color:#294359; font:440 28px/1.4 var(--sans); }
    .lab-control { margin-top:auto; border-top:2px solid var(--rule); padding-top:21px; }
    .lab-control div,.lab footer { display:flex; align-items:center; justify-content:space-between; }
    .lab-control label { font-weight:600; }
    .lab-control output { color:var(--sea); font:700 31px var(--mono); }
    .lab-control input { display:block; width:100%; height:36px; margin:8px 0; accent-color:var(--sea); cursor:pointer; }
    .lab-ends,.lab footer { color:#425e6c; font-size:20px; }
    .lab footer { margin-top:36px; padding-top:18px; border-top:2px solid var(--rule); }
    .lab :focus-visible { outline:4px solid #bb4b00; outline-offset:5px; }
    @media (forced-colors: active) { .lab-buttons [aria-pressed=true] { border:4px solid Highlight; } }
  ` });
})();
