/* global CracktroDeck, study */
// Illustrative M/M/3 queue. Only the worker determines arrivals, completions and occupancy.
(() => {
  const model = new URL("../../../sim/work-queue.js", document.currentScript.src).href;
  CracktroDeck.slide({
    id: "backlog",
    build({ h }) {
      const checkpoints = [40, 100, 180];
      let active, snapshot, pending, failed;
      const scene = {
        camera: { type: "orthographic", height: 8.6, position: [5,5,8], target: [0,1,0] },
        objects: [
          { id: "platform", color: "#37556c", position: [0,-.2,0], scale: [5.4,.36,6] },
          { id: "jobs", color: "#ffffff", instances: 180 },
          { id: "workers", color: "#ffffff", geometry: "cylinder", instances: 3 },
        ],
      };
      const { el, scene3D, readout } = study(h, 2, "Queueing   /   Simulation", "The backlog", "builds up.",
        "Three workers can finish 1.5 jobs per second on average. At 3 arrivals per second, the waiting line grows.",
        "Each block is a waiting job. The three cylinders are workers. The counts come from a seeded queue simulation.",
        scene, {
          snapshot: () => snapshot,
          update({ nodes }, frame, sample) {
            const jobs = nodes.get("jobs"), workers = nodes.get("workers");
            jobs.count = sample?.state.queued ?? 0;
            workers.count = sample?.state.workers ?? 0;
            for (let i = 0; i < jobs.count; i++) {
              const tier = Math.floor(i/20);
              jobs.instance(i, [i%5-2, .46+tier, Math.floor(i/5)%4-2], [.95, .57+.1*tier, .24], [.91,.91,.91]);
            }
            for (let i = 0; i < workers.count; i++)
              workers.instance(i, [(i-1)*1.6,.45,2.2], i < sample.state.busy ? [.32,1,.88] : [.4,.5,.6], [1.14,.9,1.14]);
          },
        });
      function unavailable(error) {
        failed = true;
        snapshot = undefined;
        pending.resolve();
        readout.textContent = "Simulation unavailable";
        console.error("Work queue:", error);
      }
      function seek(i) {
        if (!active || failed) return;
        const q = active;
        if (snapshot) pending = Promise.withResolvers();
        snapshot = undefined;
        readout.textContent = "Sampling queue…";
        q.seek({ step: checkpoints[i] }).catch(error => { if (active === q) unavailable(error); });
      }
      const steps = CracktroDeck.stepper(2, { el, onStep: seek });
      const slide = {
        id: "backlog", group: "dark", el, ...steps,
        graph: {
          scene3D,
          inputs: () => snapshot ? { "--waiting": snapshot.state.queued } : {},
          soundtrack: {
            rim: { instrument: "drone", notes: [66], bind: {
              gain: { source: "--waiting", input: [15, 55], range: [.023, 0], smooth: .24 },
            } },
            floor: { instrument: "pad", notes: [54], cutoff: 480, bind: {
              gain: { source: "--waiting", input: [15, 55], range: [0, .03], smooth: .24 },
            } },
          },
        },
        notes: "Illustrative M/M/3 queue: Poisson arrivals, independent exponential service, unlimited waiting space. Step between event counts, not equal intervals of time.",
        enter(dir) {
          pending?.resolve();
          active = snapshot = undefined;
          failed = false;
          pending = Promise.withResolvers();
          readout.textContent = "Starting queue…";
          steps.enter(dir);
        },
        remaining: () => !snapshot && !failed ? 1 : 0,
        still: () => pending.promise,
        leave() {
          pending?.resolve();
          pending = active = snapshot = undefined;
        },
      };
      slide.graph.sim = {
        autostart: false,
        sims: { queue: { model, seed: 7, config: { workers: 3, arrivalRate: 3, serviceRate: .5 } } },
        ready({ queue }) {
          if (queue.status === "FAILED") return unavailable(queue.error);
          active = queue;
          queue.onFrame(sample => {
            if (active !== queue || sample.runId !== queue.runId || sample.position.step !== checkpoints[steps.current()]) return;
            snapshot = sample;
            readout.textContent = `${sample.state.queued} waiting / ${sample.state.busy} busy / ${sample.state.served} done`;
            pending.resolve();
          });
          seek(steps.current());
        },
      };
      return slide;
    },
  });
})();
