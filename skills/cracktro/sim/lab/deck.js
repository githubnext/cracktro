/* global CracktroSim */
// The four lessons share controls. A paired lesson renders only matched snapshots.
(() => {
  const css = `
    .engineering { background: #0c1829; color: #f5f7fc; padding: 64px 90px; font: 28px/1.4 system-ui, sans-serif; }
    .engineering header, .engineering footer { display: flex; align-items: center; justify-content: space-between; }
    .engineering header { font: 600 22px ui-monospace, monospace; letter-spacing: .08em; text-transform: uppercase; color: #a9c4ee; }
    .engineering h1 { font: 700 58px/1.1 system-ui, sans-serif; margin: 28px 0 14px; letter-spacing: -.035em; }
    .engineering p { margin: 0; color: #d2e0f5; }
    .engineering main { display: flex; gap: 28px; margin: 34px 0; }
    .engineering article { flex: 1; border-top: 5px solid currentColor; padding: 20px 32px; background: #172940; color: #85efd4; }
    .engineering article + article { color: #ffcc85; }
    .engineering h2 { font: 650 32px/1.2 system-ui, sans-serif; margin: 0 0 12px; }
    .engineering dl { margin: 0; display: grid; grid-template-columns: 1fr auto; font-size: 26px; }
    .engineering dt, .engineering dd { border-top: 1px solid #415678; margin: 0; padding: 7px 0; }
    .engineering dt { color: #f5f7fc; }
    .engineering dd { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .engineering button { cursor: pointer; background: #a9c4ee; color: #0c1829; font: 650 25px system-ui, sans-serif;
      border: 2px solid #a9c4ee; border-radius: 8px; padding: 14px 24px; margin-right: 20px; }
    .engineering button + button { color: inherit; background: transparent; }
    .engineering button:focus-visible { outline: 4px solid white; outline-offset: 5px; }
    .engineering button[aria-disabled=true] { opacity: .65; cursor: default; }
  `;

  window.simLab = ({ id, title, description, scenarios, steps, metrics }) => window.CracktroDeck.slide({
    id,
    build({ h }) {
      const advance = h("button", { type: "button" }, `Advance ${steps} steps`);
      const rewind = h("button", { type: "button" }, "Rewind to start");
      const status = h("p", { role: "status" });
      const readings = scenarios.map(() => h("dl", {}));
      const el = h("section", { class: "slide engineering" },
        h("header", {}, "Engineering lab", h("span", {}, "Arrow keys to change lesson")),
        h("h1", {}, title), h("p", {}, description),
        h("main", {}, ...scenarios.map(({ label }, i) =>
          h("article", {}, h("h2", {}, label), readings[i]))),
        h("footer", {}, h("div", {}, advance, rewind), status));
      let current;
      function lock(busy) {
        for (const button of [advance, rewind]) button.setAttribute("aria-disabled", String(busy));
      }
      function fail(error) {
        current = null;
        lock(true);
        status.textContent = `Simulation unavailable: ${error.message}`;
      }
      async function move(reset) {
        const run = current;
        if (!run || advance.getAttribute("aria-disabled") === "true") return;
        lock(true);
        try {
          if (reset) await run.seek(run === slide.sims.clock ? 0 : { step: 0 });
          else await run.step(steps);
        } catch (error) {
          if (current === run) fail(error);
        } finally {
          if (current === run) lock(false);
        }
      }
      advance.addEventListener("click", () => move(false));
      rewind.addEventListener("click", () => move(true));
      const slide = CracktroSim.attach({
        group: "dark", el,
        enter() {
          lock(true);
          status.textContent = "Loading simulation...";
          for (const reading of readings) reading.replaceChildren();
        },
        leave() { current = null; },
      }, {
        sims: Object.fromEntries(scenarios.map(({ model, config, seed }, i) => [`trial${i}`, { model, config, seed }])),
        sync: scenarios.length > 1, autostart: false, onError: fail,
        ready({ trial0 }, _, clock) {
          if (trial0.status === "FAILED") return fail(trial0.error ?? new Error("Worker failed to start"));
          const run = current = clock ?? trial0;
          run.onFrame((frame, position) => {
            if (current !== run) return;
            if (frame.error) return fail(new Error(frame.error));
            readings.forEach((reading, i) => {
              const snapshot = clock ? frame[`trial${i}`] : frame;
              reading.replaceChildren(...metrics(snapshot.state).flatMap(([name, value]) =>
                [h("dt", {}, name), h("dd", {}, String(value))]));
            });
            status.textContent = `Step ${(position ?? frame.position).step}`;
          });
          lock(false);
        },
      });
      return slide;
    },
  });
  document.addEventListener("DOMContentLoaded", () => {
    window.CracktroDeck.create({ width: 1600, height: 900, scheme: "dark", css });
  });
})();
