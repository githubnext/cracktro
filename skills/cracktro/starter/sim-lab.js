// The tutorial and the standalone lab use the same experiment controls.
const engineeringLab = (() => {
  const css = `
    .ct-lab { background: #0c1829; color: #f5f7fc; padding: 64px 90px; font: 28px/1.4 var(--sans); }
    .ct-lab header, .ct-lab footer { display: flex; align-items: center; justify-content: space-between; }
    .ct-lab header { font: 600 22px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: #a9c4ee; }
    .ct-lab h1 { font: 700 58px/1.1 var(--display); margin: 28px 0 14px; letter-spacing: -.035em; }
    .ct-lab p { margin: 0; color: #d2e0f5; }
    .ct-lab main { display: flex; gap: 28px; margin: 34px 0; }
    .ct-lab article { flex: 1; border-top: 5px solid currentColor; padding: 20px 32px; background: #172940; color: #85efd4; }
    .ct-lab article + article { color: #ffcc85; }
    .ct-lab h2 { font: 650 32px/1.2 var(--sans); margin: 0 0 12px; }
    .ct-lab dl { margin: 0; display: grid; grid-template-columns: 1fr auto; font-size: 26px; }
    .ct-lab dt, .ct-lab dd { border-top: 1px solid #415678; margin: 0; padding: 7px 0; }
    .ct-lab dt { color: #f5f7fc; }
    .ct-lab dd { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .ct-lab button { cursor: pointer; background: #a9c4ee; color: #0c1829; font: 650 25px var(--sans);
      border: 2px solid #a9c4ee; border-radius: 8px; padding: 14px 24px; margin-right: 20px; }
    .ct-lab button + button { color: inherit; background: transparent; }
    .ct-lab button:focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .ct-lab button[aria-disabled=true] { opacity: .65; cursor: default; }
    .ct-lab.tutorial { padding: 104px 140px 150px; font-size: 32px; }
    .ct-lab.tutorial h1 { font-size: 76px; }
    .ct-lab.tutorial dl { font-size: 30px; }
  `;

  /** @param {{ title?: string, trend?: () => (name: string, value: string | number, step: number) => SVGElement | null }} [options] */
  function kit(services, tutorial = false, options = {}) {
    const { h } = services;
    const { title: lab = "Engineering lab", trend } = options;
    return ({ engine, title, description, scenarios, steps, maxSteps = Infinity, advanceBy, metrics, lesson }) => {
      const section = (...content) => h("section", { class: `slide ct-lab${tutorial ? " tutorial" : ""}` },
        h("header", {}, `${lab} · ${engine}`, h("span", {}, tutorial ? "Up / Down: examples · Right: back to the talk" : "Arrow keys to change lesson")),
        h("h1", {}, title), h("p", {}, description), ...content);
      const base = {
        ...(tutorial ? { group: "features", under: "simulators" } : { group: "dark" }),
        notes: `${description} ${lesson}`,
      };
      if (!window.CracktroSim) {
        return { ...base, el: section(h("p", {}, lesson), h("p", {}, "Load sim.js to run the experiment.")) };
      }
      const trials = scenarios(window.CracktroSim);
      const advance = h("button", { type: "button" }, `Advance ${advanceBy}`);
      const rewind = h("button", { type: "button" }, "Rewind to start");
      const status = h("p", { role: "status" });
      const readings = trials.map(() => h("dl", {}));
      const el = section(
        h("main", {}, ...trials.map(({ label }, i) =>
          h("article", {}, h("h2", { "data-cr-preview": "visual" }, label), readings[i]))),
        h("footer", {}, h("div", {}, advance, rewind), status));
      let current;
      function lock(busy) {
        advance.setAttribute("aria-disabled", String(busy || current?.position.step >= maxSteps));
        rewind.setAttribute("aria-disabled", String(busy));
      }
      function fail(error) {
        current = null;
        lock(true);
        status.textContent = `Simulation unavailable: ${error.message}`;
      }
      async function move(reset) {
        const run = current;
        if (!run || (reset ? rewind : advance).getAttribute("aria-disabled") === "true") return;
        lock(true);
        try {
          if (reset) await run.seek(run === slide.sims.clock ? 0 : { step: 0 });
          else await run.step(Math.min(steps, maxSteps - run.position.step));
        } catch (error) {
          if (current === run) fail(error);
        } finally {
          if (current === run) lock(false);
        }
      }
      advance.addEventListener("click", () => move(false));
      rewind.addEventListener("click", () => move(true));
      /** @type {CracktroDeck.Slide} */
      const slide = {
        ...base, el,
        enter() {
          lock(true);
          status.textContent = "Loading simulation...";
          for (const reading of readings) reading.replaceChildren();
        },
        leave() { current = null; },
      };
      /** @type {CracktroDeck.Sim.AttachSpec} */
      const sim = {
        sims: Object.fromEntries(trials.map(({ model, config, seed }, i) => [`trial${i}`, { model, config, seed }])),
        sync: trials.length > 1, autostart: false, onError: fail,
        ready({ trial0 }, _, clock) {
          if (trial0.status === "FAILED") return fail(trial0.error ?? new Error("Worker failed to start"));
          const run = current = clock ?? trial0;
          const plots = readings.map(() => trend?.());
          /** @param {Record<string, CracktroDeck.Sim.Snapshot>} frame @param {CracktroDeck.Sim.Position} position */
          function render(frame, { step }) {
            if (current !== run) return;
            const failed = Object.values(frame).find(snapshot => snapshot.error);
            if (failed) return fail(new Error(failed.error));
            readings.forEach((reading, i) => {
              const snapshot = frame[`trial${i}`];
              reading.replaceChildren(...metrics(snapshot.state).flatMap(([name, value]) =>
                [h("dt", {}, name, plots[i]?.(name, value, step)), h("dd", {}, String(value))]));
            });
            status.textContent = `Step ${step}`;
          }
          if (clock) clock.onFrame(render);
          else trial0.onFrame(snapshot => render({ trial0: snapshot }, snapshot.position));
          lock(false);
        },
      };
      slide.graph = { sim };
      return slide;
    };
  }
  return { css, kit };
})();
Object.assign(globalThis, { engineeringLab });
