#!/usr/bin/env node
// Deterministic SYNTHETIC UAS recordings for the explorer (see ../uas-explorer.md, Recordings). Real runs are
// preferred; these fixtures exist only to exercise behaviours the published real runs do not contain, and every one is
// labelled `synthetic: true` with a `purpose` in the manifest. Model ids are `synthetic-*`, hosts use example domains,
// and payloads are already in publication form (`_redacted` sizes, no text). Never present their numbers as measurements.
//
//   node <skill-dir>/uas/synthetic.mjs [--out <dir>]     writes the fixtures and merges them into manifest.json
//   import { fanOut, damaged, large } from "./synthetic.mjs"   (tests and benchmarks)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const T0 = Date.UTC(2026, 0, 15, 10, 0, 0);
const MODELS = {
  "synthetic-large": { window: 400000, inAic: 1.5e-4, cachedAic: 0.15e-4, outAic: 6e-4 },
  "synthetic-fast": { window: 128000, inAic: 0.3e-4, cachedAic: 0.03e-4, outAic: 1.2e-4 },
  "synthetic-mini": { window: 64000, inAic: 0.08e-4, cachedAic: 0.01e-4, outAic: 0.3e-4 },
};

function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A recording writer: records with envelope, provenance and measured (never textual) payload sizes. */
function recorder(seed) {
  const out = [], rnd = prng(seed);
  let n = 0;
  const id = p => `${p}-${createHash("sha256").update(`${seed}:${n++}`).digest("hex").slice(0, 12)}`;
  const sz = chars => ({ chars, bytes: chars + Math.round(chars * 0.02) });
  const ev = (type, t, data, o = {}) => {
    const rec = { type, timestamp: new Date(T0 + Math.round(t)).toISOString(), data, provenance: { component: o.component || "agent", phase: o.phase || "agent", timestampMs: T0 + Math.round(t) } };
    if (o.agent) rec.agentId = o.agent;
    if (o.untimed) { delete rec.timestamp; delete rec.provenance.timestampMs; }
    out.push(rec);
    return rec;
  };
  return { out, rnd, id, sz, ev, int: (a, b) => a + Math.floor(rnd() * (b - a + 1)) };
}

/** One inference call: context.inference plus the proxy's firewall.token_usage with the per-call AIC. */
function infer(R, a, t, model, { output, purpose = "task", conversation, status = "completed" } = {}) {
  const m = MODELS[model];
  const out = output ?? R.int(150, 1800);
  const cached = Math.round(a.cachedPrefix);
  const usage = { inputTokens: Math.round(a.ctx), cacheReadInputTokens: cached, cacheCreationInputTokens: 0, inputTokensIncludeCache: true, outputTokens: out };
  const dur = R.int(1500, 9000) + Math.round(a.ctx / 200);
  const aic = +(((a.ctx - cached) * m.inAic + cached * m.cachedAic + out * m.outAic)).toFixed(4);
  R.ev("context.inference", t + dur, { agentId: a.id || "main", callId: R.id("call"), conversationId: conversation || a.conversation, durationMs: dur, model, purpose, status, usage }, { agent: a.agent });
  if (status === "completed") R.ev("firewall.token_usage", t + dur - 5, { aic, durationMs: dur, model, provider: "copilot", requestId: R.id("req"), status: 200, usage }, { component: "firewall" });
  a.cachedPrefix = a.ctx;
  a.ctx += out;
  a.aic += status === "completed" ? aic : 0;
  return t + dur;
}
/** One tool call; the result's size grows the agent's context (synthetic: tokens ≈ chars / 4). */
function tool(R, a, t, name, { server, args = R.int(40, 600), result = R.int(200, 4000), ms = R.int(200, 4000), ok = true, open = false, id } = {}) {
  const toolCallId = id || R.id("call");
  R.ev("tool.execution_start", t, { model: a.model, toolCallId, toolName: name, ...(server ? { mcpServerName: server } : {}), _redacted: { arguments: R.sz(args) } }, { agent: a.agent });
  if (server) R.ev("mcp.rpc.request", t + 5, { serverName: server, method: "tools/call", toolName: name.replace(`${server}-`, ""), rpcId: toolCallId, _redacted: { params: R.sz(args) } }, { component: "mcp", agent: a.agent });
  if (open) return { t, toolCallId };
  if (server) R.ev("mcp.rpc.response", t + ms - 5, { serverName: server, rpcId: toolCallId, ...(ok ? { _redacted: { result: R.sz(result) } } : { error: "upstream_timeout" }) }, { component: "mcp", agent: a.agent });
  R.ev("tool.execution_complete", t + ms, { model: a.model, success: ok, toolCallId, toolName: name, _redacted: { result: R.sz(ok ? result : 120) } }, { agent: a.agent });
  a.ctx += Math.round((ok ? result : 120) / 4) + Math.round(args / 4);
  return { t: t + ms, toolCallId };
}

const agentState = (model, extra = {}) => ({ model, ctx: 0, cachedPrefix: 0, aic: 0, conversation: `conv-${model}-${extra.agent || "main"}`, ...extra });

/**
 * SYNTHETIC fan-out: an orchestrator delegating to concurrent and nested subagents across three models, with routing
 * fallback, a model transition, compaction, a context reset, a very large MCP response, tool-definition overhead,
 * firewall denials, a guard block, retries, safe outputs, threat detection, ~42 minutes and one tool left open.
 */
export function fanOut(seed = 7) {
  const R = recorder(seed);
  const { ev } = R;
  ev("session.format", 0, { version: 1 }, { component: "collector", phase: "conclusion" });
  ev("workflow.info", 0, { workflow: "Synthetic Release Triage", runId: "synthetic-1", engineId: "copilot", model: "synthetic-large", triggerType: "schedule" }, { component: "collector", phase: "activation" });
  ev("model.inventory", 50, { endpoints: [{ configured: true, provider: "copilot", routingModels: Object.entries(MODELS).map(([modelId, m]) => ({ modelId, contextWindowTokens: m.window })) }] }, { component: "collector", phase: "activation" });
  ev("model.config", 80, { baselineModel: "synthetic-large", routing: { enabled: true }, models: { blocked: ["synthetic-legacy"] } }, { component: "collector", phase: "activation" });
  ev("mcp.configuration", 100, { servers: [{ serverName: "github", transport: "stdio" }, { serverName: "search", transport: "http" }, { serverName: "docs", transport: "http" }] }, { component: "mcp", phase: "activation" });
  ev("mcp.inventory", 200, { servers: [
    { name: "github", availability: "available", tools: Array.from({ length: 41 }, (_, i) => ({ name: `t${i}` })), toolListComplete: true },
    { name: "search", availability: "available", tools: Array.from({ length: 6 }, (_, i) => ({ name: `s${i}` })), toolListComplete: true },
    { name: "docs", availability: "available", tools: Array.from({ length: 12 }, (_, i) => ({ name: `d${i}` })), toolListComplete: false },
  ] }, { component: "mcp", phase: "activation" });
  ev("firewall.http_access", 900, { decision: "TCP_TUNNEL", host: "api.example.com", method: "CONNECT", status: 200 }, { component: "firewall" });

  // Main agent.
  const main = agentState("synthetic-large");
  let t = 2000;
  ev("session.start", t, { model: "synthetic-large", sessionId: "s-main" });
  ev("prompt.system", t + 10, { _redacted: { content: R.sz(46000) } });
  ev("session.tool_baseline", t + 20, { surface: "mcp", tools: Array.from({ length: 59 }, (_, i) => ({ name: `tool${i}`, deferred: i > 40 })) });
  ev("user.message", t + 30, { _redacted: { content: R.sz(2200) } });
  main.ctx = 46000 / 4 + 59 * 320 + 2200 / 4; // system prompt + tool definitions + task, in synthetic tokens
  ev("firewall.model_routing", t + 60, { requestedModel: "synthetic-large", selectedModel: "synthetic-large", outcome: "selected", latencyMs: 12 }, { component: "firewall" });
  for (let k = 0; k < 6; k++) {
    t = infer(R, main, t + 200, "synthetic-large");
    t = tool(R, main, t + 50, k % 2 ? "github-search_issues" : "github-list_pull_requests", { server: "github", result: R.int(3000, 12000) }).t;
  }
  ev("assistant.message", t + 20, { _redacted: { content: R.sz(900) } });

  // Fan-out: three concurrent subagents launched by the orchestrator's `task` calls.
  const spawn = (name, model, source, at) => {
    const agent = R.id("agent");
    const a = agentState(model, { agent, id: agent });
    const call = R.id("call");
    ev("tool.execution_start", at, { model: main.model, toolCallId: call, toolName: "task", _redacted: { arguments: R.sz(R.int(300, 900)) } });
    ev("subagent.started", at + 30, { agentDisplayName: name, agentName: name, agentType: name, executionMode: "async", model, modelSelectionSource: source, toolCallId: call }, { agent });
    a.call = call;
    return a;
  };
  const fork = t + 100;
  const researcher = spawn("researcher", "synthetic-fast", "agent_definition", fork);
  const reviewer = spawn("reviewer", "synthetic-fast", "tier_fallback", fork + 40);
  const writer = spawn("release-writer", "synthetic-mini", "agent_definition", fork + 80);
  ev("firewall.model_routing", fork + 50, { requestedModel: "synthetic-large", selectedModel: "synthetic-fast", outcome: "fallback", unavailable: ["synthetic-large"], latencyMs: 38 }, { component: "firewall" });

  // Researcher: a very large search response, then a nested fetcher subagent.
  let tr = fork + 200;
  researcher.ctx = 9000;
  tr = infer(R, researcher, tr, "synthetic-fast");
  tr = tool(R, researcher, tr + 50, "search-web_search", { server: "search", args: 180, result: 186000, ms: 14000 }).t;
  tr = infer(R, researcher, tr + 50, "synthetic-fast", { output: 2400 });
  const fetcher = agentState("synthetic-mini", { agent: R.id("agent") });
  fetcher.id = fetcher.agent;
  const fcall = R.id("call");
  ev("tool.execution_start", tr + 40, { model: "synthetic-fast", toolCallId: fcall, toolName: "task", _redacted: { arguments: R.sz(420) } }, { agent: researcher.agent });
  ev("subagent.started", tr + 60, { agentDisplayName: "fetcher", agentName: "fetcher", executionMode: "sync", model: "synthetic-mini", modelSelectionSource: "agent_definition", toolCallId: fcall }, { agent: fetcher.agent });
  let tf = tr + 100;
  fetcher.ctx = 5000;
  for (let k = 0; k < 3; k++) {
    tf = infer(R, fetcher, tf + 100, "synthetic-mini");
    ev("firewall.http_access", tf + 20, { decision: k === 1 ? "TCP_DENIED" : "TCP_TUNNEL", host: k === 1 ? "paste.example.net" : "docs.example.org", method: "CONNECT", status: k === 1 ? 403 : 200 }, { component: "firewall" });
    tf = tool(R, fetcher, tf + 50, "docs-fetch_page", { server: "docs", result: R.int(8000, 30000) }).t;
  }
  tool(R, fetcher, tf + 100, "docs-fetch_page", { server: "docs", open: true }); // never completes: incomplete telemetry
  ev("subagent.completed", tf + 3000, { durationMs: tf + 3000 - (tr + 60), model: "synthetic-mini", totalTokens: 41000, totalToolCalls: 4 }, { agent: fetcher.agent });
  ev("tool.execution_complete", tf + 3020, { model: "synthetic-fast", success: true, toolCallId: fcall, toolName: "task", _redacted: { result: R.sz(5200) } }, { agent: researcher.agent });
  tr = infer(R, researcher, tf + 3100, "synthetic-fast", { output: 3000 });
  ev("subagent.completed", tr + 100, { durationMs: tr - fork, model: "synthetic-fast", totalTokens: 260000, totalToolCalls: 3 }, { agent: researcher.agent });
  ev("tool.execution_complete", tr + 150, { model: main.model, success: true, toolCallId: researcher.call, toolName: "task", _redacted: { result: R.sz(6400) } });

  // Reviewer: a guard block, a failed MCP call with retry, a context reset (new conversation) and an unexplained switch.
  let tv = fork + 300;
  reviewer.ctx = 12000;
  tv = infer(R, reviewer, tv, "synthetic-fast");
  const blocked = tool(R, reviewer, tv + 30, "github-push_files", { server: "github", ok: false, result: 0, ms: 600 });
  ev("mcp.guard.blocked", blocked.t - 300, { serverName: "github", toolName: "push_files", toolCallId: blocked.toolCallId, reason: "write_denied", inputSize: 2048, outputSize: 0 }, { component: "mcp", agent: reviewer.agent });
  tv = tool(R, reviewer, blocked.t + 100, "github-get_file_contents", { server: "github", ok: false, ms: 30000 }).t;
  ev("engine.retry", tv + 10, { attempt: 1, maxRetries: 3, backoffMs: 2000 }, { component: "engine", agent: reviewer.agent });
  tv = tool(R, reviewer, tv + 2100, "github-get_file_contents", { server: "github", result: 24000 }).t;
  for (let k = 0; k < 3; k++) tv = infer(R, reviewer, tv + 200, "synthetic-fast");
  reviewer.conversation = "conv-reviewer-2";
  reviewer.ctx = 7000; reviewer.cachedPrefix = 0;
  tv = infer(R, reviewer, tv + 300, "synthetic-fast");
  tv = infer(R, reviewer, tv + 300, "synthetic-mini");
  ev("subagent.completed", tv + 100, { durationMs: tv - fork, model: "synthetic-mini", firstDispatchedModel: "synthetic-fast", totalTokens: 120000, totalToolCalls: 3 }, { agent: reviewer.agent });
  ev("tool.execution_complete", tv + 150, { model: main.model, success: true, toolCallId: reviewer.call, toolName: "task", _redacted: { result: R.sz(3100) } });

  // Writer: short and cheap; fails once upstream and retries.
  let tw = fork + 500;
  writer.ctx = 6000;
  tw = infer(R, writer, tw, "synthetic-mini");
  ev("firewall.upstream_error", tw + 100, { status: 529, model: "synthetic-mini" }, { component: "firewall" });
  tw = infer(R, writer, tw + 200, "synthetic-mini", { status: "failed", output: 0 });
  tw = infer(R, writer, tw + 3000, "synthetic-mini");
  ev("subagent.completed", tw + 100, { durationMs: tw - fork, model: "synthetic-mini", totalTokens: 19000, totalToolCalls: 0 }, { agent: writer.agent });
  ev("tool.execution_complete", tw + 150, { model: main.model, success: true, toolCallId: writer.call, toolName: "task", _redacted: { result: R.sz(1800) } });

  // Main resumes after the slowest subagent, grows its context to pressure, compacts, switches model and long-tails.
  t = Math.max(tr, tv, tw) + 500;
  main.ctx += 6400 / 4 + 3100 / 4 + 1800 / 4;
  for (let k = 0; k < 10; k++) {
    t = infer(R, main, t + 400, "synthetic-large");
    t = tool(R, main, t + 50, "github-get_file_contents", { server: "github", result: R.int(30000, 70000), ms: R.int(800, 3000) }).t;
    t += R.int(120000, 240000); // long gaps: the run is long, mostly idle waiting on reviews
  }
  const cid = "compact-1";
  ev("session.compaction_start", t + 100, { compactionId: cid, preContextTokens: Math.round(main.ctx), strategy: "summarize", trigger: "threshold" });
  ev("session.compaction_end", t + 9000, { compactionId: cid, postContextTokens: 38000, summaryTokens: 6000, status: "completed" });
  main.ctx = 38000; main.cachedPrefix = 0;
  ev("session.model_change", t + 9100, { previousModel: "synthetic-large", newModel: "synthetic-fast", source: "policy" });
  t += 9200;
  for (let k = 0; k < 3; k++) { t = infer(R, main, t + 300, "synthetic-fast"); t += R.int(60000, 200000); }
  ev("safe_output.request", t + 100, { output_id: "so-1", type: "create_issue" }, { component: "safe_output" });
  ev("safe_output.request", t + 120, { output_id: "so-2", type: "add_comment" }, { component: "safe_output" });
  ev("assistant.message", t + 200, { _redacted: { content: R.sz(3400) } });
  const total = main.aic + researcher.aic + reviewer.aic + writer.aic + fetcher.aic;
  ev("session.shutdown", t + 400, { shutdownType: "routine", totalNanoAiu: Math.round(total * 1e9), currentModel: "synthetic-fast" });
  ev("session.result", t + 410, { agentMetrics: Object.fromEntries([["main", main], ["researcher", researcher], ["reviewer", reviewer], ["release-writer", writer], ["fetcher", fetcher]].map(([k, a]) => [k, { totalNanoAiu: Math.round(a.aic * 1e9) }])) }, { component: "collector", phase: "conclusion" });

  // Detection and conclusion jobs.
  ev("firewall.http_access", t + 30000, { decision: "TCP_DENIED", host: "exfil.example.net", method: "CONNECT", status: 403 }, { component: "firewall", phase: "detection" });
  ev("detection.result", t + 60000, { conclusion: "success", maliciousPatch: false, promptInjection: false, secretLeak: false }, { component: "detection", phase: "detection" });
  ev("safe_output.execution", t + 90000, { output_id: "so-1", type: "create_issue", status: "success", url: "https://github.com/example/repo/issues/1" }, { component: "safe_output", phase: "conclusion" });
  ev("safe_output.result", t + 91000, { output_id: "so-1", type: "create_issue", status: "success" }, { component: "safe_output", phase: "conclusion" });
  ev("safe_output.error", t + 92000, { output_id: "so-2", type: "add_comment" }, { component: "safe_output", phase: "conclusion" });
  ev("safe_output.result", t + 92100, { output_id: "so-2", type: "add_comment", status: "failed" }, { component: "safe_output", phase: "conclusion" });
  return R.out.map(r => JSON.stringify(r)).join("\n") + "\n";
}

/**
 * SYNTHETIC damaged recording: a newer format version, unknown event types, untimed records, an epoch-default
 * timestamp outlier, malformed lines, a subagent with no recorded delegating call and a truncated final line.
 */
export function damaged(seed = 11) {
  const R = recorder(seed);
  const { ev } = R;
  ev("session.format", 0, { version: 3 }, { component: "collector", phase: "conclusion" });
  const a = agentState("synthetic-fast");
  let t = 1000;
  ev("session.start", t, { model: "synthetic-fast" });
  ev("future.telemetry", t + 5, { gauge: 3 });
  for (let k = 0; k < 4; k++) { t = infer(R, a, t + 200, "synthetic-fast"); t = tool(R, a, t + 30, "bash").t; }
  ev("mcp.tool_call", t, { serverName: "docs" }, { component: "mcp", untimed: true });
  const orphan = R.id("agent");
  ev("subagent.started", t + 100, { agentName: "orphan", model: "synthetic-mini" }, { agent: orphan });
  const sub = agentState("synthetic-mini", { agent: orphan, id: orphan });
  t = infer(R, sub, t + 200, "synthetic-mini");
  const lines = R.out.map(r => JSON.stringify(r));
  const outlier = JSON.parse(lines[3]);
  outlier.timestamp = "1970-01-01T00:00:00Z"; delete outlier.provenance.timestampMs;
  lines[3] = JSON.stringify(outlier);
  lines.splice(5, 0, "{not json", "[1,2,3]", '{"data":{}}');
  const last = JSON.stringify({ type: "context.inference", timestamp: new Date(T0 + t + 500).toISOString(), data: { model: "synthetic-fast" } });
  return lines.join("\n") + "\n" + last.slice(0, Math.floor(last.length / 2));
}

/**
 * SYNTHETIC large trace for benchmarks: `agents` concurrent subagents, each with `calls` inference calls and tool calls,
 * plus network noise. Not published; generated by the perf tests.
 */
export function large({ agents = 24, calls = 200, seed = 3 } = {}) {
  const R = recorder(seed);
  const { ev } = R;
  ev("session.format", 0, { version: 1 }, { component: "collector", phase: "conclusion" });
  const main = agentState("synthetic-large");
  ev("session.start", 0, { model: "synthetic-large" });
  main.ctx = 20000;
  let t = infer(R, main, 100, "synthetic-large");
  for (let g = 0; g < agents; g++) {
    const call = R.id("call"), agent = R.id("agent");
    const model = g % 3 ? "synthetic-fast" : "synthetic-mini";
    ev("tool.execution_start", t + g * 50, { toolCallId: call, toolName: "task" });
    ev("subagent.started", t + g * 50 + 10, { agentName: `worker-${g}`, model, toolCallId: call }, { agent });
    const a = agentState(model, { agent, id: agent });
    a.ctx = 8000;
    let ta = t + g * 50 + 100;
    for (let k = 0; k < calls; k++) {
      ta = infer(R, a, ta + 50, model, { output: R.int(50, 400) });
      ta = tool(R, a, ta + 20, k % 4 ? "bash" : "github-search_code", { server: k % 4 ? undefined : "github", ms: R.int(50, 900) }).t;
      if (k % 5 === 0) ev("firewall.http_access", ta, { decision: k % 50 ? "TCP_TUNNEL" : "TCP_DENIED", host: `h${k % 7}.example.com`, method: "CONNECT", status: 200 }, { component: "firewall" });
      if (a.ctx > MODELS[model].window * 0.9) { a.ctx = 8000; a.cachedPrefix = 0; }
    }
    ev("subagent.completed", ta + 10, { model }, { agent });
    ev("tool.execution_complete", ta + 20, { success: true, toolCallId: call, toolName: "task" });
  }
  // Records are emitted per agent; order the file by time like a real collector.
  R.out.sort((x, y) => (x.provenance.timestampMs ?? 0) - (y.provenance.timestampMs ?? 0));
  return R.out.map(r => JSON.stringify(r)).join("\n") + "\n";
}

export const FIXTURES = [
  // `engine` also copies the fixture into engine/assets/uas/ for the starter deck's #feature-uas-explorer slide.
  { id: "synthetic-fan-out", file: "synthetic-fan-out.jsonl", make: () => fanOut(), title: "SYNTHETIC: orchestrator fan-out", engine: true,
    purpose: "Concurrent and nested subagents, three models with a routing fallback and an unexplained transition, compaction, a context reset, a 186k-character MCP response, tool-definition overhead, firewall denials, a guard block, retries, safe outputs and a 40+ minute run. None of these occur together in the published real runs." },
  { id: "synthetic-damaged", file: "synthetic-damaged.jsonl", make: () => damaged(), title: "SYNTHETIC: damaged recording",
    purpose: "Robustness: newer format version, unknown event types, untimed and outlier timestamps, malformed lines, a subagent without a recorded delegating call and a truncated tail." },
];

const DEFAULT_OUT = fileURLToPath(new URL("./recordings", import.meta.url));
export const ENGINE_ASSETS = fileURLToPath(new URL("../engine/assets/uas", import.meta.url));

export async function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({ args: argv, options: { out: { type: "string", default: DEFAULT_OUT } } });
  const out = resolve(values.out);
  const UAS = createRequire(import.meta.url)("../engine/uas.js");
  const { mergeManifest } = await import("../refresh/uas-recordings.mjs");
  mkdirSync(out, { recursive: true });
  const entries = FIXTURES.map(f => {
    const text = f.make();
    writeFileSync(join(out, f.file), text);
    if (f.engine && out === DEFAULT_OUT) writeFileSync(join(ENGINE_ASSETS, f.file), text);
    const S = UAS.structure(UAS.build([{ text, name: f.title }]));
    return {
      id: f.id, file: f.file, title: f.title, synthetic: true, purpose: f.purpose,
      source: { tool: "uas/synthetic.mjs", command: "node uas/synthetic.mjs", generatedAt: new Date(T0).toISOString() },
      schema: { specVersion: UAS.SPEC_VERSION, formatVersion: S.recordings[0].diagnostics.formatVersion, eventTypes: S.catalogs.types.length, unknownTypes: Object.keys(S.recordings[0].diagnostics.unknownTypes).sort(), nativeTypes: Object.keys(S.recordings[0].diagnostics.nativeTypes).sort() },
      sha256: createHash("sha256").update(text).digest("hex"),
      stats: { events: S.events, durationMs: S.duration, sessions: S.sessions.filter(s => s.kind === "agent" || s.kind === "subagent").length, ...S.counts },
      capabilities: S.capabilities.filter(c => c.supported).map(c => c.id),
      gaps: S.capabilities.filter(c => !c.supported).map(c => c.id),
    };
  });
  const path = join(out, "manifest.json");
  const old = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  writeFileSync(path, JSON.stringify(mergeManifest(old, entries), null, 2) + "\n");
  for (const e of entries) console.error(`${e.file}: ${e.stats.events} events; ${e.capabilities.join(", ")}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then(c => process.exit(c));
