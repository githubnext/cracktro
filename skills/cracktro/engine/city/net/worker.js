// Runs a city server in a Web Worker. The page calls spawn() to start a worker and connect() clients to it; the
// worker calls worker() to host the server. Control frames on the Worker itself (same JSON envelope as rpc.js):
//   init  { data, rate }   start the server                     page -> worker
//   port  {}               serve one client on the transferred MessagePort   page -> worker
//   close {}               stop the server and close the worker  page -> worker
//   ready {}               the server is running                worker -> page
//   fatal { s }            the server failed to start           worker -> page (and on every later client port)
"use strict";

const { Code, CityError, toStatus, fromStatus, frame, parseFrame, portEndpoint } = require("./rpc.js");
const { createServer } = require("./server.js");
const { connect } = require("./client.js");

const root = globalThis;
// Resolved while the bundle evaluates: the worker loads this same file with importScripts.
const SELF_URL = (() => { try { return root.document?.currentScript?.src || ""; } catch { return ""; } })();

/**
 * Starts a city server in a Web Worker. options: data (repository state); game, either a self-contained function
 * City => game definition (its source is copied into the worker, as engine/sim.js does with models, so it must not
 * use outer variables) or the URL of a classic script that calls CracktroCity.worker(City => definition); rate
 * (snapshot Hz); city (URL of engine/city.js, defaulting to the script that loaded it).
 * Returns { ready, worker, connect(options), terminate() }.
 */
function spawn(options = {}) {
  if (typeof root.Worker !== "function" || typeof root.Blob !== "function" || typeof root.MessageChannel !== "function") throw new CityError(Code.UNIMPLEMENTED, "CracktroCity: spawn() needs a browser with Web Workers");
  const { game } = options;
  if (game != null && typeof game !== "function" && typeof game !== "string") throw new CityError(Code.INVALID_ARGUMENT, "CracktroCity: spawn() takes game as a self-contained function City => definition or a script URL");
  const base = root.document?.baseURI ?? root.location?.href ?? "about:blank";
  const city = options.city ? new URL(options.city, base).href : SELF_URL;
  if (!city) throw new CityError(Code.INVALID_ARGUMENT, "CracktroCity: pass options.city, the URL of engine/city.js");
  const start = typeof game === "string" ? `importScripts(${JSON.stringify(new URL(game, base).href)});` : `CracktroCity.worker(${game ? `(${game})` : "null"});`;
  const source = `importScripts(${JSON.stringify(city)});\n${start}\n`;
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const w = new Worker(url), host = portEndpoint(w);
  URL.revokeObjectURL(url);
  let failed = null, settle;
  const ready = new Promise((resolve, reject) => { settle = { resolve, reject }; });
  ready.catch(() => {});
  const unlisten = host.listen(raw => {
    const m = parseFrame(raw);
    if (m?.k === "ready") settle.resolve(handle);
    else if (m?.k === "fatal") { failed = fromStatus(m.s); settle.reject(failed); }
  });
  w.addEventListener("error", e => {
    failed = new CityError(Code.INTERNAL, `CracktroCity: worker failed: ${e.message || "could not load engine/city.js"}`);
    settle.reject(failed);
  });
  host.post(frame({ k: "init", p: { data: options.data, rate: options.rate } }));
  const clients = new Set();
  const handle = {
    ready,
    worker: w,
    /** Connects a new client replica over its own MessageChannel; await client.ready before using it. */
    connect(clientOptions) {
      const { port1, port2 } = new root.MessageChannel();
      host.post(frame({ k: "port" }), [port2]);
      const client = connect(port1, clientOptions);
      clients.add(client);
      return client;
    },
    terminate() {
      settle.reject(new CityError(Code.CANCELLED, "CracktroCity: worker terminated"));
      for (const c of clients) c.close();
      clients.clear(); unlisten();
      host.post(frame({ k: "close" }));
      w.terminate();
    },
  };
  return handle;
}

/**
 * The worker side: hosts one server for the page that spawned it. makeGame(City) returns the game definition;
 * scope is the worker global (or any MessagePort-like object, for tests); City is the CracktroCity API.
 */
function worker(makeGame, scope = root, City = null) {
  const host = portEndpoint(scope), queued = [];
  let server = null, fatal = null;
  const refuse = port => { port.postMessage(frame({ k: "fatal", s: fatal })); port.close?.(); };
  const unlisten = host.listen((raw, event) => {
    const m = parseFrame(raw);
    if (!m) return;
    if (m.k === "init" && !server && !fatal) {
      try {
        const game = typeof makeGame === "function" ? makeGame(City) : makeGame;
        server = createServer(m.p?.data, game, { rate: m.p?.rate ?? undefined }).start();
        host.post(frame({ k: "ready" }));
      } catch (err) {
        fatal = toStatus(err);
        host.post(frame({ k: "fatal", s: fatal }));
      }
      for (const port of queued.splice(0)) (server ? server.serve(port) : refuse(port));
    } else if (m.k === "port") {
      const port = event?.ports?.[0];
      if (!port) return;
      if (server) server.serve(port);
      else if (fatal) refuse(port);
      else queued.push(port);
    } else if (m.k === "close") {
      server?.close(); unlisten();
      for (const port of queued.splice(0)) port.close?.();
      scope.close?.();
    }
  });
  return { get server() { return server; } };
}

module.exports = { spawn, worker };
