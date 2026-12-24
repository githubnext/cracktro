// Factory burst (#feature-shaders): nine manual triggers hit factories that run one job at a time and queue at most
// three. A WebGL fragment shader (engine/shaders.js, assets/shaders/factory-burst.frag) paints the running, queued
// and refused tiles; the SVG tiles, glyphs and lane labels above it carry every state without WebGL or color.
// The queue model is deterministic and illustrative: each run lasts 4 game hours. CSS in .ct-sh-*.
window.CracktroDeck.slide({
  id: "feature-shaders",
  css: `
    .ct-sh-board { display: grid; gap: 22px; padding: 24px 32px; }
    .ct-sh-dispatch { display: grid; grid-template-columns: 380px minmax(0, 1fr); grid-template-rows: 1fr 1fr; column-gap: 24px; align-items: center; }
    .ct-sh-lane { color: #f0f6fc; font: 700 30px/1.15 var(--sans); }
    .ct-sh-lane small { display: block; margin-top: 6px; color: #9198a1; font: 400 21px/1.3 var(--mono); }
    .ct-sh-lanes { position: relative; grid-area: 1 / 2 / span 2; aspect-ratio: 900 / 112;
      --ct-sh-bg: #151b23; --ct-sh-ok: #5fed83; --ct-sh-no: #f0883e; }
    .ct-sh-lanes svg { position: relative; z-index: 1; display: block; width: 100%; height: 100%; }
    .ct-sh-lanes canvas { z-index: 0; }
    .ct-sh-lanes:has(canvas) .ct-sh-unit rect { fill: transparent; }
    .ct-sh-rail { stroke: #30363d; stroke-width: 2; }
    .ct-sh-unit { color: #9198a1; }
    .ct-sh-unit:is([data-state="queued"], [data-state="running"], [data-state="finished"]) { color: var(--ct-sh-ok); }
    .ct-sh-unit[data-state="refused"] { color: var(--ct-sh-no); }
    .ct-sh-unit rect { fill: var(--ct-sh-bg); stroke: currentColor; stroke-width: 2.5; }
    .ct-sh-unit path { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 3; }
    .ct-sh-legend { margin: 0; color: #9198a1; font: 500 23px/1.3 var(--sans); }
    @media (forced-colors: active) { .ct-sh-lanes canvas { display: none; } }
  `,
  build: ({ h, s, head, em, steps }) => {
    const deck = window.CracktroDeck;
    // Each factory runs one job at a time and holds at most 3 pending runs; a trigger that finds it full is refused.
    const QUEUE = 3, RUN = 4, BURST = 9, MS_PER_HOUR = 500, DRAIN = QUEUE * RUN;
    const STATES = ["ready", "queued", "running", "finished", "refused"];
    const GLYPHS = ["M0 -3v6", "M-9 0H9", "M-6 -9l15 9-15 9z", "M-11 0l7 7 15-15", "M-8 -8L8 8M8 -8L-8 8"];
    // Tiles are grouped by destination factory, three per group: row 0 sends everything to A, row 1 round-robins.
    const LANES = [
      { label: "All to A", factories: 1 },
      { label: "Split across A–C", factories: 3 },
    ];
    const units = LANES.map((_, row) => Array.from({ length: BURST }, (_, col) => {
      const mark = s("path", { d: GLYPHS[0] });
      const tile = s("g", { class: "ct-sh-unit", transform: `translate(${50 + col * 100} ${28 + row * 56})` },
        s("rect", { x: -40, y: -19, width: 80, height: 38, rx: 5 }), mark);
      tile.dataset.state = "ready";
      return { tile, mark, state: 0 };
    }));
    const picture = s("svg", { viewBox: "0 0 900 112", "aria-hidden": "true" },
      [28, 84].map(y => s("path", { class: "ct-sh-rail", d: `M0 ${y}H900` })),
      [300, 600].map(x => s("path", { class: "ct-sh-rail", d: `M${x} 61V107` })),
      units.flat().map(({ tile }) => tile));
    const lanes = h("div", { class: "ct-sh-lanes", role: "img" }, picture);
    const laneLabels = LANES.map(() => h("small", {}, `${BURST} ready to send`));
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · slide shaders", ["A burst ", em("overflows one queue")], "A WebGL shader paints each run; the tiles and labels carry the same states without it."),
      h("div", { class: "ct-demo ct-sh-board" },
        h("div", { class: "ct-demo-label" }, "Simulated · one tile per manual trigger · each factory runs 1 job and queues 3"),
        h("div", { class: "ct-sh-dispatch" },
          h("div", { class: "ct-sh-lane" }, LANES[0].label, laneLabels[0]),
          h("div", { class: "ct-sh-lane" }, LANES[1].label, laneLabels[1]),
          lanes),
        h("p", { class: "ct-sh-legend" }, "– Queued · ▷ Running · ✓ Finished · × Refused"),
        h("p", { class: "ct-note", "data-step": 2 },
          h("b", {}, `Both drain in ${DRAIN} h.`),
          ` Spreading triples throughput, ${QUEUE * 24 / DRAIN} → ${BURST * 24 / DRAIN} runs/day; the 6 refused runs were dropped, not delayed.`))
    );

    // Deterministic model: hours since the lane's burst → state of every tile.
    const accepted = (lane, group) => (group < LANES[lane].factories ? QUEUE : 0);
    const stateAt = (lane, col, hours) => {
      if (hours < 0) return 0;
      const group = Math.floor(col / QUEUE), k = col % QUEUE;
      if (k >= accepted(lane, group)) return 4;
      return hours >= (k + 1) * RUN ? 3 : hours >= k * RUN ? 2 : 1;
    };
    // Per lane: "ready" before its step, "run" while animating from `since`, "done" once settled.
    const mode = LANES.map(() => ({ kind: "ready", since: 0 }));
    const hoursOf = (lane, t) => {
      const m = mode[lane];
      return m.kind === "ready" ? -1 : m.kind === "done" ? DRAIN : Math.min(DRAIN, (t - m.since) / MS_PER_HOUR);
    };

    let layer = null, load = null, ready = null, colors = null, drawn = "";
    const rgb = value => {
      const hex = /^#([0-9a-f]{6})$/i.exec(value.trim())?.[1];
      return hex ? hex.match(/../g).map(pair => parseInt(pair, 16) / 255) : [0.5, 0.5, 0.5];
    };
    const readColors = () => {
      const style = getComputedStyle(lanes);
      colors = { u_base: rgb(style.getPropertyValue("--ct-sh-bg")), u_accept: rgb(style.getPropertyValue("--ct-sh-ok")),
        u_refuse: rgb(style.getPropertyValue("--ct-sh-no")) };
      drawn = "";
    };

    function paint(t = 0) {
      const uniforms = {};
      let moving = false;
      units.forEach((row, lane) => {
        const hours = hoursOf(lane, t);
        const states = row.map((unit, col) => {
          const state = stateAt(lane, col, hours);
          if (state !== unit.state) {
            unit.state = state;
            unit.tile.dataset.state = STATES[state];
            unit.mark.setAttribute("d", GLYPHS[state]);
          }
          return state;
        });
        for (let g = 0; g < BURST; g += QUEUE) uniforms[`u_lane${lane}${g / QUEUE}`] = states.slice(g, g + QUEUE);
        const count = state => states.filter(value => value === state).length;
        laneLabels[lane].textContent = hours < 0 ? `${BURST} ready to send`
          : hours < DRAIN ? `${count(1)} queued · ${count(2)} running · ${count(4)} refused`
          : `${count(3)} finished in ${DRAIN} h · ${count(4)} refused`;
        if (hours >= 0 && hours < DRAIN) moving = true;
      });
      if (!layer || !colors) return;
      const animate = moving && !deck.reducedMotion();
      const key = JSON.stringify(uniforms);
      if (!animate && key === drawn) return;
      drawn = key;
      layer.draw(animate ? t / 1000 : 0, { ...colors, ...uniforms });
    }

    function release() {
      load?.abort();
      load = null;
      ready = null;
      layer?.dispose();
      layer = null;
      colors = null;
      drawn = "";
    }
    const wait = h("p", { class: "ct-note", hidden: true });
    el.append(wait);
    const shader = deck.lazyEngine("shader", {
      el, wait, steps: 2,
      error: message => `Factory burst shader unavailable: ${message}`,
      mount: base => ({ enter: () => start(base), leave: release }),
    });
    let elapsed = 0;
    async function start(base) {
      const entry = (load = new AbortController());
      const fragment = new URL("assets/shaders/factory-burst.frag", base).href;
      const next = await window.CracktroShaders.loadShaderLayer(lanes, fragment, { signal: entry.signal });
      if (entry.signal.aborted) return next?.dispose();
      layer = next;
      readColors();
      paint(elapsed);
    }

    const labels = [
      `Two lanes of ${BURST} manual triggers, none sent yet.`,
      `All ${BURST} sent to factory A at once: ${QUEUE} are accepted and run one after another, finishing in ${DRAIN} hours; the other 6 are refused because its queue is full.`,
      `All ${BURST} sent to factory A: ${QUEUE} finished in ${DRAIN} hours, 6 refused. Split across factories A, B and C: all ${BURST} accepted, ${QUEUE} per factory, finishing in the same ${DRAIN} hours.`,
    ];
    const st = steps(el, 2, {
      figure: { el: lanes, labels },
      onStep(i, _n, { direction, instant }) {
        const live = direction > 0 && !instant && !deck.reducedMotion?.();
        mode.forEach((m, lane) => {
          if (lane >= i) Object.assign(m, { kind: "ready", since: 0 });
          else if (lane === i - 1 && live) Object.assign(m, { kind: "run", since: elapsed });
          else Object.assign(m, { kind: "done", since: 0 });
        });
        if (colors) readColors();
        if (instant || !live) paint();
      },
    });

    return {
      id: "feature-shaders",
      group: "features",
      notes:
        "What: Nine manual triggers hit factories that run one job at a time and queue at most three. Sent to one factory, three are accepted and six are refused; split across three factories, all nine are accepted. Both lanes drain in 12 hours, so throughput rises from 6 to 18 runs a day. The model is illustrative.\nWhy: A fragment shader adds motion to dense state (stripes for running work, cracks for refused triggers) while SVG glyphs and lane labels still carry every state for screen readers, forced colors and machines without WebGL.\nWhen: Press → to fire the burst at one factory, then again to split it. With reduced motion (Q) each press shows the drained board.",
      el,
      enter(dir) {
        elapsed = 0;
        release();
        st.enter(dir);
        ready = shader.enter(dir);
      },
      leave(dir) {
        shader.leave(dir);
      },
      loop: { bindings: { "--burst-ms": "t * 1000" } },
      tick(_, frame) {
        elapsed = frame.values["--burst-ms"];
        paint(elapsed);
      },
      async still() {
        const entry = load;
        st.still();
        await ready;
        if (entry === load) paint();
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
