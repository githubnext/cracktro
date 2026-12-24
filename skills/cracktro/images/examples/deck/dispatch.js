// Illustrative: nine identical parcels, fixed service times, unlimited waiting space.
window.CracktroDeck.slide({
  id: "dispatch",
  css: `
    .dispatch { display:grid; grid-template-columns:460px 900px; gap:60px; padding:80px 90px;
      background:#f8f1e2; color:#282621; font:34px/1.32 system-ui,sans-serif; }
    .dispatch h1 { margin:36px 0; font:bold 76px/1.03 Georgia,serif; letter-spacing:-2px; }
    .dispatch p { margin:0 0 40px; }
    .dispatch small { color:#b4351e; font:bold 22px/1.3 ui-monospace,monospace; text-transform:uppercase; }
    .dispatch button { background:#b4351e; color:#fff; font:bold 30px system-ui,sans-serif;
      border:0; padding:18px 30px; cursor:pointer; }
    .dispatch button:focus-visible { outline:5px solid #282621; outline-offset:6px; }
    .dispatch-scene { position:relative; width:900px; height:600px; }
    .dispatch-scene p { position:absolute; top:200px; left:28px; width:232px; padding:18px;
      font:600 28px/1.25 system-ui,sans-serif; background:#f8f1e2; border-left:8px solid #b4351e; }
    .dispatch-parcel { position:absolute; width:36px; height:32px; background:#d54b26;
      border:2px solid #282621; box-shadow:5px -4px 0 #762d1a; transform:skewY(6deg); }
    .dispatch-parcel::before { content:""; display:block; margin:auto; width:9px; height:100%; background:#f8d99f; }
    .dispatch-counts { display:flex; justify-content:space-between; margin-top:22px;
      padding-top:18px; border-top:3px solid; font:28px/1.35 system-ui,sans-serif; }
    .dispatch-counts strong { display:block; font-size:34px; }
  `,
  build({ h }) {
    const belt = h("div", { "aria-hidden": "true" });
    const counts = h("div", { class: "dispatch-counts", role: "status" });
    const toggle = h("button", { type: "button", disabled: true }, "Add two sorters");
    const el = h("section", { class: "slide dispatch" },
      h("div", {},
        h("small", {}, "Illustrative simulation  /  05"),
        h("h1", {}, "Will more sorters ship more parcels?"),
        h("p", {}, "Nine parcels arrive together. Each takes two seconds to sort and two to load. There’s one loading bay."),
        toggle),
      h("div", {},
        h("div", { class: "dispatch-scene" },
          window.CracktroDeck.image("depot", { width: 900, height: 600, fit: "cover" }),
          h("p", {}, "Red boxes are waiting parcels."), belt),
        counts));

    let active, inputs = {};
    function unavailable() {
      inputs = {};
      toggle.disabled = true;
      belt.replaceChildren();
      counts.textContent = "Simulation unavailable. Check the preview server and re-enter this slide.";
    }
    async function run(queue, workers) {
      toggle.disabled = true;
      try {
        await queue.reset();
        await queue.call("SetWorkers", { name: "Sort", workers });
        await queue.call("Inject", { count: 9 });
        await queue.seek({ time: 6 });
      } catch {
        if (queue === active) unavailable();
      }
    }
    const step = window.CracktroDeck.stepper(1, {
      el,
      onStep(i) { if (active && !toggle.disabled) run(active, i ? 3 : 1); },
    });
    toggle.onclick = () => step.current() ? step.onPrev() : step.onNext();
    const slide = {
      id: "dispatch", group: "light", el, ...step,
      graph: {
        inputs: () => inputs,
        soundtrack: {
          bay: { instrument: "pad", notes: [53], cutoff: 460, bind: {
            gain: { source: "--bay-busy", range: [0, .021] },
          } },
          // Presence, not length: a longer queue should not sound like higher throughput.
          sort: { instrument: "drone", notes: [60], pan: -.55, bind: {
            gain: { source: "--sort-wait", range: [0, .021], smooth: .16 },
          } },
          load: { instrument: "drone", notes: [48], pan: .55, bind: {
            gain: { source: "--load-wait", range: [0, .023], smooth: .16 },
          } },
        },
      },
      notes: "Illustrative prediction challenge. Nine identical parcels, unlimited queues, no travel time. Predict shipments after six seconds. Add two sorters, keeping the single bay fixed. The wait moves downstream; more sorting does not speed up loading. Compare waiting with busy, not just the boxes on the belt. These are not depot measurements.",
      enter(dir) {
        step.enter(dir);
        counts.textContent = "Starting simulation…";
      },
      leave() {
        active = null;
        inputs = {};
        toggle.disabled = true;
        belt.replaceChildren();
      },
    };
    if (!window.CracktroSim) {
      slide.enter = unavailable;
      return slide;
    }
    slide.graph.sim = {
      autostart: false,
      sims: { queue: {
        ...window.CracktroSim.pipeline({
          stages: [{ name: "Sort", serviceTime: 2 }, { name: "Load", serviceTime: 2 }],
        }),
        onError: unavailable,
      } },
      ready({ queue }) {
        if (queue.status === "FAILED") return unavailable();
        active = queue;
        queue.onFrame(({ position, state, runId }) => {
          if (queue !== active || runId !== queue.runId || position.time !== 6) return;
          const [sort, load] = state.stages;
          // Navigation can change the requested comparison while a seek is pending.
          const wanted = step.current() ? 3 : 1;
          if (sort.workers !== wanted) return run(queue, wanted);
          inputs = { "--sort-wait": sort.queued, "--load-wait": load.queued, "--bay-busy": load.busy };
          // The empty belt in the 900 × 600 depot frame slopes down to the right.
          const waiting = (stage, end) => Array.from({ length: stage.queued }, (_, i) => {
            const x = end - i * 46;
            return h("i", { class: "dispatch-parcel", style: { left: `${x}px`, top: `${176 + x * .113}px` } });
          });
          belt.replaceChildren(...waiting(sort, 510), ...waiting(load, 730));
          const metric = (label, value) => h("div", {}, h("strong", {}, label), value);
          counts.replaceChildren(
            metric(sort.workers === 1 ? "1 sorter" : `${sort.workers} sorters`, `${sort.queued} waiting · ${sort.busy} busy`),
            metric("1 loading bay", `${load.queued} waiting · ${load.busy} busy`),
            metric(`${state.completed} shipped`, `after ${position.time} seconds`));
          toggle.textContent = sort.workers === 1 ? "Add two sorters" : "Use one sorter";
          toggle.disabled = false;
        });
        run(queue, step.current() ? 3 : 1);
      },
    };
    return slide;
  },
});
