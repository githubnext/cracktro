/// <reference path="../../engine/phase.d.ts" />
(() => {
  "use strict";
  const D = CracktroDynamics;
  const mint = "#a4f9bf", coral = "#ffae7c", blue = "#90b7ff";
  const chapters = [
    {
      id: "state", topic: "State and change", title: "Why Systems Behave", accent: "the Way They Do",
      text: "A pendulum can pass the same angle twice, moving in opposite directions. Position alone misses half the story.",
      prompt: "Click the chart or focus it and use the arrow keys. Which way will the pendulum move?",
      model: "pendulum", dial: ["Drag / s", "gamma", 0, 1, .05, .15], steps: 1100,
      bounds: [[-3.5, 3.5], [-7, 7]], labels: ["Angle (rad)", "Angular speed (rad/s)"], phase: true,
    },
    {
      id: "feedback", topic: "Feedback", title: "More births,", accent: "less room",
      text: "A larger population produces more offspring. Crowding slows growth as the population approaches ten.",
      prompt: "Raise the growth rate. Does the final ceiling move?",
      model: "logistic", dial: ["Growth / day", "r", .4, 2, .1, 1], steps: 600,
      bounds: [[0, 12], [0, 11]], labels: ["Day", "Population"], reference: 10,
    },
    {
      id: "equilibrium", topic: "Equilibrium", title: "Still busy,", accent: "no growth",
      text: "Four jobs arrive each tick. When four leave, the backlog stays put. New work still passes through.",
      prompt: "Try three, four and five. Can a balanced queue clear its old backlog?",
      model: "queue", dial: ["Jobs served / tick", "capacity", 2, 6, 1, 4], steps: 20,
      bounds: [[0, 20], [-2, 46]], labels: ["Tick", "Waiting jobs"],
    },
    {
      id: "stability", topic: "Stability", title: "Will it", accent: "come back?",
      text: "A spring starts at rest. At second four we displace it by one metre. Drag removes energy on every pass.",
      prompt: "Remove the drag. Returning to the same position is not the same as settling.",
      model: "damped", dial: ["Drag / s", "gamma", 0, 2, .1, .5], initial: [0, 0], steps: 1000, dt: .02,
      interventions: [{ step: 200, state: [1, 0] }], bounds: [[-1.25, 1.25], [-1.25, 1.25]],
      labels: ["Position (m)", "Velocity (m/s)"], phase: true,
    },
    {
      id: "oscillation", topic: "Oscillation", title: "A loop is", accent: "a rhythm",
      text: "The spring trades speed for displacement. Without drag the loop repeats; it does not pull nearby loops toward it.",
      prompt: "Change the frequency. Count turns above and peaks below.",
      model: "harmonic", dial: ["Frequency (rad/s)", "omega", .5, 2, .1, 1], steps: 800, dt: .02,
      bounds: [[-1.3, 1.3], [-2.2, 2.2]], labels: ["Position (m)", "Velocity (m/s)"], phase: true,
    },
    {
      id: "attraction", topic: "Attraction", title: "Different starts,", accent: "one orbit",
      text: "The inner path grows. The outer path shrinks. In this Hopf model both approach a cycle when gain is positive.",
      prompt: "Move gain below zero. What becomes of the cycle?",
      model: "hopf", dial: ["Radial gain", "mu", -.5, 1.5, .1, .7], steps: 800, dt: .025,
      initial: [.1, 0], compare: [1.5, 0], bounds: [[-1.65, 1.65], [-1.65, 1.65]],
      labels: ["State x", "State y"], phase: true,
    },
    {
      id: "futures", topic: "Competing futures", title: "A head start", accent: "can decide it",
      text: "Two populations compete for the same resource. Each suppresses the other twice as strongly as it suppresses itself.",
      prompt: "Start on either side of the diagonal. Shading shows sampled outcomes; grey means unresolved.",
      model: "competition", dial: ["Initial population A", "initial", .05, .95, .01, .46], steps: 600, dt: .04,
      parameters: { a: 2, b: 2 }, bounds: [[0, 1.05], [0, 1.05]], labels: ["Population A", "Population B"], phase: true,
    },
    {
      id: "tipping", topic: "Tipping points", title: "One value", accent: "splits in two",
      text: "Each column keeps the last 32 generations of a logistic map. At growth 3 the nonzero fixed point loses stability.",
      prompt: "Move the orange line past 3. Watch the generations alternate below. This is a sampled sweep.",
      model: "logisticMap", dial: ["Growth", "r", 2.5, 4, .01, 3.2], steps: 90,
      bounds: [[2.5, 4], [0, 1]], labels: ["Growth", "Population fraction"], sweep: true,
    },
    {
      id: "hysteresis", topic: "Hysteresis", title: "The return trip", accent: "is different",
      text: "We slowly increase bias (mint), then decrease it (blue), keeping the last state. At zero the paths still disagree.",
      prompt: "Slide the bias. The strip below starts at −1 each time. The two sweeps above do not.",
      model: "cusp", dial: ["Bias", "h", -.6, .6, .01, 0], steps: 400, dt: .04,
      bounds: [[-.6, .6], [-1.45, 1.45]], labels: ["Bias", "Settled sample x"], sweep: true,
    },
    {
      id: "chaos", topic: "Chaos", title: "Close today,", accent: "far apart later",
      text: "Two Lorenz runs start just 0.001 apart in x. Look for separation in the traces below, not just the shape of the orbit.",
      prompt: "Flatten the three-dimensional view. Apparent crossings can be projection effects, not collisions.",
      model: "lorenz", dial: ["Camera depth", "camera", 0, 1, .05, 1], steps: 2600, dt: .01,
      compare: [1.001, 1, 1], bounds: [[-24, 24], [-32, 32], [-2, 54]], labels: ["x", "y · depth z"],
    },
    {
      id: "uncertainty", topic: "Uncertainty", title: "A range,", accent: "not a forecast",
      text: "Four reviews arrive daily. Participation falls under load. Each of 24 synthetic repositories draws a capacity uniformly around ten.",
      prompt: "Widen the range. The readout is the 5th–95th percentile across runs, not a confidence interval.",
      model: "review", dial: ["Capacity spread ±", "spread", .5, 5, .5, 3], steps: 300, dt: .2,
      bounds: [[0, 60], [0, 115]], labels: ["Day", "Backlog (reviews)"],
    },
    {
      id: "intervention", topic: "Intervention and control", title: "Give reviewers", accent: "room to return",
      text: "Four reviews arrive daily. A bigger queue wears people down. At day 20, raise nominal capacity from six and follow participation.",
      prompt: "Try eight, then twelve. The dashed path stays at six. Arrows follow the new policy after day 20.",
      model: "review", dial: ["New capacity / day", "capacity", 6, 18, .5, 12], steps: 300, dt: .2,
      bounds: [[0, 100], [.48, .82]], labels: ["Backlog (reviews)", "Participation (fraction)"], phase: true,
    },
  ];

  const format = n => Number(n.toFixed(2)).toString();
  const position = (range, width) => CracktroPlot.linear(range, [0, width]).position;
  function line(ctx, points, color, width = 3, dashed = false) {
    ctx.setLineDash(dashed ? [12, 7] : []);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }
  function marker(ctx, x, y, color, radius = 7) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  /** @returns {CracktroDeck.Slide} */
  function build(c, { h, uid }) {
    const [label, key, min, max, step, value] = c.dial;
    const dial = h("input", { type: "range", id: uid("parameter"), min, max, step, value });
    const number = h("output", { for: dial.id }, format(value));
    const scrub = h("input", { type: "range", id: uid("scrub"), min: 0, max: 1000, step: 1, value: 0 });
    const toggle = h("button", {}, "Pause"), reset = h("button", {}, "Reset");
    const info = h("strong"), time = h("span"), notice = h("div", { role: "alert" });
    const width = 960, height = 470;
    const canvas = h("canvas", { width, height, "aria-hidden": "true" });
    const strip = h("canvas", { width: 720, height: 72, "aria-hidden": "true" });
    const policy = c.id === "intervention" ? h("canvas", { width: 720, height: 72, "aria-hidden": "true" }) : null;
    const space = h("div", { class: "spatial" });
    const ctx = canvas.getContext("2d"), small = strip.getContext("2d");
    const plot = h("div", { class: `plot${c.id === "state" ? " place" : ""}` }, canvas, space);
    const [horizontal, vertical] = c.bounds;
    const tx = position(horizontal, width), ty = CracktroPlot.linear(vertical, [height, 0]).position;
    const lower = policy ? "Backlog by day" : `${c.phase || key === "camera" ? c.labels[0] : c.labels[1]} vs time`;
    const el = h("section", { class: "slide" }, h("div", { class: "lab" },
      h("header", {}, h("span", {}, `${String(chapters.indexOf(c) + 1).padStart(2, "0")} / 12   ·   ${c.topic}`),
        h("span", {}, c.model === "review" ? "Synthetic review model" : "Illustrative model   /   " + c.model)),
      h("main", {}, h("div", {},
        h("h1", {}, c.title, " ", h("em", {}, c.accent)), h("p", {}, c.text), h("p", { class: "prompt" }, c.prompt),
        h("div", { class: "dial" }, h("label", { for: dial.id }, label), number, dial), notice),
      h("figure", { class: policy ? "policy" : "", "aria-label": `${c.labels[1]} against ${c.labels[0]}` },
        h("div", { class: "read" }, h("span", {}, c.labels[1]), info), plot,
        h("figcaption", { class: "caption" }, h("span", {}, format(horizontal[0])), h("span", {}, c.labels[0]),
          h("span", {}, format(horizontal[1]))),
        h("div", { class: "rail" }, h("span", {}, lower), strip),
        ...(policy ? [h("div", { class: "rail" }, h("span", {}, "Day 60 backlog", h("br"), "Capacity 6 → 18"), policy)] : []))),
      h("footer", {}, toggle, reset, h("label", { for: scrub.id }, "Inspect"), scrub, time)));
    const figure = el.querySelector("figure");
    const timeline = h("canvas", { width: 720, height: 72 });
    let placed, runs, field, before, grid, sweep, ranges, pending, request, paused, applied = value, loading = false;
    let paths, diagram, failure;
    const options = { dt: c.dt, steps: c.steps, id: "main", initial: c.initial, interventions: c.interventions };
    const model = D.models[c.model], spatial = key === "camera";
    const player = D.playback(c.model, { duration: 12000, render: draw });
    if (spatial) {
      const { scene, options: adapter } = D.render.scene(async () => {
        await pending;
        if (failure) throw failure;
        return runs;
      }, { bounds: c.bounds, width, height, ink: mint });
      player.graph.scene3D = { ...scene, host: space, options: adapter };
    }

    function draw({ frame, sample, index, traces }) {
      if (!runs || traces !== runs) return;
      const v = frame.values, progress = v["--progress"];
      if (CracktroDeck.reducedMotion()) toggle.textContent = progress === 1 ? "Start" : "End";
      else if (progress === 1 && !paused) { paused = true; toggle.textContent = "Replay"; }
      time.textContent = `t = ${format(sample.t)}`;
      scrub.value = String(Math.round(progress * 1000));
      scrub.setAttribute("aria-valuetext", `Time ${format(sample.t)}: ${sample.x.map(format).join(", ")}`);
      const readout = sample.x.map(format).join("  /  ");
      info.textContent = ranges ? `n = 24   ·   ${ranges[index].quantiles.map(format).join(" – ")}` :
        policy ? `${format(sample.x[0])} reviews  /  ${format(sample.x[1] * 100)}%` : readout;
      if (spatial) {
        if (!space.hasAttribute("data-rendered")) D.render.canvas(ctx, traces, { width, height,
          bounds: c.bounds.slice(0, 2), sampleIndex: index, ink: mint, accent: coral });
      } else {
        D.render.canvas(ctx, [], { width, height, bounds: c.bounds, glyphs: before && index < 100 ? before : field, grid, field: "#47717a" });
        if (c.reference) line(ctx, [[0, ty(c.reference)], [width, ty(c.reference)]], blue);
        if (c.sweep) {
          ctx.drawImage(diagram, 0, 0);
          line(ctx, [[tx(applied), 0], [tx(applied), height]], coral);
          marker(ctx, tx(applied), ty(sample.x[0]), coral, 9);
        } else {
          for (const path of paths) {
            const end = Math.min(path.points.length, index + 1 - path.start);
            const color = path.id === "other" ? blue : mint;
            ctx.globalAlpha = ranges ? .12 : .28;
            if (path.kind === "continuous") line(ctx, path.points, color, 3, path.id === "other");
            else for (const [x, y] of path.points) marker(ctx, x, y, color, 6);
            ctx.globalAlpha = ranges ? .48 : 1;
            if (end > 0) {
              if (path.kind === "continuous") line(ctx, path.points.slice(0, end), color, ranges ? 2 : 5, path.id === "other");
              else for (const [x, y] of path.points.slice(0, end)) marker(ctx, x, y, color, 6);
              const [x, y] = path.points[end - 1];
              marker(ctx, x, y, path.id === "other" ? blue : coral, ranges ? 4 : 10);
            }
          }
          ctx.globalAlpha = 1;
        }
        ctx.font = "22px monospace";
        ctx.fillStyle = "#c4d7da";
        ctx.fillText(format(vertical[1]), 12, 29);
        ctx.fillText(format(vertical[0]), 12, height - 12);
      }
      small.clearRect(0, 0, 720, 72);
      small.drawImage(timeline, 0, 0);
      line(small, [[progress * 720, 0], [progress * 720, 72]], coral, 3);
    }

    function preparePlots() {
      if (c.sweep && !diagram) {
        diagram = h("canvas", { width, height });
        const layer = diagram.getContext("2d");
        for (const row of sweep.rows) for (const y of row.response)
          marker(layer, tx(row.value), ty(y), row.direction === 1 ? mint : blue, key === "h" ? 3.5 : 1.6);
      }
      if (!c.sweep && !spatial) paths = D.render.geometry(runs, { width, height, bounds: c.bounds }).paths;
      const bg = timeline.getContext("2d");
      bg.clearRect(0, 0, 720, 72);
      const y = CracktroPlot.linear(c.phase || spatial ? horizontal : vertical, [68, 4]).position;
      for (const [i, run] of runs.entries()) {
        const pts = run.samples.map(({ x }, j) => [j / c.steps * 720, y(x[0])]);
        line(bg, pts, ranges ? "#a4f9bf60" : i ? blue : mint, ranges ? 1 : 2, !ranges && i > 0);
      }
      if (policy) {
        line(bg, [[240, 0], [240, 72]], "#aec4c6", 2, true);
        const comparison = policy.getContext("2d");
        comparison.clearRect(0, 0, 720, 72);
        line(comparison, sweep.rows.map(({ value, final }) => [(value - 6) * 60, y(final[0])]), mint);
        marker(comparison, (applied - 6) * 60, y(runs[0].samples.at(-1).x[0]), coral);
      }
    }

    function directions({ glyphs }) {
      return glyphs.map(({ at, delta }) => {
        const length = Math.hypot(tx(at[0] + delta[0]) - tx(at[0]), ty(at[1] + delta[1]) - ty(at[1]));
        return { at, delta: delta.map(v => length ? v * 23 / length : 0) };
      });
    }
    async function update() {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      const chosen = Number(dial.value);
      number.textContent = format(chosen);
      loading = true;
      figure.setAttribute("aria-busy", "true");
      failure = undefined;
      notice.textContent = "";
      const parameters = { ...c.parameters }, config = { ...options, parameters };
      if (key === "initial") config.initial = [chosen, .5];
      else if (c.id === "intervention") {
        parameters.capacity = 6;
        config.interventions = [{ step: 100, parameters: { capacity: chosen } }];
      } else if (key !== "camera" && key !== "spread") parameters[key] = chosen;
      if (placed) config.initial = placed;
      const compute = (op, options) => D.compute({ op, model: c.model, options }, { signal,
        progress: analysis => { if (!signal.aborted && analysis < 1) player.set({ analysis }); },
      });
      const portrait = parameters => compute("portrait", { parameters, bounds: c.bounds, size: 15 });
      try {
        player.set({ analysis: 0, camera: spatial ? chosen : 0 });
        const next = key === "spread" ? await compute("ensemble", {
          ...config, runs: 24, seed: 17, axes: ["backlog"], draws: { capacity: { kind: "uniform", min: 10 - chosen, max: 10 + chosen } },
        }) : [await compute("run", config)];
        if (c.compare) next.push(await compute("run", { ...config, id: "other", initial: c.compare }));
        if (c.id === "intervention") {
          before ??= directions(await portrait(parameters));
          next.push(await compute("run", { ...options, parameters, id: "other" }));
          sweep ??= await compute("sweep", { parameter: "capacity", values: D.axis([6, 18], 25),
            initial: next[0].samples[100].x, steps: 200, dt: .2 });
        }
        if (c.id === "futures" && !grid) {
          const basin = await compute("basins", { bounds: c.bounds, size: 25, parameters, steps: 350, dt: .06, targets: [[1, 0], [0, 1]] });
          grid = { width: 25, height: 25, values: basin.cells.map(cell => cell.index + 1), palette: ["#455860", "#145348", "#1e3c64"] };
        }
        if (c.sweep && !sweep) sweep = await compute("sweep", key === "r" ?
          { parameter: key, values: D.axis(horizontal, 340), steps: 320, keep: 32 } :
          { parameter: key, values: D.axis(horizontal, 121), steps: 350, dt: .05, carry: true, reverse: true });
        const vectors = c.phase ? await portrait(policy ? { capacity: chosen } : parameters) : undefined;
        const summary = key === "spread" ? await D.compute({ op: "observations", model: "ensemble",
          args: [next, { quantiles: [.05, .95] }] }, { signal }) : undefined;
        if (signal.aborted) return;
        field = vectors && directions(vectors);
        ranges = summary?.points;
        runs = next;
        applied = chosen;
        preparePlots();
        player.replace(runs);
        player.set({ analysis: 1 });
      } catch (error) {
        if (signal.aborted) return;
        failure = error;
        notice.textContent = error.message;
        console.error(error);
      } finally {
        if (!signal.aborted) {
          loading = false;
          figure.setAttribute("aria-busy", "false");
        }
      }
    }
    function refresh() {
      if (spatial) {
        const camera = Number(dial.value);
        number.textContent = format(camera);
        player.set({ camera });
        if (runs || (loading && !request.signal.aborted)) return;
      }
      pending = update();
    }
    function pause(stop) {
      paused = stop;
      toggle.textContent = stop ? "Play" : "Pause";
      if (stop) player.pause();
      else {
        if (Number(scrub.value) === 1000) player.seek(0);
        player.play();
      }
    }
    toggle.onclick = () => {
      if (CracktroDeck.reducedMotion()) player.seek(Number(scrub.value) === 1000 ? 0 : 1);
      else pause(!paused);
    };
    scrub.oninput = () => { pause(true); player.seek(Number(scrub.value) / 1000); };
    reset.onclick = () => {
      placed = undefined;
      dial.value = String(value);
      refresh();
      pause(true);
      player.reset();
    };
    dial.oninput = refresh;
    if (c.id === "state") {
      function place(point) {
        placed = point;
        refresh();
        player.seek(0);
        pause(false);
      }
      plot.tabIndex = 0;
      plot.setAttribute("role", "group");
      plot.setAttribute("aria-label", "Starting state. Left and right change angle; up and down change angular speed.");
      plot.onclick = event => place(D.placement(canvas, event, c.bounds));
      plot.onkeydown = event => {
        const delta = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[event.key];
        if (!delta) return;
        event.preventDefault();
        event.stopPropagation();
        place((placed ?? model.initial).map((x, i) => Math.min(c.bounds[i][1], Math.max(c.bounds[i][0], x + delta[i]))));
      };
    }
    for (const input of [scrub, dial]) input.onkeydown = event => {
      if (/^(Arrow|Home|End|Page)/.test(event.key)) event.stopPropagation();
    };
    return {
      group: "dark", el, graph: player.graph,
      enter() { paused = false; toggle.textContent = "Pause"; refresh(); },
      leave() { request?.abort(); },
      async still() { await pending; if (failure) throw failure; },
      remaining() { return loading ? 1 : 0; },
      reading: { blocks: [{ type: "text", text: `${c.text} ${c.prompt} Illustrative model. ${model.assumptions.join(" ")}` +
        (policy ? " At day 60, backlog is about 89 with capacity six versus 12 after raising capacity to twelve on day 20." : "") }] },
    };
  }
  for (const chapter of chapters) CracktroDeck.slide({ id: chapter.id, build: kit => build(chapter, kit) });
  CracktroDeck.create({ scheme: "dark" });
})();
