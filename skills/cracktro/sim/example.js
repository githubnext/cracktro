/* global CracktroSim */
// Example slides that consume the reference simulators. Load after runtime.js and sim.js, next to this folder's
// models (work-queue.js, handshake.js, monte-carlo.js). Visuals are deliberately plain DOM: the point is the wiring.
// Each slide attaches its simulators, so they start when the slide enters and stop when it is left.
(() => {
  const here = /** @type {HTMLScriptElement} */ (document.currentScript).src;
  const model = (/** @type {string} */ file) => new URL(file, here).href;

  // One discrete-event simulator; → injects a burst of work through a domain RPC.
  window.CracktroDeck.slide({
    id: "sim-work-queue",
    build({ h }) {
      const queued = h("b", {}, "0"), served = h("b", {}, "0"), util = h("b", {}, "0%"), bar = h("i", { class: "sim-bar" });
      const el = h("section", { class: "slide" },
        h("h1", {}, "A work queue, simulated"),
        h("p", {}, "Queued ", queued, " · served ", served, " · utilization ", util),
        h("div", { class: "sim-track" }, bar));
      let bursts = 0;
      return CracktroSim.attach({
        group: "dark", el,
        enter() { bursts = 0; },
        onNext() {
          if (bursts >= 2) return false;
          bursts++;
          this.sims.sims?.queue.commands.Inject({ count: 8 }).catch(() => {});
          return true;
        },
        steps: () => [bursts, 2],
      }, {
        sims: { queue: { model: model("work-queue.js"), seed: 7, config: { workers: 3 } } },
        ready({ queue }) {
          queue.setSpeed(4);
          queue.bind(queued, "queued");
          queue.bind(served, "served");
          queue.bind(util, "utilization", { format: (/** @type {number} */ u) => `${Math.round(u * 100)}%` });
          queue.bind(bar, "queued", { style: "--fill", format: (/** @type {number} */ n) => String(Math.min(1, n / 20)) });
        },
      });
    },
  });

  // An event-driven protocol state machine driven entirely by slide steps (autostart off).
  window.CracktroDeck.slide({
    id: "sim-handshake",
    build({ h }) {
      const client = h("b", {}, "CLOSED"), server = h("b", {}, "LISTEN"), log = h("pre", {});
      const el = h("section", { class: "slide" }, h("h1", {}, "A handshake, one event per step"), h("p", {}, "client ", client, " · server ", server), log);
      let n = 0;
      return CracktroSim.attach({
        group: "dark", el,
        enter() { n = 0; },
        onNext() {
          const sim = this.sims.sims?.tcp;
          if (!sim || n >= 6) return false;
          (n++ === 0 ? sim.commands.Connect({}) : sim.step()).catch(() => {});
          return true;
        },
        steps: () => [n, 6],
      }, {
        autostart: false,
        sims: { tcp: { model: model("handshake.js"), seed: 1 } },
        ready({ tcp }) {
          tcp.bind(client, "client");
          tcp.bind(server, "server");
          tcp.onFrame((/** @type {any} */ s) => { log.textContent = (s.state.log || []).join("\n"); });
        },
      });
    },
  });

  // Several independent heavy simulators on one slide: each has its own worker, clock and lifecycle.
  window.CracktroDeck.slide({
    id: "sim-monte-carlo",
    build({ h }) {
      const names = ["a", "b", "c"];
      const cells = Object.fromEntries(names.map(n => [n, h("b", {}, "…")]));
      const el = h("section", { class: "slide" }, h("h1", {}, "Three estimates of π, three workers"),
        ...names.map(n => h("p", {}, `worker ${n}: `, cells[n])));
      return CracktroSim.attach({ group: "dark", el }, {
        sims: Object.fromEntries(names.map(n => [n, { model: model("monte-carlo.js"), config: { batch: 1_000_000 } }])),
        ready(sims) {
          for (const n of names) {
            sims[n].bind(cells[n], (/** @type {any} */ s) => `${s.state.estimate.toFixed(5)} ± ${s.state.stderr.toExponential(1)} (${s.state.samples.toExponential(1)} samples)`);
          }
        },
      });
    },
  });
})();
