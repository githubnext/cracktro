import UAS from "../engine/uas.js";

const recorded = e => e && !e.anchored && !e.outlier && Number.isFinite(e.ts);
const id = e => `r${e.rec}:line${e.line}`;
const source = e => ({ recording: e.rec, line: e.line, event: e.i, type: e.type, timestampMs: e.ts, replayMs: e.t });
const label = e => [e.type, e.data.toolName ?? e.data.decision ?? e.data.method ?? e.data.model,
  e.data.success === false ? "failed" : e.data.status, e.data.backoffMs != null ? `backoff ${e.data.backoffMs} ms` : null]
  .filter(x => typeof x === "string" || typeof x === "number").join(" / ");

/** Project a recording, UAS.build result or Explorer localEngine into a versioned source spec.
 * Use replay milliseconds for the axis so that an Explorer frame can drive the same cursor.
 * Preserve the recorded epoch separately. Replay anchors and open-record end sentinels are NOT measurements.
 */
export function fromUAS(input, family, { select = () => true, title } = {}) {
  if (!["sequence", "timeline", "waterfall"].includes(family)) throw new Error("Expected sequence, timeline or waterfall");
  const t = input?.trace ?? (input?.sessionIndex ? input : UAS.build(input));
  const events = t.events.filter(e => recorded(e) && select(e));
  const selected = new Set(events);
  const spec = { version: 1, family, title: title ?? `UAS ${family}`, timing: "measured", unit: "ms" };
  const actors = new Map();
  function actor(key, name, role = "agent") {
    if (!actors.has(key)) actors.set(key, { id: `actor:${Buffer.from(key).toString("base64url")}`, label: String(name), role });
    return actors.get(key).id;
  }
  const session = e => actor(e.session, t.sessionIndex.get(e.session).label);
  if (family === "timeline") {
    if (!events.length) throw new Error("No recorded timestamps for a timeline");
    const points = events.map(e => ({ id: id(e), lane: session(e), start: e.t, source: source(e), label: label(e) }));
    return { ...spec, events: points, lanes: [...actors.values()] };
  }
  const messages = [], spans = [];
  const pair = (a, b, name) => {
    if (!selected.has(a) || !selected.has(b) || a.rec !== b.rec || a.session !== b.session || b.ts < a.ts) return;
    spans.push({ id: id(a), label: name, start: a.t, end: b.t, source: [source(a), source(b)] });
  };
  const send = (e, from, to, type) => messages.push({ id: id(e), from, to, type, label: label(e), time: `${e.t} ms`, source: source(e) });
  for (const op of [...t.tools, ...t.mcp.rpc]) {
    const a = t.events[op.i0], b = t.events[op.i1];
    if (!a || !selected.has(a)) continue;
    const rpc = a.type === "mcp.rpc.request", key = rpc ? "rpcId" : "toolCallId";
    const name = rpc ? a.data.serverName : a.data.toolName;
    if (typeof name !== "string" || !name.trim()) continue;
    const remote = actor(`${rpc ? "rpc" : "tool"}:${name}`, name, "tool");
    send(a, session(a), remote, "call");
    // The explorer can pair RPCs by queue position. Here a response needs an explicit matching ID.
    if (!selected.has(b) || a.data[key] == null || a.data[key] === "" || a.data[key] !== b.data[key] ||
        a.rec !== b.rec || a.session !== b.session || b.ts < a.ts ||
        rpc && a.data.serverName !== b.data.serverName) continue;
    send(b, remote, session(a), op.error || op.ok === false ? "failure" : "return");
    pair(a, b, `${name}${op.error || op.ok === false ? " / failed" : ""}`);
  }
  const open = new Map();
  for (const e of events) {
    const agent = t.sessionIndex.get(e.session);
    if (e.type === "subagent.started" && agent.relation === "delegation") {
      const fork = t.events[agent.evidence.fork];
      if (selected.has(fork) && fork.ts <= e.ts && fork.data.toolCallId && fork.data.toolCallId === e.data.toolCallId)
        send(e, session(fork), session(e), "async");
    }
    if (/^(session\.start|subagent\.started|session\.compaction_start|wait\.start)$/.test(e.type)) {
      const key = `${e.session}:${e.type.split(/[._]/)[1] === "compaction" ? "compaction" : e.type.split(".")[0]}`;
      open.set(key, open.has(key) ? null : e);
    }
    if (/^(session\.shutdown|subagent\.completed|subagent\.failed|session\.compaction_end|wait\.end)$/.test(e.type)) {
      const kind = e.type.includes("compaction") ? "compaction" : e.type.split(".")[0];
      const key = `${e.session}:${kind}`;
      const a = open.get(key);
      if (a && (kind !== "subagent" || a.agent && a.agent === e.agent)) pair(a, e, `${agent.label} / ${kind}`);
      open.delete(key);
    }
    // An inference duration alone does not say whether the event marks its start or its end.
    if (e.type === "context.inference" && Number.isFinite(e.data.startTimeMs) && Number.isFinite(e.data.endTimeMs) &&
        e.data.startTimeMs <= e.ts && e.ts <= e.data.endTimeMs)
      spans.push({ id: id(e), label: label(e), start: e.t + (e.data.startTimeMs - e.ts), end: e.t + (e.data.endTimeMs - e.ts),
        source: { ...source(e), startTimeMs: e.data.startTimeMs, endTimeMs: e.data.endTimeMs } });
  }
  if (family === "waterfall") {
    if (!spans.length) throw new Error("No complete, timed spans; use a timeline instead");
    return { ...spec, spans: spans.sort((a, b) => a.start - b.start || b.end - a.end) };
  }
  if (!messages.length) throw new Error("No timed exchanges with recorded endpoints; use a timeline instead");
  messages.sort((a, b) => a.source.event - b.source.event);
  return { version: 1, family, title: spec.title, participants: [...actors.values()], messages };
}
