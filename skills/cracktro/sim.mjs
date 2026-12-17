// Node entry for Cracktro micro-simulators: the same engine/sim.js API plus a worker_threads adapter, so simulator
// models and slide-side code can be tested without a browser. Simulation code still runs only in a worker, and only
// from files (sim-worker.cjs loads engine/sim.js and the model file).
//
//   import { CracktroSim, nodeWorker } from "./sim.mjs";
//   const sim = CracktroSim.create({ name: "queue", worker: nodeWorker("sim/work-queue.js"), config: { ... } });
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";

const require = createRequire(import.meta.url);
const SIM_JS = fileURLToPath(new URL("./engine/sim.js", import.meta.url));

/** @type {any} */
export const CracktroSim = require(SIM_JS);

const WORKER = fileURLToPath(new URL("./sim-worker.cjs", import.meta.url));

/**
 * Returns a `worker` factory for CracktroSim.create(): each call spawns a fresh worker thread running `model`, a
 * simulator .js file (a path resolved from the current directory, or a file: URL). Function models are refused:
 * Cracktro never runs inline code.
 * @param {string | URL} model
 */
export function nodeWorker(model) {
  if (typeof model !== "string" && !(model instanceof URL))
    throw new TypeError("nodeWorker(model) needs a simulator .js file path or file: URL; inline function models are refused");
  const file = String(model).startsWith("file:") ? fileURLToPath(model) : resolve(String(model));
  if (!file.endsWith(".js")) throw new TypeError(`nodeWorker(model) needs a .js file, not ${file}`);
  const workerData = { sim: SIM_JS, file };
  return () => {
    const w = new Worker(WORKER, { workerData });
    /** @type {Map<Function, Function>} */
    const wraps = new Map();
    let exited = false;
    w.on("exit", () => { exited = true; });
    return {
      thread: w,
      get exited() { return exited; },
      postMessage: (/** @type {string} */ m) => w.postMessage(m),
      addEventListener(/** @type {string} */ type, /** @type {Function} */ fn) {
        const wrap = type === "message" ? (/** @type {any} */ data) => fn({ data })
          : type === "error" ? (/** @type {any} */ error) => fn({ error, message: error?.message })
          : type === "messageerror" ? (/** @type {any} */ error) => fn({ error, message: "messageerror" })
          : null;
        if (!wrap) return;
        wraps.set(fn, wrap);
        w.on(type, /** @type {any} */ (wrap));
      },
      removeEventListener(/** @type {string} */ type, /** @type {Function} */ fn) {
        const wrap = wraps.get(fn);
        if (wrap) { wraps.delete(fn); w.off(type, /** @type {any} */ (wrap)); }
      },
      terminate: () => { w.terminate(); },
    };
  };
}

// WatchState can deliver a snapshot after the Step or Seek response under backpressure.
export async function stateAt(sim, step) {
  const { promise, resolve, reject } = Promise.withResolvers();
  const timer = setTimeout(() => reject(new Error(`missing snapshot at step ${step}`)), 3000);
  const off = sim.subscribe(s => {
    if (s.runId === sim.runId && s.position.step === step) resolve(s.state);
  });
  try { return await promise; }
  finally { off(); clearTimeout(timer); }
}

export default CracktroSim;
