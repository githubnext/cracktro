// Node worker thread for sim.mjs nodeWorker(): emulates the DedicatedWorkerGlobalScope pieces simulators use
// (no `document`), loads engine/sim.js and then the simulator model file. It runs only files, never code strings.
import { parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import "./engine/sim.js";
const listeners = new Map();
globalThis.self = globalThis;
globalThis.postMessage = data => parentPort.postMessage(data);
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
// Model files are loaded with the module loader, not evaluated from text; they only use the CracktroSim global.
await import(pathToFileURL(workerData.file).href);
