// Add agents and the backlog drains: a live discrete-event queue simulated in a Web Worker (engine/sim.js, simulator.md).
// The model is illustrative (M/M/c: Poisson arrivals, exponential service); its rates are made up, not measured.
// Pattern: threshold (simulation/SKILL.md). Lesson: the line drains only once fix capacity exceeds arrivals.
window.CracktroDeck.slide({
  id: "feature-simulation",
  css: `
    .ct-sim-board { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 32px; padding: 30px 34px; }
    .ct-sim-chart { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 14px; height: 430px; box-sizing: border-box; padding: 22px 24px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
    .ct-sim-plot { min-height: 0; }
    .ct-sim-svg { width: 100%; height: 100%; min-height: 0; }
    .ct-sim-svg .grid { stroke: #30363d; stroke-width: 2; }
    .ct-sim-svg .tick { font: 500 16px var(--mono); fill: #9198a1; }
    .ct-sim-svg .area { fill: color-mix(in srgb, var(--ac) 18%, transparent); }
    .ct-sim-svg .line { fill: none; stroke: var(--ac); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
    .ct-sim-foot { display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
    .ct-sim-controls { display: flex; gap: 14px; align-items: center; color: #9198a1; font: 500 17px var(--mono); }
    .ct-sim-controls label { display: flex; gap: 10px; align-items: center; }
    .ct-sim-controls input { width: 140px; accent-color: var(--ac); }
    .ct-sim-controls button { padding: 8px 14px; border: 1px solid var(--ac); border-radius: 10px; background: transparent; color: #f0f6fc; font: inherit;
      transition: background .15s, color .15s, transform .1s, box-shadow .3s; }
    /* The deck pins the arrow cursor everywhere (!important); live reader controls opt back into the pointer. */
    .ct-sim-controls button:enabled, .ct-sim-controls input:enabled { cursor: pointer !important; }
    .ct-sim-controls button:enabled:hover { background: color-mix(in srgb, var(--ac) 18%, transparent); }
    .ct-sim-controls button:enabled:active { transform: scale(.95); background: color-mix(in srgb, var(--ac) 32%, transparent); }
    .ct-sim-controls button:focus-visible { outline: 2px solid var(--ac); outline-offset: 3px; }
    .ct-sim-controls button.sent { background: var(--ac); color: #0d1117; box-shadow: 0 0 0 6px color-mix(in srgb, var(--ac) 30%, transparent); }
    .ct-sim-controls button:disabled, .ct-sim-controls input:disabled { opacity: .4; }
    @media (prefers-reduced-motion: reduce) { .ct-sim-controls button { transition: none; } .ct-sim-controls button:enabled:active { transform: none; } }
    .ct-sim-agents { display: flex; gap: 12px; align-items: center; color: #9198a1; font: 500 18px var(--mono); letter-spacing: .08em; }
    .ct-sim-agents i { width: 24px; height: 24px; border: 3px solid #6e7681; border-radius: 50%; transition: background .2s, border-color .2s; }
    .ct-sim-agents i.busy { border-color: var(--ac); background: var(--ac); }
    .ct-sim-side { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-content: start; }
    .ct-sim-metric { position: relative; padding: 20px 22px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
    .ct-sim-metric strong { display: block; margin-top: 10px; color: #f0f6fc; font: 700 50px/1 var(--display); font-variant-numeric: tabular-nums; }
    .ct-sim-metric.hot strong { color: var(--ac); }
    .ct-sim-metric small { display: block; margin-top: 8px; color: #9198a1; font: 500 17px var(--mono); }
    .ct-sim-metric .cr-evb { position: absolute; top: 14px; right: 14px; }
    .ct-sim-note { grid-column: 1 / -1; margin: 4px 0 0; color: #c9d1d9; font-size: 23px; }
  `,
  build: ({ h, s, head, em, at, steps }) => {
    // Without explain (an older runtime.js) the metrics simply have no math button.
    const explain = window.CracktroDeck.explain || (() => null);
    // Agents working the queue at each step: too few, still too few, then enough.
    const AGENTS = [1, 2, 4];
    const ARRIVE = 3, FIX = 1.25, LIMIT = 80, SPAN = 48;
    const svg = s("svg", { class: "ct-sim-svg", viewBox: "0 0 600 320", preserveAspectRatio: "none", "aria-hidden": "true" },
      [0, 40, 80].map(n => [
        s("line", { class: "grid", x1: 40, x2: 600, y1: 300 - (n / LIMIT) * 280, y2: 300 - (n / LIMIT) * 280 }),
        s("text", { class: "tick", x: 30, y: 306 - (n / LIMIT) * 280, "text-anchor": "end" }, n)
      ]),
      s("path", { class: "area", d: "" }),
      s("path", { class: "line", d: "" })
    );
    const slots = h("span", { class: "ct-sim-agents" }, h("span", {}, "BUSY"));
    const value = () => h("strong", {}, "0");
    const queued = value(), rate = value(), wait = value(), agents = value(), versus = h("small", {}, "");
    // The math behind each number, evaluated from the simulator's latest state when its panel opens.
    const live = () => {
      const st = sim?.latest()?.state;
      return { c: st ? st.agents : want(), n: st ? st.started : 0, w: st ? st.meanWait : 0, q: st ? st.queued : 0 };
    };
    const num = (/** @type {number} */ x, /** @type {number} */ d = 2) => String(+x.toFixed(d));
    // Erlang C: the chance an arriving issue waits, when offered load is below the agent count.
    const erlangC = (/** @type {number} */ c, /** @type {number} */ a) => {
      let term = 1, sum = 0;
      for (let k = 0; k < c; k++) (sum += term), (term *= a / (k + 1));
      const top = term * (c / (c - a));
      return top / (sum + top);
    };
    const waitingMath = explain({
      title: "Why the line grows or drains",
      steps: () => {
        const { c, q } = live(), utilization = ARRIVE / (c * FIX);
        return [
          {
            text: `Result: \`utilization\` is ${num(utilization)}. ${utilization < 1 ? "Total capacity can catch up with arrivals." : "Arrivals meet or exceed total capacity, so the backlog grows."}`,
            math: `utilization = ${num(utilization)} ${utilization < 1 ? "<" : ">="} 1`,
          },
          {
            text: "`arrivalRate` is new issues per hour; `serviceRate` is issues each agent fixes per hour; `agentCount` is the number of agents.",
          },
          {
            text: "Compare incoming work with the agents' combined capacity.",
            math: "utilization = arrivalRate/(agentCount * serviceRate)",
          },
          {
            text: "Substitute the current arrival rate, agent count, and service rate.",
            math: `utilization = ${ARRIVE}/(${c} * ${FIX}) = ${num(utilization)}`,
          },
          { text: "`waitingNow` is the current number of issues in the queue.", math: `waitingNow = ${q}` },
        ];
      },
    });
    const rateMath = explain({
      title: "Fix capacity against arrivals",
      steps: () => {
        const { c } = live(), cap = c * FIX;
        return [
          {
            text: `Result: \`totalFixRate\` ${cap > ARRIVE ? "exceeds" : "does not exceed"} \`arrivalRate\`, so ${cap > ARRIVE ? "the agents can reduce the queue" : "the queue cannot drain"}.`,
            math: `totalFixRate = ${num(cap)} ${cap > ARRIVE ? ">" : "<="} arrivalRate = ${ARRIVE} "\u00a0issues/hour"`,
          },
          {
            text: "`agentCount` is the number of agents; `serviceRate` is the average issues fixed per hour by each one.",
            math: "totalFixRate = agentCount * serviceRate",
          },
          {
            text: "Substitute the current values, then compare total capacity with new arrivals.",
            math: `totalFixRate = ${c} * ${FIX} = ${num(cap)} "\u00a0issues/hour"`,
          },
        ];
      },
    });
    const waitMath = explain({
      title: "Mean wait, simulated and in theory",
      steps: () => {
        const { c, n, w } = live(), offeredLoad = ARRIVE / FIX;
        const steps = [
          {
            text: "Result: this run's average queue wait so far. It measures time before service begins, not the time spent fixing an issue.",
            math: `simulatedMeanWait = ${num(w)} "\u00a0hours"`,
          },
          {
            text: "`totalWait` is the combined wait of the `sampleCount` issues that have begun service.",
            math: "simulatedMeanWait = totalWait/sampleCount",
          },
          {
            text: "Substitute the accumulated wait and the number of issues in the sample.",
            math: `simulatedMeanWait = ${num(w * n, 1)}/${n} = ${num(w)} "\u00a0hours"`,
          },
          {
            text: "`arrivalRate` is new issues per hour; `serviceRate` is issues each agent handles per hour; `agentCount` is the number of agents.",
          },
          {
            text: "`offeredLoad` is how many agents working at `serviceRate` would be needed to match `arrivalRate`.",
            math: `offeredLoad = arrivalRate/serviceRate = ${num(offeredLoad)}`,
          },
          {
            text: "`totalFixRate` is `agentCount` times `serviceRate`; spare capacity is `totalFixRate` minus `arrivalRate`.",
            math: "totalFixRate = agentCount * serviceRate",
          },
        ];
        if (offeredLoad < c) {
          const waitChance = erlangC(c, offeredLoad);
          const spareCapacity = c * FIX - ARRIVE, steadyWait = waitChance / spareCapacity;
          steps.push(
            {
              text: "The theoretical average is available here because total capacity is greater than arrivals.",
              math: `offeredLoad = ${num(offeredLoad)} < agentCount = ${c}`,
            },
            {
              text: "`waitChance` is the chance a new issue must wait, estimated here by the Erlang C queue formula.",
              math: `waitChance = ErlangC(agentCount, offeredLoad) = ${num(waitChance, 3)}`,
            },
            {
              text: "Divide that chance by spare capacity.",
              math: "steadyMeanWait = waitChance/(totalFixRate - arrivalRate)",
            },
            {
              text: "`steadyMeanWait` is the queue model's long-run average wait.",
              math: `steadyMeanWait = ${num(waitChance, 3)}/(${num(c * FIX)} - ${ARRIVE}) = ${num(steadyWait)} "\u00a0hours"`,
            },
          );
        } else {
          steps.push({
            text: "There is no finite long-run average wait in this model because arrivals meet or exceed capacity.",
            math: `offeredLoad = ${num(offeredLoad)} >= agentCount = ${c}`,
          });
        }
        steps.push({
          text: "This queue model assumes random arrivals and service times. Its theoretical value is a comparison, not a promise about this particular run.",
        });
        return steps;
      },
    });
    // Reader input: an agents slider and a burst button, wired to the simulator's declared inputs once it is ready.
    const slider = h("input", { type: "range", min: "1", max: "8", step: "1", value: "1", disabled: "", "aria-label": "Agents" });
    const burst = h("button", { type: "button", disabled: "" }, "Send 10 issues");
    const plot = h("div", { class: "ct-sim-plot", role: "img" }, svg);
    const chart = h(
      "div",
      { class: "ct-sim-chart" },
      h("div", { class: "ct-demo-label" }, "Illustrative · issues waiting, last 48 sim hours"),
      plot,
      h("div", { class: "ct-sim-foot" }, slots, h("div", { class: "ct-sim-controls" }, h("label", {}, "AGENTS", slider), burst))
    );
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · live simulation", ["Add agents and the ", em("backlog drains")], "A queue simulated in a worker; press → to add agents."),
      h(
        "div",
        { class: "ct-demo ct-sim-board" },
        chart,
        h(
          "div",
          { class: "ct-sim-side" },
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Agents"), agents),
          h("div", { class: "ct-sim-metric hot" }, h("div", { class: "ct-demo-label" }, "Waiting"), queued, waitingMath),
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Fix rate"), rate, versus, rateMath),
          h("div", { class: "ct-sim-metric" }, h("div", { class: "ct-demo-label" }, "Mean wait"), wait, waitMath),
          h("p", { class: "ct-sim-note" }, "Made-up rates: 3 issues arrive an hour; one agent fixes 1.25. Predict: will a second agent drain the line?"),
          at(1, h("p", { class: "ct-sim-note" }, "Two agents fix 2.5 an hour, still under 3: both stay busy and the line keeps growing.")),
          at(2, h("p", { class: "ct-sim-note" }, "Four fix 5 an hour, over 3: the line drains."))
        )
      )
    );
    const aria = [
      "Illustrative live simulation: with one agent, issues arrive faster than they are resolved and the waiting line climbs.",
      "Two agents still resolve fewer issues than arrive, so the line keeps growing, only more slowly.",
      "Four agents resolve more issues than arrive, so the waiting line falls back toward zero.",
    ];
    /** @type {any} */
    let sim = null;
    /** @type {(() => void)[]} */
    let unwire = [];
    const want = () => AGENTS[Number(el.dataset.step) || 0];
    const paint = () => {
      plot.setAttribute("aria-label", aria[Number(el.dataset.step) || 0]);
      if (sim) sim.input({ agents: want() }).catch(() => {});
    };
    const draw = (/** @type {any} */ snap) => {
      const s = snap.state, hist = s.history;
      const [area, line] = svg.querySelectorAll("path");
      const x = (/** @type {number} */ i) => 40 + (i / (SPAN - 1)) * 560, y = (/** @type {number} */ n) => 300 - (Math.min(n, LIMIT) / LIMIT) * 280;
      const pts = hist.map((/** @type {number} */ n, /** @type {number} */ i) => `${x(i + SPAN - hist.length).toFixed(1)} ${y(n).toFixed(1)}`);
      line.setAttribute("d", pts.length ? `M${pts.join(" L")}` : "");
      area.setAttribute("d", pts.length ? `M${x(SPAN - hist.length)} 300 L${pts.join(" L")} L${x(SPAN - 1)} 300Z` : "");
      while (slots.children.length - 1 < s.agents) slots.append(h("i", {}));
      while (slots.children.length - 1 > s.agents) slots.lastChild?.remove();
      [...slots.querySelectorAll("i")].forEach((dot, i) => dot.classList.toggle("busy", i < s.busy));
    };
    const st = steps(el, 2, { onStep: paint });
    // Without sim.js (an older index.html) the slide still shows its frame; the simulator just never starts.
    const attach = window.CracktroSim ? window.CracktroSim.attach : (/** @type {any} */ slide) => slide;
    return attach(
      {
        id: "feature-simulation",
        group: "features",
        reading: { blocks: [
          { type: "text", text: "An illustrative queue runs live in a Web Worker while the slide is on screen. Three issues arrive an hour and one agent resolves 1.25 an hour, on average. The waiting line drains only once the agents' combined fix rate exceeds arrivals. With one agent (1.25 an hour) it climbs; with two (2.5) it still grows, more slowly; with four (5) it drains. The rates are made up; the model is a standard M/M/c queue with seeded randomness." },
        ] },
        notes:
          "What: A live discrete-event simulation (an M/M/c queue) runs in its own Web Worker and publishes its state to this slide; each → (or the slider) sends an Input RPC; “Send 10 issues” injects a burst. Rates are illustrative.\nWhy: A threshold pattern (simulation/SKILL.md): the line drains only once fix rate exceeds arrivals. Two agents look like progress but stay under the threshold.\nWhen: Let the line climb for a few seconds, then press → twice. Invite a prediction, then click “Send 10 issues” at four agents: the spike drains. Leaving the slide stops the worker; see simulator.md to build your own.",
        el,
        enter(/** @type {number} */ dir) {
          st.enter(dir);
        },
        leave() {
          sim = null;
          for (const off of unwire.splice(0)) off();
          slider.setAttribute("disabled", "");
          burst.setAttribute("disabled", "");
        },
        steps: st.steps,
        onNext: st.onNext,
        onPrev: st.onPrev,
      },
      {
        autostart: false,
        sims: {
          queue: {
            seed: 42,
            config: { arrivalRate: ARRIVE, serviceRate: FIX },
            // Runs inside the worker: everything it uses is defined here (it cannot see the slide's scope).
            model: (/** @type {any} */ Sim) => {
              const exp = (/** @type {() => number} */ random, /** @type {number} */ rate) => -Math.log(1 - random()) / rate;
              const schedule = (/** @type {any} */ q, /** @type {number} */ t, /** @type {string} */ kind) => {
                let i = q.events.length;
                while (i > 0 && q.events[i - 1].t > t) i--;
                q.events.splice(i, 0, { t, kind });
              };
              const begin = (/** @type {any} */ q, /** @type {number} */ arrived, /** @type {number} */ t, /** @type {any} */ ctx) => {
                q.busy++;
                q.waitSum += t - arrived;
                q.started++;
                schedule(q, t + exp(ctx.random, q.serviceRate), "done");
              };
              Sim.simulator({
                service: "cracktro.starter.v1.AgentQueue",
                model: "discrete-event",
                capabilities: { deterministic: true },
                types: {
                  Config: { arrivalRate: [1, "double"], serviceRate: [2, "double"] },
                  State: { queued: [1, "uint32"], busy: [2, "uint32"], agents: [3, "uint32"], meanWait: [5, "double"], history: [6, "uint32", "repeated"], started: [7, "uint32"] },
                  Input: { agents: [1, "uint32"], burst: [2, "uint32"] },
                },
                config: "Config",
                state: "State",
                // What the reader can change: the agents slider and a one-shot burst of arrivals.
                input: "Input",
                inputs: {
                  agents: { label: "Agents", min: 1, max: 8, default: 1 },
                  burst: { label: "Send 10 issues", trigger: true, min: 1, max: 50, default: 10 },
                },
                onInput(/** @type {any} */ q, /** @type {any} */ v, /** @type {any} */ ctx) {
                  if (v.agents !== undefined) q.agents = v.agents;
                  for (let i = 0; i < (v.burst || 0); i++) q.queue.push(ctx.time);
                  while (q.queue.length && q.busy < q.agents) begin(q, q.queue.shift(), ctx.time, ctx);
                },
                speed: 2,
                init(/** @type {any} */ c, /** @type {any} */ ctx) {
                  const q = { arrivalRate: c.arrivalRate, serviceRate: c.serviceRate, agents: 1, events: [], queue: [], busy: 0, started: 0, waitSum: 0, sampleAt: 0, history: [] };
                  schedule(q, exp(ctx.random, q.arrivalRate), "arrive");
                  return q;
                },
                peek: (/** @type {any} */ q) => q.events[0].t,
                step(/** @type {any} */ q, /** @type {any} */ ctx) {
                  const ev = q.events.shift();
                  // Sample the waiting line once per simulated hour, for the chart.
                  while (q.sampleAt <= ev.t) {
                    q.history.push(q.queue.length);
                    if (q.history.length > 48) q.history.shift();
                    q.sampleAt++;
                  }
                  if (ev.kind === "arrive") {
                    schedule(q, ev.t + exp(ctx.random, q.arrivalRate), "arrive");
                    if (q.busy < q.agents) begin(q, ev.t, ev.t, ctx);
                    else q.queue.push(ev.t);
                  } else {
                    q.busy--;
                    if (q.queue.length && q.busy < q.agents) begin(q, q.queue.shift(), ev.t, ctx);
                  }
                  return ev.t;
                },
                publicState: (/** @type {any} */ q) => ({
                  queued: q.queue.length, busy: q.busy, agents: q.agents,
                  meanWait: q.started ? q.waitSum / q.started : 0, history: q.history, started: q.started,
                }),
              });
            },
          },
        },
        async ready(/** @type {any} */ { queue }) {
          if (!queue.ready) return;
          sim = queue;
          queue.bind(agents, "agents");
          queue.bind(queued, "queued");
          // The cause beside the effect: fix capacity against the arrival rate, labelled rather than colour-coded.
          queue.bind(rate, "agents", { format: (/** @type {number} */ n) => `${n * FIX}/h` });
          queue.bind(versus, "agents", { format: (/** @type {number} */ n) => `${n * FIX > ARRIVE ? "above" : "below"} ${ARRIVE}/h arriving` });
          queue.bind(wait, "meanWait", { format: (/** @type {number} */ hrs) => `${hrs.toFixed(1)} h` });
          queue.onFrame(draw);
          // Confirm each burst: the button lights up briefly on every click.
          /** @type {any} */
          let flash = 0;
          const sent = () => {
            clearTimeout(flash);
            burst.classList.add("sent");
            flash = setTimeout(() => burst.classList.remove("sent"), 350);
          };
          burst.addEventListener("click", sent);
          unwire = [
            queue.control(slider, "agents"),
            queue.control(burst, "burst"),
            () => { burst.removeEventListener("click", sent); clearTimeout(flash); burst.classList.remove("sent"); },
          ];
          slider.removeAttribute("disabled");
          burst.removeAttribute("disabled");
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
