window.CracktroDeck.slide({
  id: "feature-simulators",
  css: `
    .ct-simulators-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; align-content: start; }
    .ct-simulator-card { position: relative; min-height: 180px; display: grid; grid-template-rows: auto 1fr auto; gap: 12px; padding: 22px 24px; border: 1px solid #30363d; border-radius: 18px; background: #151b23; text-decoration: none; color: inherit; }
    .ct-simulator-card:hover, .ct-simulator-card:focus-visible { border-color: var(--ac); outline: none; }
    .ct-simulator-card b { color: var(--ac); font: 500 18px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    .ct-simulator-card strong { color: #f0f6fc; font: 700 30px/1.15 var(--display); }
    .ct-simulator-card span { color: #c9d1d9; font-size: 22px; line-height: 1.35; }
    .ct-simulator-pipeline { position: absolute; top: 24px; right: 24px; width: 140px; height: 85px; color: var(--ac); }
  `,
  build: ({ h, s, head, em, preview }) => {
    const pipeline = preview(s("svg", { class: "ct-simulator-pipeline", viewBox: "0 0 180 110", "aria-hidden": "true" },
      s("g", { fill: "none", stroke: "currentColor", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
        s("rect", { x: 8, y: 38, width: 24, height: 24, rx: 4 }),
        s("rect", { x: 42, y: 38, width: 24, height: 24, rx: 4 }),
        s("path", { d: "M76 50h20 M84 42l12 8-12 8 M108 20v60 M122 20v60 M132 50h20 M144 42l8 8-8 8" }),
        s("rect", { x: 156, y: 38, width: 18, height: 24, rx: 4 })
      )), "visual");
    const card = (label, title, text, href, visual) => h("a", { class: "ct-simulator-card", href },
      h("b", {}, label), h("strong", {}, title), h("span", {}, text), visual);
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · simulators", ["Choose a model, then ", em("watch") , " the cause unfold"], "One worker, a typed clock and a slide that owns the view. ↓ opens the engine examples below."),
      h("div", { class: "ct-simulators-grid" },
        card("Discrete events", "Pipeline", "Queues, service capacity and bottlenecks", "#feature-simulation", pipeline),
        card("Agent population", "Agents", "Types compete for shared runner capacity", "#agents"),
        card("Stock and flow", "Dynamics", "Feedback, delay and changing totals", "#dynamics"),
        card("Repeated trials", "Monte Carlo", "Pair samples and compare percentiles", "#experiments"),
        card("Fields on a line", "PDE 1D", "Diffusion, advection and coupled fields", "#pde1d"),
        card("Recorded trace", "UAS replay", "Inspect one agent session across perspectives", "#feature-uas-explorer"))
    );
    return {
      id: "feature-simulators",
      group: "features",
      key: "simulators",
      reading: { blocks: [{ type: "text", text: "Micro-simulators run typed computational models in dedicated Web Workers. The overview links pipeline, agent population, system dynamics, Monte Carlo, one-dimensional partial differential equation and recorded UAS replay models. The engine examples live in the secondary column below this slide." }] },
      notes: "What: An overview of Cracktro's built-in simulation engines. Choose a model for the process and observable the audience should predict. The secondary column contains worked examples.\nWhy: Each engine has a different clock and state shape. Naming the engine and linking to its example keeps model selection concrete.\nWhen: Start here, choose an engine card, then press Down to enter the worked examples. Secondary slides do not run until they become active.",
      el,
      steps: () => [0, 0],
    };
  },
});
