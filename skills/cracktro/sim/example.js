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

  // Slider-first comparison: two illustrative batches of eight jobs, with no carryover between batches.
  window.CracktroDeck.slide({
    id: "sim-capacity",
    css: `
      .sim-capacity-panel { --thumb: 32px; padding: 24px; border: 1px solid #a371f7; border-radius: 12px; background: #151b23; color: #f0f6fc; }
      .sim-capacity-panel .cr-sim-slider-label { display: grid; grid-template-columns: auto minmax(0, 1fr) 80px; gap: 30px; align-items: center; font-size: 32px; font-weight: 700; }
      .sim-capacity-panel .cr-sim-slider-hint { display: block; margin-bottom: 8px; font-size: 20px; }
      .sim-capacity-panel .cr-sim-slider-input { appearance: none; width: 100%; height: 48px; margin: 0; background: transparent; --stop: calc(var(--cr-sim-slider-fill, 0) * (100% - var(--thumb)) + var(--thumb) / 2); --track: linear-gradient(to right, #a371f7 var(--stop), #6e7681 var(--stop)); }
      .sim-capacity-panel .cr-sim-slider-input::-webkit-slider-runnable-track { height: 8px; background: var(--track); }
      .sim-capacity-panel .cr-sim-slider-input::-moz-range-track { height: 8px; background: var(--track); }
      .sim-capacity-panel .cr-sim-slider-input::-webkit-slider-thumb { appearance: none; box-sizing: border-box; width: var(--thumb); height: var(--thumb); margin-top: -12px; border: 1px solid white; border-radius: 2px; background: #a371f7; }
      .sim-capacity-panel .cr-sim-slider-input::-moz-range-thumb { box-sizing: border-box; width: var(--thumb); height: var(--thumb); border: 1px solid white; border-radius: 2px; background: #a371f7; }
      .sim-capacity-panel .cr-sim-slider-input:focus-visible { outline: 3px solid #f0f6fc; outline-offset: 4px; }
      .sim-capacity-panel .cr-sim-slider-input:disabled { opacity: .45; }
      .sim-capacity-panel .cr-sim-slider-value { text-align: center; font-size: 48px; color: #d2a8ff; }
      .sim-capacity-panel .cr-sim-slider-ticks { display: flex; justify-content: space-between; margin: 0 4px; font-size: 18px; }
      .sim-capacity-panel .cr-sim-slider-tick.selected { color: #d2a8ff; font-weight: 800; }
      .sim-capacity-results { display: flex; gap: 24px; }
      .sim-capacity-results[hidden] { display: none; }
      .sim-capacity-results > div { flex: 1; padding: 24px; border: 1px solid #6e7681; border-radius: 12px; }
      .sim-capacity-results meter { width: 100%; }
    `,
    build({ h }) {
      const status = h("p", { role: "status" });
      const controlSlot = h("div", { class: "sim-capacity-slot" }, h("p", {}, "Loading runner slider…"));
      const fixed = h("meter", { min: "0", max: "8", value: "0", "aria-label": "Fixed peak waiting" });
      const staggered = h("meter", { min: "0", max: "8", value: "0", "aria-label": "Staggered peak waiting" });
      const fixedCount = h("b", {}, "–"), staggeredCount = h("b", {}, "–");
      const results = h("div", { class: "sim-capacity-results", hidden: "" },
        h("div", {}, h("h2", {}, "Fixed"), h("p", {}, "Eight jobs arrive together"), fixed, h("p", {}, "Peak waiting: ", fixedCount)),
        h("div", {}, h("h2", {}, "Staggered"), h("p", {}, "Two batches of four"), staggered, h("p", {}, "Peak waiting: ", staggeredCount)));
      const el = h("section", { class: "slide" },
        h("h1", {}, "Staggering cuts the queue"),
        controlSlot,
        status,
        h("p", {}, "Illustrative: eight equal jobs; the first staggered batch finishes before the second arrives."),
        results);
      let sim = null, control = null, slider = null, active = false;
      const stop = () => {
        const old = sim;
        sim = null;
        if (control) {
          control.close();
          control.input.disabled = true;
        }
        old?.close();
      };
      const fail = () => {
        stop();
        results.hidden = true;
        status.textContent = "Could not load the simulation. Reload this slide to try again. If using a local preview, restart its server before reloading.";
      };
      return {
        group: "dark", el,
        async enter() {
          active = true;
          stop();
          control = null;
          slider = null;
          controlSlot.replaceChildren(h("p", {}, "Loading runner slider…"));
          results.hidden = true;
          status.textContent = "Loading simulation…";
          let current;
          try {
            current = sim = CracktroSim.create({
              slide: "sim-capacity", name: "queue",
              model: Sim => Sim.simulator({
                service: "cracktro.sim.examples.v1.Capacity",
                model: "fixed-step",
                types: { State: { fixed: [1, "uint32"], staggered: [2, "uint32"] }, Input: { slots: [1, "uint32"] } },
                state: "State", input: "Input",
                inputs: { slots: { label: "Runner slots", min: 3, max: 12, step: 1, default: 3 } },
                init: () => ({ slots: 3 }),
                onInput: (s, v) => { if (v.slots !== undefined) s.slots = v.slots; },
                step() {},
                publicState: s => ({ fixed: Math.max(0, 8 - s.slots), staggered: Math.max(0, 4 - s.slots) }),
              }),
              onError: () => { if (active && sim === current) fail(); },
            });
            await current.ready;
            if (!active || sim !== current) return;
            control = current.slider("slots", {
              className: "sim-capacity-panel",
              hint: "Drag or use the arrow keys",
              format: n => String(n),
            });
            slider = control.input;
            controlSlot.replaceChildren(control.el);
            current.onFrame(snapshot => {
              if (!active || sim !== current) return;
              if (snapshot.error) { fail(); return; }
              const { fixed: a, staggered: b } = snapshot.state;
              fixed.value = a; staggered.value = b;
              fixedCount.textContent = String(a); staggeredCount.textContent = String(b);
              status.textContent = a && b ? "Both schedules queue." : a ? "Only the fixed schedule queues." : "Neither schedule queues.";
              results.hidden = false;
            });
            await current.start();
          } catch {
            if (active && (!current || sim === current)) fail();
          }
        },
        leave() { active = false; stop(); },
      };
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
