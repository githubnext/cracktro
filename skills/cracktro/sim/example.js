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

  // Hardware-style knob panel (engine/knobs.js): the model's `control` hints pick knob, dial and fader; the panel
  // adds a spectrum band, a sun/moon switch and RESET. Edits are Input RPCs; the sky renders from snapshot inputs.
  window.CracktroDeck.slide({
    id: "sim-sky",
    css: `
      .sim-sky { display: flex; gap: 32px; align-items: stretch; }
      .sim-sky-view { flex: 1; min-height: 360px; border-radius: 12px; position: relative; overflow: hidden;
        background: linear-gradient(hsl(var(--hue, 200) 70% calc(var(--light, 60) * 1%)), hsl(var(--hue, 200) 40% calc(var(--light, 60) * .5%))); }
      .sim-sky-view i { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: white; opacity: var(--stars, 0); }
      .sim-sky-view b { position: absolute; inset: 0; background: radial-gradient(circle at 30% 40%, #fff8 0 18%, transparent 40%),
        radial-gradient(circle at 70% 30%, #fff6 0 14%, transparent 34%); opacity: var(--clouds, .5); }
    `,
    build({ h }) {
      const view = h("div", { class: "sim-sky-view", role: "img", "aria-label": "Simulated sky" });
      for (let i = 0; i < 40; i++) {
        const star = h("i", {});
        star.style.left = `${(i * 37) % 100}%`;
        star.style.top = `${(i * 53) % 60}%`;
        view.append(star);
      }
      view.append(h("b", {}));
      const slot = h("div", {}, h("p", {}, "Loading controls…"));
      const status = h("p", { role: "status" });
      const el = h("section", { class: "slide" }, h("h1", {}, "Turn the knobs"), h("div", { class: "sim-sky" }, slot, view), status);
      let sim = null, panel = null, active = false;
      const stop = () => { panel?.close(); panel = null; const old = sim; sim = null; old?.close(); };
      return {
        group: "dark", el,
        async enter() {
          active = true;
          stop();
          status.textContent = "";
          let current;
          try {
            current = sim = CracktroSim.create({
              slide: "sim-sky", name: "sky",
              model: Sim => Sim.simulator({
                service: "cracktro.sim.examples.v1.Sky",
                model: "fixed-step",
                types: {
                  State: { stars: [1, "double"] },
                  Input: { clouds: [1, "double"], style: [2, "Style"], hue: [3, "double"], lo: [4, "double"], hi: [5, "double"], stars: [6, "double"], night: [7, "bool"] },
                },
                enums: { Style: ["PIXAR", "STYLE", "REAL"] },
                state: "State", input: "Input",
                inputs: {
                  clouds: { label: "Clouds", min: 0, max: 1, default: 0.5, control: "knob" },
                  style: { label: "Style", control: "knob" },
                  hue: { label: "Colour", min: 0, max: 360, step: 1, default: 200, control: "dial" },
                  lo: { label: "Visible spectrum", min: 380, max: 750, step: 1, default: 420, unit: "nm" },
                  hi: { label: "High", min: 380, max: 750, step: 1, default: 700, unit: "nm" },
                  stars: { label: "Stars", min: 0, max: 100, step: 1, default: 40, control: "fader" },
                  night: { label: "Day/Night", default: false, control: "switch" },
                },
                init: () => ({ stars: 40, night: false }),
                onInput: (s, v) => { if (v.stars !== undefined) s.stars = v.stars; if (v.night !== undefined) s.night = v.night; },
                step() {},
                publicState: s => ({ stars: s.night ? s.stars / 100 : 0 }),
              }),
              onError: () => { if (active && sim === current) status.textContent = "Could not load the simulation."; },
            });
            const [, kit] = await Promise.all([current.ready, CracktroSim.knobs()]);
            if (!active || sim !== current || !kit) return;
            panel = current.panel([
              ["clouds", "style", "hue"],
              [{ band: ["lo", "hi"] }, "stars"],
              [{ name: "night", options: [{ value: false, label: "day", icon: "sun" }, { value: true, label: "night", icon: "moon" }] }],
            ], { title: "Sky" });
            slot.replaceChildren(panel.el);
            current.onFrame(snapshot => {
              if (!active || sim !== current || !snapshot.inputs) return;
              const v = snapshot.inputs;
              view.style.setProperty("--hue", String(v.hue));
              view.style.setProperty("--light", String(v.night ? 18 : 62));
              view.style.setProperty("--clouds", String(v.clouds));
              view.style.setProperty("--stars", String(snapshot.state.stars));
            });
            await current.start();
          } catch {
            if (active && (!current || sim === current)) status.textContent = "Could not load the simulation.";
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
