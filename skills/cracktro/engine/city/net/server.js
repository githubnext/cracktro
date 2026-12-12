// The authoritative city server. It owns the world (scripts, NPCs, layout) and the replicated rows, applies client
// transactions in arrival order, and streams deltas to watchers: the classic authoritative-server model (Quake,
// Source) with a revisioned row store. Every committed row carries the global revision that last changed it, and
// removed rows leave a tombstone, so a watcher's delta is just the rows newer than the revision it was last sent.
// Deltas coalesce for slow clients (credit-based flow control) instead of queueing, and the server always wins:
// a transaction that no longer applies to the current state is rejected whole, and clients roll it back.
"use strict";

const { createWorld, defineGame } = require("../world.js");
const { mapInput } = require("../map.js");
const { Code, CityError, serve: rpcServe } = require("./rpc.js");
const { COLLECTION, rowsOf, dataOf, applyOps, overlay, same, clone } = require("./store.js");

const SERVICE = "cracktro.city.v1.City";
const METHODS = Object.freeze(["Transact", "Watch"]);
const WINDOW = 4, MAX_EVENTS = 256, MAX_EVENT_CHARS = 4096, MAX_CLIENT = 64;
const LOT_KINDS = ["feature", "issue", "pull", "run", "agent", "dependency"];
const round = v => Math.round(v * 1000) / 1000;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function clientIdOf(value) {
  if (typeof value !== "string" || !value || value.length > MAX_CLIENT) throw new CityError(Code.INVALID_ARGUMENT, `CracktroCity: clientId must be 1 to ${MAX_CLIENT} characters`);
  return value;
}

/**
 * Creates the authoritative server for a repository state and a game: a predefined game id or data options (see
 * defineGame); an invalid game is INVALID_ARGUMENT. options.rate is the
 * snapshot rate in Hz for start() (default 20). The server is pure and runs in Node: call transact(), step() and
 * flush() directly, or start() its fixed-timestep loop and serve(endpoint) it to clients (in a Web Worker).
 */
function createServer(data, gameInput, options = {}) {
  let game;
  try { game = defineGame(gameInput ?? {}); } catch (err) { throw new CityError(Code.INVALID_ARGUMENT, err.message); }
  const rate = options.rate ?? 20;
  if (typeof rate !== "number" || !(rate >= 1 && rate <= 120)) throw new CityError(Code.INVALID_ARGUMENT, "CracktroCity: rate must be from 1 to 120 snapshots per second");
  const interval = 1 / rate, map = game.map ? mapInput(game.map) : null;
  const rows = new Map(), tombstones = new Map(), clients = new Map(), watchers = new Set(), events = [];
  let revision = 1, ord = 0, evSeq = 0, timer = 0, soon = 0, paused = false;
  for (const [key, value] of rowsOf(data)) rows.set(key, { ord: ++ord, rev: revision, value, lot: null });
  const entries = function* () { for (const [key, row] of rows) yield [key, row.value]; };
  const world = createWorld(dataOf(entries()), game);

  // Lots are authoritative too: clients lay out confirmed buildings exactly where the server put them.
  function syncLots() {
    for (const e of world.model.entities) {
      if (!LOT_KINDS.includes(e.kind)) continue;
      const row = rows.get(`${COLLECTION[e.kind]}/${e.id}`), l = world.plan.lots.get(e.id);
      const lot = l ? [l.bx, l.bz, l.slot] : null;
      if (row && !same(row.lot, lot)) { row.lot = lot; row.rev = revision; }
    }
  }
  syncLots();
  world.on("*", event => {
    let json;
    try { json = JSON.stringify(event); } catch { return; }
    if (!json || json.length > MAX_EVENT_CHARS) return;
    events.push({ seq: ++evSeq, event: JSON.parse(json) });
    if (events.length > MAX_EVENTS) events.shift();
  });

  const client = id => { if (!clients.has(id)) clients.set(id, { ack: 0 }); return clients.get(id); };
  const later = () => { if (timer && !soon) soon = setTimeout(() => { soon = 0; flush(); }, 0); };

  /** Applies one client transaction atomically. Returns { seq, revision }; throws a CityError when it is rejected. */
  function transact(request = {}) {
    const id = clientIdOf(request.clientId), seq = request.seq;
    if (!Number.isSafeInteger(seq) || seq < 1) throw new CityError(Code.INVALID_ARGUMENT, "CracktroCity: seq must be a positive integer");
    const c = client(id);
    if (seq <= c.ack) return { seq, revision, duplicate: true };
    // Acknowledged whether it commits or not: the ack tells the client to stop predicting this transaction.
    c.ack = seq; later();
    const { writes, emits } = applyOps(key => rows.get(key), request.ops);
    for (const [key, value] of [...writes]) if (value === null ? !rows.has(key) : same(rows.get(key)?.value, value)) writes.delete(key);
    if (writes.size) {
      // world.update validates the whole next state (normalize, script names) before it changes anything.
      world.update(dataOf(overlay(entries(), writes)));
      revision++;
      for (const [key, value] of writes) {
        const row = rows.get(key);
        if (value === null) { rows.delete(key); tombstones.set(key, revision); }
        else if (row) { row.value = value; row.rev = revision; }
        else { rows.set(key, { ord: ++ord, rev: revision, value, lot: null }); tombstones.delete(key); }
      }
      syncLots();
    }
    for (const e of emits) world.emit(e.type, { ...e.detail, client: id });
    return { seq, revision };
  }

  function npcRecords() {
    return world.npcs.map(n => {
      const rec = { id: n.id, x: round(n.x), z: round(n.z), dx: n.dx, dz: n.dz, walking: n.walking, speech: n.speech?.text || null,
        error: n.error, script: n.script, lot: n.lot, seated: n.seated || null, target: n.target };
      // A person the simulation added (a coding agent) has no row: the record says who it is.
      if (!rows.has(`people/${n.id}`)) Object.assign(rec, { avatar: n.person.avatar, label: n.person.label });
      return [n.id, JSON.stringify(rec), rec];
    });
  }
  function delta(w, npcs, economy = JSON.stringify(world.economy())) {
    const full = w.sent === 0, out = { revision, ack: clients.get(w.client)?.ack ?? 0, time: world.time, frame: world.frame };
    let changed = full || out.ack !== w.ack;
    if (full) Object.assign(out, { full: true, game: game.id, map, step: game.step, interval });
    if (full || revision > w.sent) {
      const list = [], removed = [];
      for (const [key, r] of rows) if (full || r.rev > w.sent) list.push({ key, ord: r.ord, rev: r.rev, value: r.value, lot: r.lot });
      if (!full) for (const [key, rev] of tombstones) if (rev > w.sent) removed.push(key);
      if (list.length) out.rows = list;
      if (removed.length) out.removed = removed;
      changed = changed || list.length > 0 || removed.length > 0;
    }
    // The AI Credits economy is small and changes with runs and days: resend it whole when it differs.
    if (full || economy !== w.economy) { out.economy = JSON.parse(economy); w.economy = economy; changed = true; }
    const moved = [], gone = [], seen = new Set();
    for (const [id, json, rec] of npcs) { seen.add(id); if (w.npcs.get(id) !== json) { w.npcs.set(id, json); moved.push(rec); } }
    for (const id of [...w.npcs.keys()]) if (!seen.has(id)) { w.npcs.delete(id); gone.push(id); }
    if (moved.length) out.npcs = moved;
    if (gone.length) out.gone = gone;
    if (evSeq > w.ev) {
      const first = events.length ? events[0].seq : evSeq + 1;
      out.events = events.filter(e => e.seq > w.ev).map(e => e.event);
      if (first > w.ev + 1) out.dropped = first - w.ev - 1;
      w.ev = evSeq;
    }
    w.sent = revision; w.ack = out.ack;
    return changed || moved.length || gone.length || out.events ? out : null;
  }
  /** Sends every watcher with credit what changed since its last delta. */
  function flush() {
    if (!watchers.size) { tombstones.clear(); return; }
    const npcs = npcRecords(), economy = JSON.stringify(world.economy());
    let oldest = revision;
    for (const w of watchers) {
      if (w.credit > 0) { const d = delta(w, npcs, economy); if (d) { w.credit--; w.send(d); } }
      if (w.sent) oldest = Math.min(oldest, w.sent);
    }
    for (const [key, rev] of tombstones) if (rev <= oldest) tombstones.delete(key);
  }
  /** Registers a watcher: send(delta) receives a full state first, then deltas; returns its handle. */
  function watch(request = {}, send) {
    const w = { client: clientIdOf(request.clientId), credit: WINDOW, sent: 0, ack: -1, ev: evSeq, npcs: new Map(), send };
    // A client id names one replica's transaction sequence; a second replica with the same id would have its
    // transactions acknowledged as duplicates and silently dropped.
    for (const o of watchers) if (o.client === w.client) throw new CityError(Code.ALREADY_EXISTS, `CracktroCity: client ${w.client} is already connected`);
    client(w.client); watchers.add(w);
    const d = delta(w, npcRecords());
    w.credit--; send(d);
    return {
      ack(n = 1) { w.credit = Math.min(WINDOW, w.credit + n); },
      close() { if (watchers.delete(w)) clients.delete(w.client); },
    };
  }

  const servers = new Set();
  const server = {
    get world() { return world; },
    get model() { return world.model; },
    get revision() { return revision; },
    get game() { return game; },
    get interval() { return interval; },
    get watchers() { return watchers.size; },
    /** The authoritative repository state as plain data. */
    data: () => clone(dataOf(entries())),
    transact, watch, flush,
    step() { if (!paused) world.step(); return server; },
    advance: seconds => (paused ? world.alpha : world.advance(seconds)),
    pause(value = true) { paused = !!value; return server; },
    /** Runs the fixed-timestep loop on timers and flushes deltas at options.rate (as a Web Worker server does). */
    start() {
      if (timer) return server;
      let last = now(), next = 0;
      timer = setInterval(() => {
        const t = now();
        server.advance((t - last) / 1000); last = t;
        if (t >= next) { next = t + interval * 1000; flush(); }
      }, game.step * 1000);
      return server;
    },
    stop() { clearInterval(timer); clearTimeout(soon); timer = soon = 0; return server; },
    /**
     * Serves the City gRPC service (Transact, Watch) on one client endpoint; returns { close() }. options.clientId
     * binds the endpoint to an id its transport authenticated (a room participant): requests with another id fail
     * with PERMISSION_DENIED. close(quiet) ends its calls, without telling the client when quiet.
     */
    serve(endpoint, options = {}) {
      const bound = options.clientId == null ? null : clientIdOf(options.clientId);
      const as = request => {
        if (!bound) return request;
        if (request?.clientId !== undefined && request.clientId !== bound) throw new CityError(Code.PERMISSION_DENIED, `CracktroCity: this connection is client ${bound}`);
        return { ...request, clientId: bound };
      };
      const rpc = rpcServe(endpoint, {
        [`/${SERVICE}/Transact`]: { handler: request => transact(as(request)) },
        [`/${SERVICE}/Watch`]: {
          stream: true,
          handler(request, ctx) {
            const handle = watch(as(request), d => ctx.stream.send(d));
            ctx.stream.onAck = n => handle.ack(n);
            ctx.onCancel(() => handle.close());
            return new Promise(() => {});
          },
        },
      });
      servers.add(rpc);
      return { close(quiet) { servers.delete(rpc); rpc.close(quiet); } };
    },
    close() { server.stop(); for (const s of servers) s.close(); servers.clear(); watchers.clear(); },
  };
  return server;
}

module.exports = { createServer, SERVICE, METHODS };
