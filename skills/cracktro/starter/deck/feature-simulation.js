// Illustrative fixed-step flow model. The rates are made up, not measurements.
// Lesson: adding preparation capacity can move the backlog to human review (simulator.md).
window.CracktroDeck.slide({
  id: "feature-simulation",
  css: `
    .ct-sim-board { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr); grid-template-rows: minmax(0, 1fr); gap: 32px; padding: 24px 34px; }
    .ct-sim-left { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 14px; }
    .ct-sim-chart { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 12px; box-sizing: border-box; padding: 20px 24px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }

    .ct-sim-knobs .crk-panel { width: 100%; font-size: 15px; padding: .2em 1em; border-radius: 16px; }
    .ct-sim-knobs .crk-row { padding: .5em .2em; justify-content: space-between; }
    .ct-sim-plot { display: grid; grid-template-columns: 3ch minmax(0, 1fr); gap: 12px; min-height: 0; color: #9198a1; font: 500 18px/1 var(--mono); }
    .ct-sim-axis { position: relative; }
    .ct-sim-tick { position: absolute; right: 0; transform: translateY(-50%); }
    .ct-sim-svg { display: block; width: 100%; height: 100%; min-height: 0; }
    .ct-sim-svg .grid { stroke: #30363d; stroke-width: 2; }
    .ct-sim-svg .line { fill: none; stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
    .ct-sim-svg .prep { stroke: #8b9cff; }
    .ct-sim-svg .review { stroke: var(--ac); }
    .ct-sim-foot, .ct-sim-legend { display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
    .ct-sim-legend { justify-content: flex-start; color: #c9d1d9; font: 500 16px var(--mono); }
    .ct-sim-legend i { width: 14px; height: 4px; border-radius: 4px; }
    .ct-sim-legend .prep { background: #8b9cff; }
    .ct-sim-legend .review { background: var(--ac); }
    .ct-sim-agents { color: #c9d1d9; font: 500 17px var(--mono); }
    .ct-sim-agents strong { color: #f0f6fc; font-size: 24px; }
    .ct-sim-side { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-content: start; }
    .ct-sim-metric { padding: 14px 18px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
    .ct-sim-metric strong { display: block; margin-top: 10px; color: #f0f6fc; font: 700 46px/1 var(--display); font-variant-numeric: tabular-nums; }
    .ct-sim-metric.hot strong { color: var(--ac); }
    .ct-sim-metric small { display: block; margin-top: 8px; color: #9198a1; font: 500 16px var(--mono); }
    .ct-sim-note { grid-column: 1 / -1; margin: 4px 0 0; color: #c9d1d9; font-size: 22px; }
  `,
  build: ({ h, s, head, em, steps }) => {
    const AGENT_STEPS = [1, 2, 4];
    const ARRIVAL_RATE = 3, PREP_RATE = 1.25, REVIEW_RATE = 2.5;
    const UNITS_PER_ITEM = 16, WINDOW = 48, LIMIT = 100;
    const PLOT_HEIGHT = 320;
    const ticks = [0, LIMIT / 2, LIMIT];
    const y = (/** @type {number} */ n) => 300 - (Math.min(n, LIMIT) / LIMIT) * 280;
    const axis = h("div", { class: "ct-sim-axis", "aria-hidden": "true" },
      ticks.map(n => h("span", { class: "ct-sim-tick", style: `top: ${100 * y(n) / PLOT_HEIGHT}%` }, n))
    );
    const svg = s("svg", { class: "ct-sim-svg", viewBox: `0 0 600 ${PLOT_HEIGHT}`, preserveAspectRatio: "none", "aria-hidden": "true" },
      ticks.map(n => s("line", { class: "grid", x1: 0, x2: 600, y1: y(n), y2: y(n) })),
      s("path", { class: "line prep", d: "" }),
      s("path", { class: "line review", d: "" })
    );
    const prepQueue = h("strong", {}, "0");
    const reviewQueue = h("strong", {}, "0");
    const merged = h("strong", {}, "0");
    const reviewCapacity = h("strong", {}, "2.5");
    const agents = h("strong", {}, "1");
    const knobs = h("div", { class: "ct-sim-knobs", role: "group", "aria-label": "Simulation controls" });
    const note = h("p", { class: "ct-sim-note" },
      "Default illustrative rates: 3 items arrive per hour; each agent prepares 1.25; one human review role clears up to 2.5. Will a second agent drain both queues? Not a staffing forecast.");
    const stepNotes = [
      note.textContent,
      "At defaults, two agents prepare 2.5/h: preparation still trails arrivals at 3/h, while review keeps up. Illustrative, not a staffing forecast.",
      "At defaults, four agents can prepare 5/h. Preparation catches up, but review is capped at 2.5/h; its queue grows instead. Illustrative, not a staffing forecast.",
    ];
    const plot = h("div", {
      class: "ct-sim-plot",
      role: "img",
      "aria-label": "Illustrative fluid queue. Three work-equivalent items arrive per hour. One agent prepares 1.25 per hour; one human review role can clear 2.5 per hour."
    }, axis, svg);
    const chart = h(
      "div",
      { class: "ct-sim-chart" },
      h("div", { class: "ct-demo-label" }, "Queue length · work-item equivalents · hourly samples"),
      plot,
      h("div", { class: "ct-sim-foot" },
        h("span", { class: "ct-sim-legend" },
          h("i", { class: "prep" }), "Preparation",
          h("i", { class: "review" }), "Awaiting human review"),
        h("span", { class: "ct-sim-agents" }, "Preparation team · ", agents, " agents"))
    );
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · live simulation", ["More agents move the ", em("bottleneck")], "A two-stage work queue, simulated in a worker. Predict which line grows before changing the team size."),
      h(
        "div",
        { class: "ct-demo ct-sim-board" },
        h("div", { class: "ct-sim-left" }, chart, knobs),
        h(
          "div",
          { class: "ct-sim-side" },
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Waiting for preparation"), prepQueue, h("small", {}, "work-item equivalents")),
          h("div", { class: "ct-sim-metric hot" }, h("div", { class: "ct-demo-label" }, "Waiting for human review"), reviewQueue, h("small", {}, "work-item equivalents")),
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Merged"), merged, h("small", {}, "cumulative work-item equivalents")),
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Review capacity · fixed"), reviewCapacity, h("small", {}, "work-item equivalents / hour")),
          note
        )
      )
    );
    /** @type {any} */
    let sim = null;
    /** @type {(() => void)[]} */
    let unwire = [];
    const want = () => AGENT_STEPS[Number(el.dataset.step) || 0];
    const paint = () => {
      note.textContent = stepNotes[Number(el.dataset.step) || 0];
      if (sim) sim.input({ agents: want() }).catch(() => {});
    };
    const draw = (/** @type {any} */ snap) => {
      const state = snap.state;
      const rate = (/** @type {number} */ value) => String(+value.toFixed(2));
      plot.setAttribute("aria-label",
        `Illustrative fluid queue. ${rate(state.arrivalRate)} work-item equivalents arrive per hour; ${state.agents} agents prepare ${rate(state.prepRate)} each per hour; human review is capped at ${rate(state.reviewRate)} per hour.`);
      const [prepLine, reviewLine] = svg.querySelectorAll("path");
      const x = (/** @type {number} */ i) => (i / (WINDOW - 1)) * 600;
      const path = (/** @type {number[]} */ values) => values.map((n, i) => `${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join(" L");
      prepLine.setAttribute("d", state.prepHistory.length ? `M${path(state.prepHistory)}` : "");
      reviewLine.setAttribute("d", state.reviewHistory.length ? `M${path(state.reviewHistory)}` : "");
    };
    const st = steps(el, 2, { onStep: paint });
    const attach = window.CracktroSim ? window.CracktroSim.attach : (/** @type {any} */ slide) => slide;
    return attach(
      {
        id: "feature-simulation",
        group: "features",
        reading: { blocks: [
          { type: "text", text: "This illustrative, deterministic fluid queue separates preparation from human review. Defaults: 3 work-item equivalents arrive per hour, each agent prepares 1.25 per hour, and one review role clears up to 2.5 per hour. With two agents, preparation capacity remains below arrivals; with four, preparation catches up, but the review queue grows while merged output remains capped. Workload is represented in sixteenths of an item so each quarter-hour step uses integer arithmetic. These made-up rates are not measurements or a staffing forecast." },
        ] },
        notes:
          "What: A deterministic, fixed-step model runs in its own Web Worker. Each step is 15 minutes; the model represents one work-item equivalent as 16 integer units. Defaults: 3 items arrive/hour, each agent prepares 1.25/hour, and the human review role clears 2.5/hour. The agent knob, arrivals dial, preparation fader, and Add work trigger change those defaults; the three slide steps compare 1, 2, and 4 agents.\nWhy: With two agents, preparation supplies 2.5/hour and the review role keeps up, but the preparation queue grows by 0.5/hour. With four, preparation capacity is 5/hour and can keep up with 3/hour arriving; review remains capped at 2.5/hour, so its queue grows by 0.5/hour. Merged output is 2.5/hour in both cases. This is a simplified flow model, not a staffing forecast or claim that people are interchangeable machines.\nWhen: Ask which queue grows at two agents. Advance to four and compare both lines and the cumulative merged count. Change arrival or preparation rates, then inject work. Leaving the slide stops the worker.",
        el,
        enter(/** @type {number} */ dir) {
          st.enter(dir);
        },
        leave() {
          sim = null;
          for (const off of unwire.splice(0)) off();
          knobs.replaceChildren();
        },
        steps: st.steps,
        onNext: st.onNext,
        onPrev: st.onPrev,
      },
      {
        autostart: false,
        sims: {
          queue: {
            config: { arrivalRate: ARRIVAL_RATE, prepRate: PREP_RATE, reviewRate: REVIEW_RATE },
            model: (/** @type {any} */ Sim) => {
              const unitsPerStep = (/** @type {number} */ rate) => Math.round(rate * 4);
              Sim.simulator({
                service: "cracktro.starter.v1.HumanReviewQueue",
                model: "fixed-step",
                capabilities: { deterministic: true },
                types: {
                  Config: { arrivalRate: [1, "double"], prepRate: [2, "double"], reviewRate: [3, "double"] },
                  State: {
                    prepQueue: [1, "uint32"], reviewQueue: [2, "uint32"], merged: [3, "uint32"],
                    agents: [4, "uint32"], arrivalRate: [5, "double"], prepRate: [6, "double"],
                    reviewRate: [7, "double"], prepHistory: [8, "double", "repeated"], reviewHistory: [9, "double", "repeated"],
                  },
                  Input: { agents: [1, "uint32"], burst: [2, "uint32"], arrivals: [3, "double"], prepRate: [4, "double"] },
                },
                config: "Config",
                state: "State",
                input: "Input",
                inputs: {
                  agents: { label: "Agents", min: 1, max: 8, default: 1, control: "knob" },
                  arrivals: { label: "Arrivals", min: 1, max: 6, step: 0.5, default: 3, unit: "/h", control: "dial" },
                  prepRate: { label: "Prep rate / agent", min: 0.5, max: 2.5, step: 0.25, default: 1.25, unit: "/h", control: "fader" },
                  burst: { label: "Add work", trigger: true, min: 1, max: 50, default: 10 },
                },
                onInput(/** @type {any} */ q, /** @type {any} */ values) {
                  if (values.agents !== undefined) q.agents = values.agents;
                  if (values.arrivals !== undefined) q.arrivalUnits = unitsPerStep(values.arrivals);
                  if (values.prepRate !== undefined) q.prepUnitsPerAgent = unitsPerStep(values.prepRate);
                  q.prepQueue += (values.burst || 0) * 16;
                },
                dt: 0.25,
                speed: 4,
                init(/** @type {any} */ config) {
                  return {
                    agents: 1,
                    arrivalUnits: unitsPerStep(config.arrivalRate),
                    prepUnitsPerAgent: unitsPerStep(config.prepRate),
                    reviewUnits: unitsPerStep(config.reviewRate),
                    prepQueue: 0,
                    reviewQueue: 0,
                    merged: 0,
                    ticks: 0,
                    prepHistory: [],
                    reviewHistory: [],
                  };
                },
                step(/** @type {any} */ q, /** @type {any} */ ctx) {
                  const available = q.prepQueue + q.arrivalUnits;
                  const prepared = Math.min(available, q.agents * q.prepUnitsPerAgent);
                  q.prepQueue = available - prepared;
                  const readyForReview = q.reviewQueue + prepared;
                  const reviewed = Math.min(readyForReview, q.reviewUnits);
                  q.reviewQueue = readyForReview - reviewed;
                  q.merged += reviewed;
                  q.ticks++;
                  if (q.ticks % 4 === 0) {
                    q.prepHistory.push(q.prepQueue / 16);
                    q.reviewHistory.push(q.reviewQueue / 16);
                    if (q.prepHistory.length > 48) q.prepHistory.shift();
                    if (q.reviewHistory.length > 48) q.reviewHistory.shift();
                  }
                  return ctx.time + 0.25;
                },
                publicState: (/** @type {any} */ q) => ({
                  prepQueue: q.prepQueue,
                  reviewQueue: q.reviewQueue,
                  merged: q.merged,
                  agents: q.agents,
                  arrivalRate: q.arrivalUnits / 4,
                  prepRate: q.prepUnitsPerAgent / 4,
                  reviewRate: q.reviewUnits / 4,
                  prepHistory: q.prepHistory,
                  reviewHistory: q.reviewHistory,
                }),
              });
            },
          },
        },
        async ready(/** @type {any} */ { queue }) {
          if (!queue.ready) return;
          sim = queue;
          queue.bind(prepQueue, "prepQueue", { format: (/** @type {number} */ units) => (units / UNITS_PER_ITEM).toFixed(1) });
          queue.bind(reviewQueue, "reviewQueue", { format: (/** @type {number} */ units) => (units / UNITS_PER_ITEM).toFixed(1) });
          queue.bind(merged, "merged", { format: (/** @type {number} */ units) => (units / UNITS_PER_ITEM).toFixed(1) });
          queue.bind(reviewCapacity, (/** @type {any} */ snapshot) => snapshot.state.reviewRate.toFixed(2));
          queue.bind(agents, "agents");
          queue.onFrame(draw);
          const kit = await window.CracktroSim?.knobs?.().catch(() => null);
          if (kit && sim === queue) {
            const panel = queue.panel([["agents", "arrivals", "prepRate", { name: "burst", icon: "bolt" }]]);
            knobs.replaceChildren(panel.el);
            unwire = [() => panel.close()];
          }
          try {
            await queue.input({ agents: want() });
            await queue.start();
          } catch {
            // The slide was left while starting; attach has already closed the simulator.
          }
        },
      }
    );
  },
});
