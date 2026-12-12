// Runs a city server in a Web Worker. The page calls spawn() to start a worker and connect() clients to it; the
// worker calls worker() to host the server. Control frames on the Worker itself (same JSON envelope as rpc.js):
//   init  { data, rate }    start the server                                                         page -> worker
//   port  { clientId?, n? } serve one client on the transferred MessagePort, bound to clientId       page -> worker
//   drop  { n }             quietly end the calls of served port n (its relayed client left)         page -> worker
//   close {}                stop the server and close the worker                                     page -> worker
//   ready {}                the server is running                                                    worker -> page
//   fatal { s }             the server failed to start, or refused a port (on the Worker and ports)  worker -> page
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
  let served = 0;
  const handle = {
    ready,
    worker: w,
    /**
     * Serves the worker's server on another endpoint ({ post, listen }, such as a room pipe link) through a new
     * MessageChannel; options.clientId binds it (see server.serve). close() quietly ends its calls on the server, in
     * order with later serve() calls (so a returning client id is free again).
     */
    serve(endpoint, serveOptions = {}) {
      endpoint = portEndpoint(endpoint);
      const { port1, port2 } = new root.MessageChannel(), n = ++served;
      host.post(frame({ k: "port", p: { clientId: serveOptions.clientId, n } }), [port2]);
      port1.onmessage = e => endpoint.post(e.data);
      const unlisten = endpoint.listen(d => port1.postMessage(d));
      return { close() { unlisten(); port1.close(); host.post(frame({ k: "drop", p: { n } })); } };
    },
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
  const host = portEndpoint(scope), queued = [], served = new Map();
  let server = null, fatal = null;
  const refuse = (port, s = fatal) => { port.postMessage(frame({ k: "fatal", s })); port.close?.(); };
  // A bad clientId refuses only that port.
  const serve = (port, opts) => {
    try {
      const s = server.serve(port, opts);
      if (opts.n) served.set(opts.n, s);
    } catch (err) { refuse(port, toStatus(err)); }
  };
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
      for (const [port, opts] of queued.splice(0)) (server ? serve(port, opts) : refuse(port));
    } else if (m.k === "port") {
      const port = event?.ports?.[0];
      if (!port) return;
      const opts = { clientId: m.p?.clientId, n: Number.isInteger(m.p?.n) ? m.p.n : 0 };
      if (server) serve(port, opts);
      else if (fatal) refuse(port);
      else queued.push([port, opts]);
    } else if (m.k === "drop") {
      served.get(m.p?.n)?.close(true);
      served.delete(m.p?.n);
      const i = queued.findIndex(([, opts]) => opts.n && opts.n === m.p?.n);
      if (i >= 0) queued.splice(i, 1)[0][0].close?.();
    } else if (m.k === "close") {
      server?.close(); unlisten();
      for (const [port] of queued.splice(0)) port.close?.();
      scope.close?.();
    }
  });
  return { get server() { return server; } };
}

module.exports = { spawn, worker };
