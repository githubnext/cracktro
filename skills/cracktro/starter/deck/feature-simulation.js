// Illustrative discrete-event pipeline. The rates are made up, not measurements.
// Lesson: adding preparation capacity can move the backlog to human review (simulator.md).
(() => {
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
      .ct-sim-pipeline { grid-column: 1 / -1; justify-self: center; display: block; width: 296px; max-width: 100%; height: 90px; color: var(--ac); }
      .ct-sim-pipeline text { fill: #c9d1d9; font: 500 20px var(--mono); }
      .ct-sim-metric { padding: 14px 18px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
      .ct-sim-metric strong { display: block; margin-top: 10px; color: #f0f6fc; font: 700 46px/1 var(--display); font-variant-numeric: tabular-nums; }
      .ct-sim-metric.hot strong { color: var(--ac); }
      .ct-sim-metric small { display: block; margin-top: 8px; color: #9198a1; font: 500 16px var(--mono); }
      .ct-sim-note { grid-column: 1 / -1; margin: 4px 0 0; color: #c9d1d9; font-size: 18px; }
    `,
    build: ({ h, s, head, em, steps, entryGraph }) => {
      const AGENT_STEPS = [1, 2, 4];
      const ARRIVAL_RATE = 3, PREP_RATE = 1.25, REVIEW_RATE = 2.5;
      // Three simulation seconds per hour makes all three default intervals exact in microseconds.
      const HOUR = 3, WINDOW = 48, LIMIT = 100;
      const PLOT_HEIGHT = 320;
      const ticks = [0, LIMIT / 2, LIMIT];
      const y = (/** @type {number} */ n) => 300 - (Math.min(n, LIMIT) / LIMIT) * 280;
      const axis = h("div", { class: "ct-sim-axis", "aria-hidden": "true" },
        ticks.map(n => h("span", { class: "ct-sim-tick", style: `top: ${100 * y(n) / PLOT_HEIGHT}%` }, n))
      );
      const svg = s("svg", { class: "ct-sim-svg", viewBox: `0 0 600 ${PLOT_HEIGHT}`, preserveAspectRatio: "none", "aria-hidden": "true" },
        ticks.map(n => s("line", { class: "grid", x1: 0, x2: 600, y1: y(n), y2: y(n) })),
        s("path", { class: "line prep ct-mark-enter", "data-cr-chart-mark": "", style: "--ct-delay: 150ms", d: "" }),
        s("path", { class: "line review ct-mark-enter", "data-cr-chart-mark": "", style: "--ct-delay: 300ms", d: "" })
      );
      const prepQueue = h("strong", {}, "0");
      const reviewQueue = h("strong", {}, "0");
      const merged = h("strong", {}, "0");
      const reviewCapacity = h("strong", {}, String(REVIEW_RATE));
      const agents = h("strong", { class: "ct-mark-enter", "data-cr-chart-mark": "" }, "1");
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
        "aria-label": "Jobs waiting for preparation and human review, excluding jobs already in progress."
      }, axis, svg);
      const chart = h(
        "div",
        { class: "ct-sim-chart", "data-cr-chart": "" },
        h("div", { class: "ct-demo-label" }, "Jobs waiting · hourly samples · last 48 hours"),
        plot,
        h("div", { class: "ct-sim-foot" },
          h("span", { class: "ct-sim-legend" },
            h("i", { class: "prep" }), "Preparation",
            h("i", { class: "review" }), "Awaiting human review"),
          h("span", { class: "ct-sim-agents" }, "Preparation team · ", agents, " agents"))
      );
      const pipeline = s("svg", {
        class: "ct-sim-pipeline", viewBox: "0 0 460 140",
        role: "img", "aria-label": "Jobs pass through preparation, a single human review gate, then merge.",
        "data-cr-preview": "visual", "data-cr-preview-rect": "0.04 0.38 0.92 0.54",
      },
        s("g", { fill: "none", stroke: "currentColor", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" },
          [20, 60, 100].map(x => s("rect", { x, y: 34, width: 28, height: 34, rx: 4 })),
          s("path", { d: "M148 51h68m-12-12 12 12-12 12 M254 24v54m20-54v54 M296 51h68m-12-12 12 12-12 12" }),
          s("circle", { cx: 416, cy: 51, r: 28 }),
          s("path", { d: "m403 51 9 9 18-20" })
        ),
        s("text", { x: 74, y: 114, "text-anchor": "middle" }, "Preparation"),
        s("text", { x: 264, y: 114, "text-anchor": "middle" }, "Human review"),
        s("text", { x: 416, y: 114, "text-anchor": "middle" }, "Merged")
      );
      const el = h(
        "section",
        { class: "slide ct features" },
        head("Features · live simulation", ["More agents move the ", em("bottleneck")], "When preparation drains, what happens to review? Press ↓ for four more simulations."),
        h(
          "div",
          { class: "ct-demo ct-sim-board" },
          h("div", { class: "ct-sim-left" }, chart, knobs),
          h(
            "div",
            { class: "ct-sim-side" },
            pipeline,
            h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Waiting for preparation"), prepQueue, h("small", {}, "jobs not yet started")),
            h("div", { class: "ct-sim-metric hot" }, h("div", { class: "ct-demo-label" }, "Waiting for human review"), reviewQueue, h("small", {}, "jobs ready for review")),
            h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Merged"), merged, h("small", {}, "jobs completed so far")),
            h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Review capacity · fixed"), reviewCapacity, h("small", {}, "jobs / hour")),
            note
          )
        )
      );
      /** @type {CracktroDeck.Sim.Handle<CracktroDeck.Sim.PipelineState> | null} */
      let sim = null;
      /** @type {CracktroDeck.Knobs.Panel | undefined} */
      let panel;
      /** @type {CracktroDeck.Knobs.Control | undefined} */
      let team;
      const want = () => AGENT_STEPS[Number(el.dataset.step) || 0];
      const send = (/** @type {string} */ method, /** @type {object} */ request) => {
        const queue = sim;
        queue?.call(method, request).catch(error => {
          if (sim === queue) console.warn(`Simulation ${method} failed`, error);
        });
      };
      const resize = (/** @type {number} */ workers) => send("SetWorkers", { name: "Preparation", workers });
      const paint = () => {
        note.textContent = stepNotes[Number(el.dataset.step) || 0];
        team?.set(want(), { silent: true });
        resize(want());
      };
      const st = steps(el, 2, { onStep: paint });
      /** @type {CracktroDeck.Slide} */
      const slide = {
          id: "feature-simulation",
          group: "features",
          key: "simulations",
          under: "simulators",
          reading: { blocks: [
            { type: "text", text: "Whole jobs move from preparation to human review. The chart counts only jobs waiting, not those in progress. At the illustrative defaults, 3 jobs arrive per hour, each agent prepares 1.25 per hour, and one reviewer clears up to 2.5 per hour. Two agents cannot keep up with arrivals. Four can, but then the review queue grows. In both cases the long-run merge rate is 2.5 jobs per hour. These rates are not measurements or a staffing forecast." },
          ] },
          notes:
            "What: A discrete-event worker moves whole jobs through preparation and review. At defaults a job arrives every 20 minutes, preparation takes 48 minutes per agent and review takes 24 minutes. The steps compare 1, 2 and 4 agents.\nWhy: Two agents prepare 2.5 jobs/hour, matching review but trailing arrivals by 0.5/hour. Four can prepare 5/hour. Once the preparation backlog clears, review falls behind by 0.5/hour instead. Expect short fluctuations as jobs finish. This is not a staffing forecast.\nWhen: Predict which queue grows. Compare both lines and cumulative merges. Adjust the agent knob, arrivals dial or preparation fader, then press Add work for 10 extra jobs. Changing arrivals starts a new interval; jobs in progress finish on their original schedule. Leaving stops the worker.",
          el,
          enter(/** @type {number} */ dir) {
            st.enter(dir);
          },
          leave() {
            sim = null;
            panel?.close();
            panel = team = undefined;
            knobs.replaceChildren();
          },
          steps: st.steps,
          onNext: st.onNext,
          onPrev: st.onPrev,
        };
      if (!window.CracktroSim) return slide;
      const simSpec = {
          autostart: false,
          sims: {
            queue: window.CracktroSim.pipeline({
              arrivalInterval: HOUR / ARRIVAL_RATE,
              stages: [
                { name: "Preparation", serviceTime: HOUR / PREP_RATE },
                { name: "Review", serviceTime: HOUR / REVIEW_RATE },
              ],
            }),
          },
          async ready(/** @type {Record<string, CracktroDeck.Sim.Handle<CracktroDeck.Sim.PipelineState>>} */ { queue }) {
            if (!queue.ready) return;
            sim = queue;
            /** @type {{hour:number, prep:number, review:number}[]} */
            const history = [];
            const [prepLine, reviewLine] = svg.querySelectorAll("path");
            queue.onFrame(({ state, position }) => {
              const [prep, review] = state.stages;
              prepQueue.textContent = String(prep.queued);
              reviewQueue.textContent = String(review.queued);
              agents.textContent = String(prep.workers);
              merged.textContent = String(state.completed);
              plot.setAttribute("aria-label", `Jobs waiting: ${prep.queued} for preparation, ${review.queued} for human review.`);
              const hour = Math.floor(position.time / HOUR);
              if (history.at(-1)?.hour === hour) history.pop();
              history.push({ hour, prep: prep.queued, review: review.queued });
              const start = Math.max(0, hour - WINDOW + 1);
              while (history[0].hour < start) history.shift();
              const path = (/** @type {"prep" | "review"} */ key) => history.map((point, i) =>
                `${i ? "L" : "M"}${600 * (point.hour - start) / (WINDOW - 1)} ${y(point[key])}`).join(" ");
              prepLine.setAttribute("d", path("prep"));
              reviewLine.setAttribute("d", path("review"));
            });
            const kit = await window.CracktroSim?.knobs?.().catch(() => null);
            if (sim !== queue) return;
            if (kit) {
              team = kit.knob({ label: "Agents", min: 1, max: 8, step: 1, value: want(), default: 1 });
              const arrivals = kit.dial({ label: "Arrivals", min: 1, max: 6, step: 0.5, value: ARRIVAL_RATE, unit: "/h" });
              const prep = kit.fader({ label: "Prep rate / agent", min: 0.5, max: 2.5, step: 0.25, value: PREP_RATE, unit: "/h" });
              const burst = kit.button({ label: "Add work", icon: "bolt" });
              team.on(resize);
              arrivals.on(rate => send("SetTiming", { arrivalInterval: HOUR / rate }));
              prep.on(rate => send("SetTiming", { name: "Preparation", serviceTime: HOUR / rate }));
              burst.on(() => send("Inject", { count: 10 }));
              panel = kit.panel({ rows: [[team, arrivals, prep, burst]] });
              knobs.replaceChildren(panel.el);
            }
            try {
              await queue.setSpeed(12);
              await queue.call("SetWorkers", { name: "Preparation", workers: want() });
              await queue.start();
            } catch (error) {
              if (sim === queue) console.warn("Simulation failed to start", error);
            }
          },
        };
      slide.graph = { ...entryGraph(el), sim: simSpec };
      return slide;
    },
  });
})();
