import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import Explorer from "../engine/uas-explorer.js";
import UAS from "../engine/uas.js";
import { crossesBox, flatten, pathSegments } from "../graph/diagram.mjs";
import { compile, diagram, inspect, schema } from "./index.mjs";
import { examples, gallery, synchronized } from "./gallery.mjs";
import { fromUAS } from "./uas.mjs";

const base = { version: 1, title: "One request", family: "architecture", nodes: [{ id: "a" }, { id: "b" }] };
const issues = input => inspect(input).diagnostics.map(d => d.code);

test("semantic icons travel with cards, not lifelines, and reserve room in both layouts", () => {
  const server = { id: "api", label: "Account service", icon: "infra.server", state: "failure", iconMode: "symbolic" };
  const sequence = { ...examples[5], participants: [server, { id: "client" }],
    messages: [{ from: "client", to: "api", label: "Fetch" }], regions: [], activations: [] };
  for (const spec of [{ ...base, nodes: [server] }, sequence]) {
    const marks = compile(spec).pages[0].marks.filter(m => m.id === "api");
    const card = marks.find(m => m.kind === "card");
    const [, icon] = card.parts.find(([tag]) => tag === "icon");
    assert.deepEqual([icon.name, icon.state, icon.mode], [server.icon, server.state, server.iconMode]);
    assert.ok(icon.x - icon.size / 2 >= card.box.x);
    const [, label] = card.parts.find(([, a]) => a.class === "label");
    assert.ok(icon.x + icon.size / 2 < label.x - server.label.length * label["font-size"] * .32);
    assert.equal(marks.flatMap(m => m.parts).filter(([tag]) => tag === "icon").length, 1);
  }
  assert.ok(issues({ ...base, nodes: [{ ...server, state: {} }] }).includes("icon"));
  assert.ok(issues({ ...base, nodes: [{ ...server, iconMode: "unknown" }] }).includes("icon"));
  assert.ok(issues({ ...base, placement: "fixed", nodes: [{ ...server, x: 50, y: 50, w: 300, h: 120 }] }).includes("label-overlap"));
});

test("all eight gallery views compile deterministically as JSON and via builders", t => {
  const start = performance.now();
  const scenes = gallery();
  t.diagnostic(`eight layouts: ${(performance.now() - start).toFixed(1)} ms; scenes: ${Buffer.byteLength(JSON.stringify(scenes))} bytes`);
  const player = readFileSync(new URL("../engine/diagram.js", import.meta.url));
  t.diagnostic(`optional player: ${player.length} bytes / ${gzipSync(player).length} gzip`);
  assert.equal(scenes.length, 8);
  for (const [i, s] of examples.entries()) {
    const source = JSON.parse(JSON.stringify(s));
    const before = JSON.stringify(source);
    const expected = JSON.stringify(scenes[i]);
    assert.deepEqual(JSON.parse(JSON.stringify(compile(source))), JSON.parse(expected), s.family);
    assert.equal(JSON.stringify(diagram[s.family](s)), expected, s.family);
    assert.equal(JSON.stringify(source), before);
    assert.ok(scenes[i].pages[0].marks.some(m => m.id === "scan"), s.family);
  }
});

test("schema and family errors stop compilation and include a located repair", () => {
  for (const [code, patch] of [
    ["schema", { version: 2 }], ["field", { nodes: [{ id: "a", position: 20 }] }],
    ["id", { nodes: [{ id: "a" }, { id: "a" }] }], ["role", { nodes: [{ id: "a", role: "srv" }] }],
    ["encoding", { nodes: [{ id: "a", color: "blue" }] }], ["icon", { nodes: [{ id: "a", icon: "missing" }] }],
    ["reference", { edges: [{ from: "a", to: "c" }] }], ["evidence", { evidence: { ref: { ...examples[0].evidence.limit, first: 3 } } }],
    ["evidence", { evidence: { ref: { ...examples[0].evidence.limit, kind: "issue" } } }],
    ["evidence", { evidence: { ref: { ...examples[0].evidence.limit, kind: "pull", href: "https://github.com/a/b/pull/1", source: {} } } }],
    ["relationship", { edges: [{ from: "a", to: "b", type: "return" }] }],
    ["decision", { family: "workflow", nodes: [{ id: "if", role: "decision" }] }],
    ["lineage", { family: "dataFlow", nodes: [{ id: "a", role: "consumer" }, { id: "b" }], edges: [{ from: "a", to: "b" }] }],
    ["terminal", { family: "lifecycle", nodes: [{ id: "a", role: "terminal" }, { id: "b" }], edges: [{ from: "a", to: "b" }] }],
    ["root", { family: "tree" }], ["cycle", { family: "tree", nodes: [{ id: "a" }, { id: "b", parent: "b" }] }],
    ["step", { steps: [{ cursor: 3 }] }], ["reference", { steps: [{ trace: "a" }] }],
    ["binding", { bind: { layout: "--move" } }], ["binding", { alternate: { direction: "TB" } }],
    ["options", { bind: { layout: "--move" }, alternate: {} }],
    ["binding", { nodes: [{ id: "a", bind: { opacity: "alpha" } }] }],
    ["field", { bind: { cursor: "--time" } }], ["field", { nodes: [{ id: "a", bind: { trace: "--path" } }] }],
    ["field", { ...examples[5], bind: { layout: "--move" } }],
    ["frame", { frame: { w: 5, h: 5 } }],
    ["order", { ...examples[5], regions: [{ type: "alt", from: "scan-agent", to: "agent-scan" }] }],
    ["provenance", { ...examples[6], timing: "measured" }],
    ["causality", { ...examples[7], spans: [{ id: "a", start: 1, end: 3 }, { id: "b", start: 2, end: 4, dependsOn: "a" }] }],
    ["cycle", { ...examples[7], spans: [{ id: "a", start: 1, end: 1, dependsOn: "b" }, { id: "b", start: 1, end: 1, dependsOn: "a" }] }],
    ["containment", { ...examples[7], spans: [{ id: "a", start: 1, end: 3 }, { id: "b", start: 2, end: 4, parent: "a" }] }],
  ]) {
    const { scene, diagnostics } = inspect(patch.messages || patch.spans || patch.events ? patch : { ...base, ...patch });
    assert.equal(scene, undefined, code);
    assert.ok(diagnostics.some(d => d.code === code && d.severity === "error" && d.repair && d.path), JSON.stringify(diagnostics));
  }
});

test("nodes and edges retain inline or shared evidence and HTTPS links across layouts", () => {
  const ev = { ...examples[0].evidence.limit, kind: "code", language: "yaml" }, url = "https://example.org/docs?q=a&b=2#section";
  const spec = { ...base, alternate: { direction: "TB" }, bind: { layout: "--move" }, evidence: { rule: ev },
    nodes: [{ id: "a", evidence: ev }, { id: "b", url }],
    edges: [{ id: "ab", from: "a", to: "b", evidence: "rule" }, { id: "ba", from: "b", to: "a", url }] };
  const scene = compile(spec);
  const marks = Object.fromEntries(scene.pages[0].marks.map(m => [m.id, m]));
  assert.deepEqual(marks.a.evidence, scene.evidence[marks.ab.evidence]);
  assert.equal(marks.b.url, url);
  assert.equal(marks.ba.url, url);
  assert.ok(marks.ba.alternate);
  for (const url of ["http://example.org", "/doc", "javascript:void(0)", "https://user:pass@example.org", "https://", 1]) {
    assert.ok(issues({ ...base, nodes: [{ id: "a", url }] }).includes("url"));
    assert.ok(issues({ ...base, edges: [{ from: "a", to: "b", url }] }).includes("url"));
  }
  for (const [evidence, code] of [["unknown", "reference"], [{ ...ev, first: 1 }, "evidence"]])
    assert.ok(issues({ ...base, edges: [{ from: "a", to: "b", evidence }] }).includes(code));
  assert.ok(issues({ ...base, nodes: [{ id: "a", url, evidence: ev }] }).includes("url"));
});

test("diagram tours frame semantic stops and compile directed routes into reversible poses", () => {
  const spec = { ...base, groups: [{ id: "group" }], nodes: [{ id: "a", group: "group" }, { id: "b", label: "API" }, { id: "c" }],
    edges: [{ id: "ab", from: "a", to: "b" }, { id: "bc", from: "b", to: "c" }] };
  const tour = { stops: [{ node: "a", caption: "Begin here", zoom: 1.4 }, { group: "group" },
    { edge: "bc" }, { path: ["a", "c"] }, { overview: true }] };
  const { poses, pages } = compile({ ...spec, tour });
  assert.deepEqual(poses, compile({ ...spec, tour: tour.stops }).poses);
  assert.equal(poses[1].label, "Begin here");
  assert.ok(poses[1].camera[2] >= pages[0].frame.w / 1.4 && poses[1].camera[2] < pages[0].frame.w);
  assert.deepEqual(poses[2].focus, ["group", "a"]);
  assert.deepEqual(poses[3].focus, ["bc", "b", "c"]);
  assert.equal(poses[3].label, "API → c");
  assert.deepEqual(poses[4].trace, ["ab", "bc"]);
  assert.equal(poses[4].label, "a → API → c");
  const [start, mid, end] = poses[4].fractions;
  assert.ok(start === 0 && mid > start && mid < end && end === 1);
  assert.equal(poses[5].camera, undefined);
  assert.deepEqual(poses[5].focus, []);
  for (const stop of [{ node: "bc" }, { edge: "c" }, { path: ["c", "a"] }, { path: ["b", "b"] },
    { node: "a", edge: "bc" }, { group: "a" }, { target: "z" }, { overview: false }, { node: "a", zoom: 0 }]) {
    const { diagnostics, scene } = inspect({ ...spec, tour: [stop] });
    assert.ok(!scene && diagnostics.some(d => d.path === "tour[0]" && d.repair), JSON.stringify(stop));
  }
  assert.ok(issues({ ...spec, tour, steps: [{ focus: "a" }] }).includes("tour"));
  assert.ok(issues({ ...spec, tour: [] }).includes("tour"));
});

test("beams follow directed tour legs, simultaneous step edges and paginated messages", () => {
  const spec = { ...base, nodes: [...base.nodes, { id: "c" }], edges: [
    { id: "ab", from: "a", to: "b" }, { id: "bc", from: "b", to: "c" }] };
  const { poses } = compile({ ...spec, tour: [{ path: ["a", "c"], beam: true }, { edge: "bc", beam: true }] });
  assert.deepEqual(poses[1].beam, ["ab", "bc"]);
  assert.deepEqual(poses[1].trace, []);
  assert.ok(poses[1].fractions[1] > 0 && poses[1].fractions[1] < 1);
  assert.deepEqual(poses[2].beam, ["bc"]);
  const parallel = compile({ ...spec, steps: [{ beam: ["ab", "bc"] }] });
  assert.equal(parallel.poses[1].fractions, undefined);
  assert.deepEqual(parallel.poses[1].hot, ["ab", "bc"]);
  const messages = { ...examples[5], pageSize: 1 };
  for (const story of [{ tour: [{ target: "gate-writer", beam: true }] }, { steps: [{ beam: "gate-writer" }] }]) {
    const pose = compile({ ...messages, ...story }).poses[1];
    assert.equal(pose.page, 4);
    assert.deepEqual(pose.beam, ["gate-writer"]);
  }
  assert.ok(issues({ ...spec, tour: [{ node: "a", beam: true }] }).includes("tour"));
  assert.ok(issues({ ...spec, steps: [{ beam: "a" }] }).includes("reference"));
  assert.ok(issues({ ...messages, steps: [{ beam: ["agent-scan", "gate-writer"] }] }).includes("step"));
  assert.ok(issues({ ...spec, nodes: [{ id: "a", bind: { beam: "--travel" } }] }).includes("field"));
  assert.ok(issues({ ...examples[7], steps: [{ beam: "agent" }] }).includes("reference"));
});

test("tour targets select sequence pages and original event times without guessing cropped marks", () => {
  const s = diagram.sequence({ ...examples[5], pageSize: 1, tour: [{ target: "gate-writer" }, { target: "agent" }] });
  assert.equal(s.poses[1].page, 4);
  assert.deepEqual(s.poses[1].focus, ["gate-writer", "gate", "writer"]);
  assert.equal(s.poses[2].page, 0);
  for (const { steps, ...spec } of examples.slice(6)) {
    const tour = [{ target: "gate" }, { overview: true }];
    const scene = compile({ ...spec, tour });
    assert.equal(scene.poses[1].cursor, 80);
    assert.equal(scene.poses[2].cursor, undefined);
    assert.ok(issues({ ...spec, domain: [0, 24], tour }).includes("tour"));
  }
});

test("graph channels pair semantic geometry, not array indices or route commands", () => {
  const { flow, time } = synchronized();
  assert.equal(JSON.stringify(synchronized()), JSON.stringify({ flow, time }));
  const { marks } = flow.pages[0];
  const target = marks.find(m => m.id === "draft");
  assert.notEqual(target.box.y, target.alternate[0].y);
  assert.equal(target.alternate[1].name, "pr");
  const edge = marks.find(m => m.id === "gate-draft");
  const [a, b] = edge.alternate[0].samples;
  assert.equal(a.length, b.length);
  assert.notDeepEqual(a.at(-1), b.at(-1));
  assert.ok([...a, ...b].flat().every(Number.isFinite));
  assert.equal(edge.bind.trace, target.bind.opacity);
  assert.equal(time.bind.cursor, "--elapsed");
  const props = schema("workflow").properties;
  assert.ok(props.bind.properties.layout && props.edges.items.properties.bind.properties.trace);
  assert.ok(!schema("sequence").properties.bind.properties.layout);
});

test("nested isolation, progressive visibility, graph walks and self-loops use semantic IDs", () => {
  const s = diagram.architecture({ groups: [{ id: "inner", parent: "outer" }], boundaries: [{ id: "outer" }],
    nodes: [{ id: "a", group: "inner" }, { id: "b", group: "outer" }, { id: "c" }],
    edges: [{ id: "ab", from: "a", to: "b" }, { id: "bc", from: "b", to: "c" }],
    steps: [{ reveal: "outer", isolate: "outer" }, { upstream: "b" }, { downstream: "b" }, { hide: "inner" }] });
  assert.deepEqual(new Set(s.poses[0].hidden), new Set(["outer", "inner", "a", "b", "ab"]));
  assert.deepEqual(s.poses[1].focus, s.poses[0].hidden);
  assert.deepEqual(s.poses[2].hot.sort(), ["a", "ab", "b"]);
  assert.deepEqual(s.poses[3].hot.sort(), ["b", "bc", "c"]);
  assert.deepEqual(s.poses[4].hidden, ["inner", "a"]);
  const loop = diagram.lifecycle({ nodes: base.nodes, edges: [{ from: "a", to: "a", type: "retry" }, { from: "a", to: "b" }] });
  assert.ok(loop.pages[0].marks.some(m => m.type === "retry" && m.parts.some(p => p[2] === "retry")));
});

test("MSAGL preserves clearance after fitting a return route into a narrow frame", () => {
  const nodes = [..."abcd"].map(id => ({ id }));
  const edges = ["ab", "bc", "cd", "da", "ba"].map(([from, to]) => ({ id: from + to, from, to }));
  const { scene, diagnostics } = inspect({ ...base, nodes, edges, frame: { w: 1200 } });
  assert.deepEqual(diagnostics, []);
  const mark = id => scene.pages[0].marks.find(m => m.id === id);
  const points = flatten(pathSegments(mark("da").parts[0][1].d), 100);
  for (const id of ["b", "c"])
    assert.ok(!points.some((p, i) => i && crossesBox(points[i - 1], p, mark(id).box, 24)), id);
});

test("fixed boxes keep their positions and report tight straight routes separately from obstructions", () => {
  const spec = { ...base, placement: "fixed", edges: [{ id: "ac", from: "a", to: "c" }],
    nodes: [{ id: "a", x: 60, y: 300 }, { id: "b", x: 620, y: 375 }, { id: "c", x: 1300, y: 300 }] };
  const { scene, diagnostics } = inspect({ ...spec, options: { routing: "straight" } });
  assert.equal(scene.pages[0].marks.find(m => m.id === "b").box.y, 375);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, "clearance");
  assert.equal(diagnostics[0].path, "ac");
  assert.match(diagnostics[0].message, /24px.*b/);
  assert.match(diagnostics[0].repair, /spline/);
  assert.deepEqual(issues({ ...spec, options: { routing: "straight", edgePadding: 12 } }), []);
  assert.deepEqual(issues({ ...spec, options: { edgePadding: 36 } }), []);
});

test("fixed geometry, crowded labels, crossings, obstructions and ambiguous parallel routes are diagnosed", () => {
  const fixed = { ...base, placement: "fixed", options: { routing: "straight" } };
  const node = (id, x, y) => ({ id, x, y });
  const bad = issues({ ...fixed, nodes: [node("a", -10, 20), node("b", 0, 20)] });
  for (const code of ["node-overlap", "clip", "label-overlap"]) assert.ok(bad.includes(code));
  const edge = { from: "a", to: "b" };
  assert.ok(issues({ ...base, edges: [edge, edge] }).includes("ambiguous"));
  const nodes = [node("a", 30, 30), node("b", 940, 440), node("c", 30, 440), node("d", 940, 30)];
  assert.ok(issues({ ...fixed, nodes, edges: [edge, { from: "c", to: "d" }] }).includes("crossing"));
  assert.ok(issues({ ...fixed, nodes: [...nodes, node("e", 485, 235)], edges: [edge] }).includes("obstruction"));
});

test("dense sequences split on event boundaries, carrying active regions, notes and global numbering", t => {
  const participants = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}` }));
  const messages = Array.from({ length: 120 }, (_, i) => ({ id: `m${i}`, from: `p${i % 9}`, to: `p${(i + 1) % 9}`, label: `Read ${i}` }));
  const start = performance.now();
  const { scene, diagnostics } = inspect({ ...examples[5], participants, messages, activations: [],
    annotations: [{ id: "note", target: "m15", label: "Recorded retry" }],
    regions: [{ id: "batch", from: "m0", to: "m119", type: "loop" }] });
  t.diagnostic(`120 exchanges: ${(performance.now() - start).toFixed(1)} ms`);
  assert.deepEqual(diagnostics, []);
  assert.ok(scene.pages.length > 1);
  assert.deepEqual(scene.pages.flatMap(p => p.marks.filter(m => m.kind === "message").map(m => m.id)), messages.map(m => m.id));
  for (const page of scene.pages) {
    assert.ok(page.marks.some(m => m.id === "batch"));
    assert.ok(page.marks.filter(m => m.kind === "card").length <= 6);
  }
  assert.equal(scene.poses.at(-1).page, scene.pages.length - 1);
  assert.equal(scene.poses.at(-1).limit, 119);
  assert.equal(scene.pages.at(-1).marks.at(-1).parts.at(-1)[2], "120");
});

test("sequence pages reserve columns for activations even between calls to the participant", () => {
  const participants = [..."abcdefg"].map(id => ({ id }));
  const messages = ["ab", "cd", "ef", "ga"].map(([from, to], i) => ({ id: `m${i}`, from, to, label: "Call" }));
  const activations = [{ id: "busy", participant: "a", from: "m0", to: "m3" }];
  const cards = page => page.marks.filter(m => m.kind === "card").map(m => m.id);
  const { pages } = diagram.sequence({ participants, messages, activations, pageSize: 1 });
  assert.deepEqual(cards(pages[1]), ["a", "c", "d"]);
  assert.ok(pages.every(p => p.marks.some(m => m.id === "busy")));
  const packed = diagram.sequence({ participants, messages: messages.slice(1),
    activations: [{ ...activations[0], from: "m1" }, { participant: "b", from: "m1", to: "m3" }] });
  assert.deepEqual(packed.pages.map(cards), [["a", "b", "c", "d", "e", "f"], ["a", "b", "g"]]);
});

test("timeline packs projected labels, crops without changing source intervals and synchronizes cursors", () => {
  const events = [{ id: "a", start: 1, end: 10 }, { id: "b", start: 3, end: 8 }, { id: "c", start: 11 }];
  const s = diagram.timeline({ timing: "illustrative", events, steps: [{ interval: [2, 6], cursor: 5 }, { interval: [1, 11], advance: "b" }] });
  const p = s.pages[1], bars = p.marks.filter(m => m.kind === "event");
  assert.equal(bars.length, 2);
  assert.equal(bars[0].end, 10);
  assert.equal(bars[0].parts[1][1].width, p.axis.right - p.axis.left);
  assert.notEqual(bars[0].parts[1][1].y, bars[1].parts[1][1].y);
  assert.equal(s.poses[2].page, 0);
  assert.equal(s.poses[2].cursor, 8);
  const dense = Array.from({ length: 48 }, (_, i) => ({ id: `e${i}`, start: i, end: i + 40 }));
  const codes = issues({ ...examples[6], events: dense, steps: [] });
  assert.ok(codes.includes("readability") && codes.includes("density"));
});

test("waterfalls lay out null roots and their children exactly like omitted parents", () => {
  const spans = [{ id: "root", start: 0, end: 3 }, { id: "child", start: 1, end: 2, parent: "root" }];
  const layout = spans => diagram.waterfall({ timing: "illustrative", spans });
  assert.deepEqual(layout([{ ...spans[0], parent: null }, spans[1]]), layout(spans));
});

test("waterfall fan-in has distinct routes and arrivals regardless of predecessor order", () => {
  const predecessors = [{ id: "a", start: 0, end: 1 }, { id: "b", start: 0, end: 2 }];
  for (const end of [2, 4]) {
    const c = { id: "c", start: 2, end, dependsOn: ["a", "b"] };
    for (const spans of [[...predecessors, c], [c, ...predecessors]]) {
      const { scene, diagnostics } = inspect({ version: 1, family: "waterfall", title: "Join", timing: "illustrative", spans });
      assert.deepEqual(diagnostics, []);
      const wires = scene.pages[0].marks.filter(m => m.kind === "dependency");
      assert.deepEqual(new Set(wires.map(m => m.from)), new Set(c.dependsOn));
      assert.ok(wires.every(m => m.to === c.id && m.id !== c.id));
      assert.notEqual(wires[0].id, wires[1].id);
      const tips = wires.map(m => flatten(pathSegments(m.parts[0][1].d)).at(-1));
      assert.notDeepEqual(tips[0], tips[1]);
    }
  }
});

const epoch = 1700000000000;
const record = (type, time, data = {}, agentId) => ({ type, timestamp: time == null ? undefined : epoch + time, data, agentId });
const recording = [
  record("session.start", 0), record("tool.execution_start", 2, { toolCallId: "t", toolName: "task" }),
  record("subagent.started", 3, { toolCallId: "t" }, "reader"),
  record("context.inference", 4, { model: "test", durationMs: 300 }, "reader"),
  record("mcp.rpc.request", 5, { serverName: "docs", rpcId: 0 }), record("mcp.rpc.response", 7, { serverName: "docs", rpcId: 0 }),
  record("firewall.http_access", 8, { decision: "DENIED", method: "GET" }),
  record("subagent.failed", 9, {}, "reader"), record("tool.execution_complete", 10, { toolCallId: "t", success: false }),
  record("engine.retry", 12, { backoffMs: 3 }), record("wait.start", 13), record("wait.end", 16),
  record("tool.execution_start", 20, { toolCallId: "open", toolName: "search" }),
  record("mcp.rpc.request", 22, { serverName: "docs" }), record("mcp.rpc.response", 25, { serverName: "docs" }),
  record("session.shutdown", null),
];

test("UAS retains recorded times, not replay anchors, inferred endpoints, FIFO responses or overlap-based causality", () => {
  const engine = Explorer.localEngine(UAS, recording, { clock: "manual" });
  const timeline = fromUAS(engine, "timeline");
  assert.equal(timeline.events.length, recording.length - 1);
  assert.equal(timeline.events[6].source.timestampMs, epoch + 8);
  assert.match(timeline.events[6].label, /DENIED/);
  assert.match(timeline.events[9].label, /backoff 3 ms/);
  const seq = fromUAS(engine.trace, "sequence");
  assert.deepEqual(seq.messages.map(m => m.type), ["call", "async", "call", "return", "failure", "call", "call"]);
  const waterfall = fromUAS(recording, "waterfall");
  assert.deepEqual(waterfall.spans.map(x => [x.start, x.end]), [[2, 10], [3, 9], [5, 7], [13, 16]]);
  assert.ok(waterfall.spans.every(x => !x.dependsOn && x.source.length === 2));
  assert.equal(seq.messages[0].id, waterfall.spans[0].id);
  assert.equal(timeline.events[1].id, waterfall.spans[0].id);
  for (const spec of [timeline, seq, waterfall]) assert.ok(compile(spec).pages.length);
  assert.throws(() => fromUAS(recording, "waterfall", { select: e => e.type === "context.inference" }), /No complete/);
  assert.throws(() => fromUAS([record("session.start", null)], "timeline"), /No recorded/);
});

test("UAS pairs selected RPCs by server, session and explicit ID, not explorer queue order", () => {
  const rpc = { serverName: "docs", rpcId: 7 };
  const trace = UAS.build([
    record("mcp.rpc.request", 0, { serverName: "docs" }),
    record("mcp.rpc.request", 1, rpc),
    record("mcp.rpc.response", 2, { ...rpc, _redacted: { error: true } }),
    record("mcp.rpc.request", 3, rpc),
    record("mcp.rpc.response", 4, { ...rpc, serverName: "other" }),
    record("mcp.rpc.response", 5, rpc, "reader"),
    record("mcp.rpc.response", 6, { ...rpc, rpcId: "7" }),
    record("mcp.rpc.response", 7, rpc),
  ]);
  const seq = fromUAS(trace, "sequence");
  assert.deepEqual(seq.messages.map(m => [m.type, m.source.replayMs]),
    [["call", 0], ["call", 1], ["failure", 2], ["call", 3], ["return", 7]]);
  const waterfall = fromUAS(trace, "waterfall", { select: e => e.t > 0 });
  assert.deepEqual(waterfall.spans.map(s => [s.start, s.end, s.label]), [[1, 2, "docs / failed"], [3, 7, "docs"]]);
  assert.throws(() => fromUAS(trace, "waterfall", { select: e => e.t >= 3 && e.t < 7 }), /No complete/);
  assert.throws(() => fromUAS(trace, "waterfall", { select: e => e.t === 1 || e.t === 7 }), /No complete/);
});

test("UAS matches interleaved compactions only by recorded compaction ID", () => {
  const events = [
    record("session.compaction_start", 0, { compactionId: "A" }),
    record("session.compaction_end", 1, { compactionId: "B" }),
    record("session.compaction_start", 2, { compactionId: "C" }),
    record("session.compaction_end", 3, { compactionId: "A" }),
    record("session.compaction_end", 4, { compactionId: "C" }),
    record("session.compaction_start", 5),
    record("session.compaction_end", 6),
  ];
  assert.deepEqual(fromUAS(events, "waterfall").spans.map(s => [s.start, s.end]), [[0, 3], [2, 4]]);
});

test("CLI reports repairs, compiles JSON and inspects a filtered recording without writing invalid output", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-cli-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const src = join(dir, "source.json"), out = join(dir, "compiled.json");
  const run = (command, ...args) => spawnSync(process.execPath, [fileURLToPath(new URL("cli.mjs", import.meta.url)), command, src, ...args], { encoding: "utf8" });
  writeFileSync(src, JSON.stringify(base));
  assert.equal(run("compile", "--out", out).status, 0);
  const compiled = readFileSync(out, "utf8");
  assert.equal(JSON.parse(compiled).family, "architecture");
  writeFileSync(src, JSON.stringify({ ...base, steps: [{ highlight: "absent" }] }));
  const bad = run("validate");
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout).diagnostics[0].code, "reference");
  const failed = run("compile");
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, "");
  assert.deepEqual(JSON.parse(failed.stderr), JSON.parse(bad.stdout));
  writeFileSync(src, JSON.stringify({ ...base, frame: { w: 120, h: 120 } }));
  const strict = run("compile", "--strict", "--out", out);
  assert.equal(strict.status, 1);
  assert.equal(strict.stdout, "");
  assert.equal(JSON.parse(strict.stderr).ok, false);
  assert.equal(readFileSync(out, "utf8"), compiled);
  writeFileSync(src, recording.map(e => JSON.stringify(e)).join("\n"));
  assert.equal(JSON.parse(run("inspect", "--uas", "waterfall").stdout).scene.pages[0].axis.end, 16);
});
