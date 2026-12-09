// Node entry for Cracktro micro-simulators: the same engine/sim.js API plus a worker_threads adapter, so simulator
// models and slide-side code can be tested without a browser. Simulation code still runs only in a worker.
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

// Runs inside the worker thread: emulates the DedicatedWorkerGlobalScope pieces simulators use (no `document`).
const BOOTSTRAP = `
const { parentPort, workerData } = require("node:worker_threads");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const listeners = new Map();
globalThis.self = globalThis;
globalThis.postMessage = (data, transfer) => parentPort.postMessage(data, transfer || []);
globalThis.addEventListener = (type, fn) => {
  const wrap = type === "message" ? data => fn({ data })
    : type === "unhandledrejection" ? reason => fn({ reason })
    : type === "error" ? error => fn({ error, message: error && error.message })
    : null;
  if (!wrap) return;
  listeners.set(fn, wrap);
  if (type === "message") parentPort.on("message", wrap);
  else process.on(type === "error" ? "uncaughtException" : "unhandledRejection", wrap);
};
globalThis.removeEventListener = (type, fn) => {
  const wrap = listeners.get(fn);
  if (!wrap) return;
  listeners.delete(fn);
  if (type === "message") parentPort.off("message", wrap);
  else process.off(type === "error" ? "uncaughtException" : "unhandledRejection", wrap);
};
globalThis.importScripts = (...files) => { for (const f of files) vm.runInThisContext(readFileSync(f, "utf8"), { filename: f }); };
globalThis.CracktroSim = require(workerData.sim);
if (workerData.file) importScripts(workerData.file);
else vm.runInThisContext("(" + workerData.source + ")(self.CracktroSim)", { filename: "inline-simulator.js" });
`;

/**
 * Returns a `worker` factory for CracktroSim.create(): each call spawns a fresh worker thread running `model`,
 * a simulator script path (resolved from the current directory) or a self-contained function `(CracktroSim) => ...`.
 * @param {string | Function} model
 */
export function nodeWorker(model) {
  const workerData = typeof model === "function"
    ? { sim: SIM_JS, source: model.toString() }
    : { sim: SIM_JS, file: resolve(String(model)) };
  return () => {
    const w = new Worker(BOOTSTRAP, { eval: true, workerData });
    /** @type {Map<Function, Function>} */
    const wraps = new Map();
    let exited = false;
    w.on("exit", () => { exited = true; });
    return {
      thread: w,
      get exited() { return exited; },
      postMessage: (/** @type {any} */ m, /** @type {any[]} */ t) => w.postMessage(m, t || []),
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

export default CracktroSim;
