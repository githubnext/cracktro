import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";
import { findSecrets, sanitizeJsonl } from "./sanitize.mjs";
import { FIXTURES, damaged, fanOut } from "./synthetic.mjs";
import { mergeManifest, prepare, readLog } from "../refresh/uas-recordings.mjs";

const require = createRequire(import.meta.url);
const UAS = require("../engine/uas.js");
const here = (/** @type {string} */ p) => fileURLToPath(new URL(p, import.meta.url));
const REC = here("./recordings/");
const read = (/** @type {string} */ f) => readFileSync(REC + f, "utf8");
const manifest = JSON.parse(read("manifest.json"));
const FAN = read("synthetic-fan-out.jsonl");
const fan = () => UAS.build([{ name: "fan", text: FAN }]);
const line = (/** @type {any} */ o) => JSON.stringify(o);
const sleep = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
const until = async (/** @type {() => any} */ fn, ms = 5000) => {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timed out waiting");
    await sleep(5);
  }
};
const at = (/** @type {number} */ ms) => new Date(Date.UTC(2026, 0, 1) + ms).toISOString();

test("parse never throws and reports malformed, unknown, newer-format and truncated input", () => {
  const p = UAS.parse(read("synthetic-damaged.jsonl"));
  assert.equal(p.diagnostics.malformed, 3);
  assert.deepEqual(p.diagnostics.malformedSample.map((/** @type {any} */ m) => m.reason), ["invalid JSON", "not an object", "missing type"]);
  assert.equal(p.diagnostics.truncatedTail, true);
  assert.equal(p.diagnostics.unknownTypes["future.telemetry"], 1);
  assert.equal(p.diagnostics.formatVersion, 3);
  assert.match(p.diagnostics.warnings.join("\n"), /newer than 1/);
  assert.ok(p.events.some((/** @type {any} */ e) => e.type === "future.telemetry" && e.cat === "other"));
  for (const bad of ["", "\n\n", "null", "{", "[]", "x".repeat(5000)]) {
    const r = UAS.parse(bad);
    assert.ok(Array.isArray(r.events), `events for ${JSON.stringify(bad.slice(0, 8))}`);
  }
  assert.equal(UAS.parse([{ type: "session.start", timestamp: at(0), data: {} }]).events.length, 1, "accepts parsed records");
});

test("categorize follows the spec map and keeps unknown types", () => {
  assert.equal(UAS.categorize("context.inference"), "inference");
  assert.equal(UAS.categorize("totally.new.type"), "other");
  assert.ok(UAS.CATEGORIES.every((/** @type {any} */ c) => c.id && c.label && c.glyph), "every category has a non-color glyph");
});

test("sessions reconstruct delegation from recorded evidence without inventing parents", () => {
  const T = fan();
  const by = Object.fromEntries(T.sessions.map((/** @type {any} */ s) => [s.label, s]));
  assert.equal(by.main.parent, "r0/agent");
  assert.equal(by.researcher.parent, by.main.id);
  assert.equal(by.fetcher.parent, by.researcher.id, "nested delegation");
  assert.deepEqual([...UAS.descendants(T, by.main.id)].filter(id => id !== by.main.id).sort(), [by.researcher.id, by.reviewer.id, by["release-writer"].id, by.fetcher.id].sort());
  const D = UAS.build([{ name: "d", text: read("synthetic-damaged.jsonl") }]);
  const orphan = D.sessions.find((/** @type {any} */ s) => s.label === "orphan");
  assert.equal(orphan.parent, "r0/agent", "orphan stays in its phase");
  assert.ok(orphan.open, "incomplete session is open");
  assert.match(D.notes.join("\n"), /without an invented parent/);
});

test("events are ordered by time with recorded order as the tie-breaker", () => {
  const text = [
    line({ type: "session.start", timestamp: at(100), data: {} }),
    line({ type: "user.message", timestamp: at(50), data: {} }),
    line({ type: "assistant.message", timestamp: at(100), data: {} }),
  ].join("\n");
  const T = UAS.build([{ text }]);
  assert.deepEqual(T.events.map((/** @type {any} */ e) => e.type), ["user.message", "session.start", "assistant.message"]);
  for (let k = 1; k < T.events.length; k++) assert.ok(T.events[k].t >= T.events[k - 1].t);
});

test("token and cost aggregation is exact and does not double-count parent and child sessions", () => {
  const T = fan();
  const S = UAS.structure(T);
  const main = S.sessions.find((/** @type {any} */ s) => s.label === "main");
  const sum = (/** @type {any[]} */ a, /** @type {(c: any) => number} */ f) => a.reduce((n, c) => n + f(c), 0);
  assert.equal(main.metrics.calls, T.calls.filter((/** @type {any} */ c) => c.session === main.id).length);
  const tree = UAS.descendants(T, main.id);
  const treeCalls = T.calls.filter((/** @type {any} */ c) => tree.has(c.session));
  assert.equal(main.inclusive.calls, treeCalls.length);
  assert.equal(main.inclusive.input, sum(treeCalls, c => c.tokens.input));
  const children = S.sessions.filter((/** @type {any} */ s) => main.children.includes(s.id));
  const exclusiveTotal = main.metrics.aic + sum(children, c => c.inclusive.aic);
  assert.ok(Math.abs(exclusiveTotal - main.inclusive.aic) < 1e-9, "inclusive = own + children inclusive");
  assert.equal(main.cost.inclusive.kind, "derived");
  assert.equal(main.cost.inclusive.missing, 1, "unpriced call is counted as missing, not as zero");
  const derived = T.cost[0].derived, recorded = T.cost[0].recorded[0];
  assert.equal(derived.kind, "derived");
  assert.equal(recorded.kind, "recorded");
  assert.ok(Math.abs(derived.value - recorded.value) < 1e-3, "derived per-call sum matches the recorded session total");
});

test("query aggregates with bins, cumulative measures and bounded items", () => {
  const T = fan();
  const q = UAS.query(T, { from: "calls", bins: { n: 4, cumulative: true }, measures: { aic: ["sum", "cost.value"] }, items: false });
  assert.equal(q.total, 34);
  assert.ok(q.bins.every((/** @type {any} */ b) => b.aggregated), "bins are flagged aggregated");
  assert.ok(Math.abs(q.bins.at(-1).measures.aic.cumulative - q.totals.aic.value) < 1e-9);
  assert.equal(q.totals.aic.missing, 1);
  const items = UAS.query(T, { from: "events", items: { limit: 10 } });
  assert.equal(items.items.length, 10);
  assert.equal(items.truncated, true);
  const grouped = UAS.query(T, { from: "calls", groupBy: "model", measures: { n: ["count"] }, items: false });
  assert.equal(grouped.groups.reduce((/** @type {number} */ n, /** @type {any} */ g) => n + g.measures.n.value, 0), 34);
  const asOf = UAS.query(T, { from: "calls", asOf: 60000, items: false });
  assert.ok(asOf.total < 34 && asOf.total > 0, "asOf limits to the replay clock");
});

test("stateAt reconstructs the same state regardless of the path taken (deterministic replay)", () => {
  const T = fan();
  const a = UAS.stateAt(T, 60000);
  UAS.stateAt(T, T.duration);
  const b = UAS.stateAt(T, 60000);
  assert.deepEqual(a, b);
  assert.equal(a.totals.calls, T.calls.filter((/** @type {any} */ c) => c.t <= 60000).length);
  assert.ok(a.active.length >= 2, "concurrent subagents are active");
  assert.equal(UAS.stateAt(T, 0).totals.calls, 0);
  const end = UAS.stateAt(T, T.duration);
  assert.equal(end.cursor, end.total);
});

test("inspect resolves calls and events without raw payloads", () => {
  const T = fan();
  const r = UAS.inspect(T, { call: 0 });
  assert.equal(r.kind, "call");
  assert.equal(r.event.type, "context.inference");
  assert.equal(UAS.inspect(T, { event: 999999 }), null);
});

test("multiple related recordings align and keep separate provenance", () => {
  const files = manifest.recordings.filter((/** @type {any} */ r) => !r.synthetic).map((/** @type {any} */ r) => r.file);
  assert.ok(files.length >= 2, "at least two real recordings are published");
  const T = UAS.build(files.map((/** @type {string} */ f) => ({ name: f, text: read(f) })), { align: "start" });
  assert.equal(T.recordings.length, files.length);
  assert.deepEqual(new Set(T.sessions.filter((/** @type {any} */ s) => s.kind === "run").map((/** @type {any} */ s) => s.id)), new Set(["r0", "r1"]));
});

test("replay runs inside a worker with seek, step and readonly commands", async () => {
  const sim = CracktroSim.create({ name: "uas", worker: nodeWorker(here("../engine/uas.js")), config: { inline: [FAN], names: ["fan"] } });
  try {
    await sim.ready;
    assert.equal(sim.capabilities?.backwardSeek, true);
    const S = JSON.parse((await sim.commands.Structure({ json: "{}" })).json);
    assert.equal(S.events, 211);
    const fwd = await sim.seek({ time: 120 });
    await until(() => sim.latest()?.position.time === fwd.reached.time);
    const at120 = JSON.parse(sim.latest().state.view);
    await sim.seek({ time: 2000 });
    const back = await sim.seek({ time: 120 });
    assert.equal(back.reproducible, true);
    await until(() => sim.latest()?.position.time === back.reached.time);
    assert.deepEqual(JSON.parse(sim.latest().state.view).totals, at120.totals, "backward seek reproduces the state");
    const before = sim.latest().state.cursor;
    await sim.step(1);
    await until(() => sim.latest().state.cursor > before);
    const q = JSON.parse((await sim.commands.Query({ json: line({ from: "calls", items: false }) })).json);
    assert.equal(q.total, 34);
  } finally {
    await sim.close();
  }
});

test("published recordings are sanitized and match the manifest", () => {
  assert.equal(manifest.format, "cracktro.uas.recordings/v1");
  for (const r of manifest.recordings) {
    const text = read(r.file);
    assert.equal(createHash("sha256").update(text).digest("hex"), r.sha256, `${r.file} sha256`);
    assert.deepEqual(findSecrets(text), [], `${r.file} contains no credential-like strings`);
    assert.equal(r.schema.specVersion, UAS.SPEC_VERSION);
    assert.ok(Array.isArray(r.capabilities));
    if (r.synthetic) assert.match(r.title, /^SYNTHETIC/);
    else {
      assert.ok(r.source.runId && r.source.acquiredAt && r.source.command.includes("gh aw logs"), `${r.file} provenance`);
      assert.match(r.source.command, /--format jsonl/);
    }
  }
  assert.equal(readFileSync(here("../engine/assets/uas/synthetic-fan-out.jsonl"), "utf8"), FAN, "starter deck asset matches the fixture");
});

test("synthetic fixtures are deterministic", () => {
  assert.equal(fanOut(), FAN);
  assert.equal(damaged(), read("synthetic-damaged.jsonl"));
  assert.ok(FIXTURES.every(f => f.purpose && f.title.startsWith("SYNTHETIC")));
});

test("sanitizer measures free text, redacts credentials and drops malformed lines", () => {
  const token = "ghp_" + "A".repeat(36);
  const raw = [
    line({ type: "user.message", timestamp: at(0), data: { content: "please deploy the thing to production now", note: `use ${token}` } }),
    line({ type: "tool.execution_complete", timestamp: at(1), data: { toolName: "bash", result: { content: "x".repeat(400) } } }),
    "{broken",
  ].join("\n");
  const { text, stats } = sanitizeJsonl(raw);
  assert.equal(stats.malformed, 1);
  assert.ok(stats.secrets >= 1);
  assert.deepEqual(findSecrets(text), []);
  assert.doesNotMatch(text, /deploy the thing/);
  const ev = JSON.parse(text.split("\n")[0]);
  assert.ok(ev.data._redacted.content, "free text is replaced by a measurement");
  assert.deepEqual(findSecrets(`x ${token} y`).length, 1);
});

test("refresh prepare refuses leaks and keeps provenance", () => {
  const log = [line({ type: "run", run: { run_id: 7, workflow_name: "Smoke", number: 3, conclusion: "success", repository: "o/r", url: "https://github.com/o/r/actions/runs/7", secret_field: "x" } })].join("\n");
  const { runs } = readLog(log);
  const run = runs.get("7");
  const out = prepare({ id: "7", text: FAN, run, summary: null, acquiredAt: "2026-01-01T00:00:00Z", command: "gh aw logs --format jsonl", tool: "gh aw" });
  assert.equal(out.entry.source.runId, "7");
  assert.equal(out.entry.run.secret_field, undefined, "run metadata is allow-listed");
  assert.equal(out.entry.synthetic, false);
  const merged = mergeManifest(manifest, [out.entry], { updated: "x" });
  assert.ok(merged.recordings.some((/** @type {any} */ r) => r.id === out.entry.id));
  assert.ok(merged.recordings.some((/** @type {any} */ r) => r.synthetic), "synthetic fixtures are kept");
});
