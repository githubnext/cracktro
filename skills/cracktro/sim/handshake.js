/* global CracktroSim */
// Reference simulator: a connection handshake over a lossy link, modeled as two communicating state machines
// (a simplified TCP open/close: SYN, SYN-ACK, ACK, FIN). Illustrative: real TCP has more states, sequence numbers,
// windows and backoff; this keeps only the transitions a slide narrates. Retransmission uses a fixed timeout.
// Exercises: event-driven clock, deterministic replay from the start (no checkpoints), custom commands.
CracktroSim.simulator({
  service: "cracktro.sim.examples.v1.Handshake",
  model: "event-driven",
  capabilities: { deterministic: true, replay: true, backwardSeek: true },
  enums: {
    Peer: ["CLOSED", "LISTEN", "SYN_SENT", "SYN_RECEIVED", "ESTABLISHED", "FIN_WAIT", "CLOSE_WAIT", "TIME_WAIT"],
  },
  types: {
    Config: { latency: [1, "double"], loss: [2, "double"], rto: [3, "double"] },
    Packet: { kind: [1, "string"], from: [2, "string"], sentAt: [3, "double"], arrivesAt: [4, "double"], lost: [5, "bool"] },
    State: {
      client: [1, "Peer"], server: [2, "Peer"], inFlight: [3, "Packet", "repeated"],
      sent: [4, "uint32"], lost: [5, "uint32"], retransmits: [6, "uint32"], log: [7, "string", "repeated"],
    },
    Empty: {},
    DropResponse: { armed: [1, "bool"] },
  },
  config: "Config",
  state: "State",

  init(config) {
    const c = { latency: config.latency || 1, loss: config.loss ?? 0.2, rto: config.rto || 3 };
    const p = { c, client: "CLOSED", server: "LISTEN", net: [], timers: [], sent: 0, lost: 0, retransmits: 0, dropNext: false, log: [] };
    return p;
  },
  peek: p => {
    const t = Math.min(...p.net.map(x => x.arrivesAt), ...p.timers.map(x => x.at));
    return Number.isFinite(t) ? t : null;
  },
  step(p, ctx) {
    const pk = p.net.reduce((a, x) => (!a || x.arrivesAt < a.arrivesAt ? x : a), null);
    const tm = p.timers.reduce((a, x) => (!a || x.at < a.at ? x : a), null);
    if (tm && (!pk || tm.at < pk.arrivesAt)) {
      p.timers.splice(p.timers.indexOf(tm), 1);
      if (expected(p, tm.waitFor)) { p.retransmits++; send(p, ctx, tm.at, tm.kind, tm.from, tm.waitFor); note(p, tm.at, `${tm.from} retransmits ${tm.kind}`); }
      return tm.at;
    }
    p.net.splice(p.net.indexOf(pk), 1);
    if (pk.lost) { note(p, pk.arrivesAt, `${pk.kind} from ${pk.from} lost`); return pk.arrivesAt; }
    receive(p, ctx, pk);
    return pk.arrivesAt;
  },
  publicState: p => ({
    client: p.client, server: p.server, sent: p.sent, lost: p.lost, retransmits: p.retransmits, log: p.log,
    inFlight: p.net.map(x => ({ kind: x.kind, from: x.from, sentAt: x.sentAt, arrivesAt: x.arrivesAt, lost: x.lost })),
  }),
  commands: {
    Connect: { request: "Empty", response: "Empty", handle(p, _req, ctx) {
      if (p.client !== "CLOSED") throw new CracktroSim.SimError(CracktroSim.Code.FAILED_PRECONDITION, `client is ${p.client}`);
      p.client = "SYN_SENT";
      send(p, ctx, ctx.time, "SYN", "client", "SYN_SENT");
      return {};
    } },
    Close: { request: "Empty", response: "Empty", handle(p, _req, ctx) {
      if (p.client !== "ESTABLISHED") throw new CracktroSim.SimError(CracktroSim.Code.FAILED_PRECONDITION, `client is ${p.client}`);
      p.client = "FIN_WAIT";
      send(p, ctx, ctx.time, "FIN", "client", "FIN_WAIT");
      return {};
    } },
    // Forces the next packet to be lost, so a slide can show a retransmission on cue.
    DropNext: { request: "Empty", response: "DropResponse", handle(p) { p.dropNext = true; return { armed: true }; } },
  },
});

function note(p, t, text) { p.log.push(`t=${t.toFixed(1)} ${text}`); if (p.log.length > 8) p.log.shift(); }
function expected(p, waitFor) { const [peer, state] = waitFor.split(":"); return p[peer] === state; }
// Sends a packet and arms a retransmission timer that fires while the sender is still in `state`.
function send(p, ctx, t, kind, from, state) {
  const lost = p.dropNext || ctx.random() < p.c.loss;
  p.dropNext = false;
  p.sent++;
  if (lost) p.lost++;
  p.net.push({ kind, from, sentAt: t, arrivesAt: t + p.c.latency, lost });
  if (kind !== "ACK") p.timers.push({ at: t + p.c.rto, kind, from, waitFor: `${from}:${state}` });
}
function receive(p, ctx, pk) {
  const t = pk.arrivesAt;
  note(p, t, `${pk.from === "client" ? "server" : "client"} got ${pk.kind}`);
  if (pk.from === "client") {
    if (pk.kind === "SYN" && (p.server === "LISTEN" || p.server === "SYN_RECEIVED")) { p.server = "SYN_RECEIVED"; send(p, ctx, t, "SYN-ACK", "server", "SYN_RECEIVED"); }
    else if (pk.kind === "ACK" && p.server === "SYN_RECEIVED") p.server = "ESTABLISHED";
    // FIN is acknowledged even when repeated (our ACK was lost); the server then listens again.
    else if (pk.kind === "FIN") { send(p, ctx, t, "ACK", "server", "LISTEN"); p.server = "LISTEN"; }
  } else {
    if (pk.kind === "SYN-ACK" && (p.client === "SYN_SENT" || p.client === "ESTABLISHED")) { p.client = "ESTABLISHED"; send(p, ctx, t, "ACK", "client", "ESTABLISHED"); }
    else if (pk.kind === "ACK" && p.client === "FIN_WAIT") p.client = "CLOSED";
  }
}
