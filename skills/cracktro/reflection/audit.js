#!/usr/bin/env node
// Local Copilot accounting. Never execute recorded commands or print their contents.
const { createHash } = require("node:crypto");
const { existsSync, lstatSync, readdirSync, realpathSync } = require("node:fs");
const { open } = require("node:fs/promises");
const { join, resolve } = require("node:path");
const { parseArgs } = require("node:util");
const { childSessionId, isoTime, resultText, stateDir } = require("./digest.mjs");
const { bashCommands } = require("./bash-commands.js");

const usage = `Usage: node audit.js <session-id|session-dir>... [--state-dir DIR] [--cutoff ISO-8601]
  --discover     match remote child IDs by first message in same-repository local logs
  --no-children  only audit the specified logs (embedded agents are always included)
  --labels       include private session and agent task names
  --tools        only the tree-wide tool inventory, most calls first (also with --csv or --json)
  --bash         only the Bash command inventory, most mentions first (also with --csv or --json)
  --json         full breakdown by session, embedded agent, model and tool
  --csv          one row per session plus non-additive embedded agent rows`;

const hash = value => createHash("sha256").update(value).digest("hex");
const credits = nano => nano == null ? null : nano / 1e9;
const increment = (obj, key, amount = 1) => { obj[key] = (obj[key] ?? 0) + amount; };
const file = dir => join(dir, "events.jsonl");
const childTools = new Set(["create_session", "open_pr_session", "open_issue_session", "fork_session"]);

async function* events(dir, boundary, coverage) {
  const input = await open(file(dir));
  try {
    for await (const line of input.readLines()) {
      if (!line.trim()) continue;
      let event;
      try { event = JSON.parse(line); } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        coverage.malformed++;
        continue;
      }
      if (!event?.type) { coverage.malformed++; continue; }
      const time = isoTime(event.timestamp);
      if (!Number.isFinite(time)) {
        coverage.undated++;
        if (boundary !== undefined) continue;
      } else if (time > boundary) continue;
      yield event;
    }
  } finally {
    await input.close();
  }
}

// Remote app IDs can differ from local folder names. Only index the first
// nonempty user message; no branch/time proximity guesses or symlink traversal.
async function indexKickoffs(root, boundary) {
  const index = new Map();
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^(?:[a-f0-9]{32}|[a-f0-9-]{36})$/i.test(entry.name)) continue;
    const dir = join(root, entry.name);
    if (!lstatSync(file(dir), { throwIfNoEntry: false })?.isFile()) continue;
    let repository;
    for await (const { type, data } of events(dir, boundary, { malformed: 0, undated: 0 })) {
      if (type === "session.start") repository = data?.context?.repository;
      if (type !== "user.message" || !data?.content) continue;
      if (repository && typeof data.content === "string") {
        const key = hash([repository, data.content].join("\0"));
        if (!index.has(key)) index.set(key, []);
        index.get(key).push(dir);
      }
      break;
    }
  }
  return index;
}

function counters() {
  return {
    requests: 0, nanoAic: null, unpriced: 0, partialUsage: 0, inputTokens: null, outputTokens: null,
    cacheReadTokens: null, cacheWriteTokens: null, peakInput: null, peakToolDefinitions: null,
    tokenCosts: Object.create(null), models: Object.create(null),
    tools: 0, completed: 0, failures: 0, nonzeroShell: 0, resultTokens: null, measuredResults: 0,
    repeatInputs: 0, repeatPairs: 0, repeatText: 0, repeatTextTokens: 0,
    compactions: 0, resumes: 0, assets: 0, assetBytes: 0,
    byTool: Object.create(null), signals: Object.create(null),
  };
}

function charge(row, u) {
  row.requests++;
  const nano = u.copilotUsage?.totalNanoAiu;
  if (Number.isFinite(nano)) increment(row, "nanoAic", nano);
  else row.unpriced++;
  if (u.aiCreditsStatus && u.aiCreditsStatus !== "complete") row.partialUsage++;
  for (const key of ["inputTokens", "outputTokens", "cacheReadTokens", "cacheWriteTokens"]) {
    if (Number.isFinite(u[key])) increment(row, key, u[key]);
  }
  if (Number.isFinite(u.inputTokens)) row.peakInput = Math.max(row.peakInput ?? 0, u.inputTokens);
  if (Number.isFinite(u.toolTokenCount)) row.peakToolDefinitions = Math.max(row.peakToolDefinitions ?? 0, u.toolTokenCount);
  const model = u.model ?? "unknown";
  const m = row.models[model] ??= { requests: 0, nanoAic: null, effort: Object.create(null), tokens: Object.create(null) };
  m.requests++;
  if (Number.isFinite(nano)) increment(m, "nanoAic", nano);
  increment(m.effort, u.reasoningEffort ?? "unknown");
  for (const item of u.copilotUsage?.tokenDetails ?? []) {
    if (!Number.isFinite(item.tokenCount)) continue;
    increment(m.tokens, item.tokenType, item.tokenCount);
    if (item.batchSize > 0 && Number.isFinite(item.costPerBatch)) {
      increment(row.tokenCosts, item.tokenType, item.costPerBatch * item.tokenCount / item.batchSize);
    }
  }
}

function finish(row) {
  for (const tool of Object.values(row.byTool)) tool.sharePercent = 100 * tool.calls / row.tools;
  for (const item of [row, ...Object.values(row.models)]) {
    item.aic = credits(item.nanoAic);
    delete item.nanoAic;
  }
  for (const type of Object.keys(row.tokenCosts)) row.tokenCosts[type] = credits(row.tokenCosts[type]);
  return row;
}

function duration(row) {
  return row.start && row.end ? (isoTime(row.end) - isoTime(row.start)) / 1000 : null;
}

// Merge intersecting spans. A session can be waiting, so this is not active CPU time.
function sessionTiming(sessions) {
  const spans = sessions.filter(s => s.start && s.end).map(s => [isoTime(s.start), isoTime(s.end)]);
  if (!spans.length) return {};
  let sum = 0, union = 0, last = -Infinity;
  for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
    sum += end - start;
    union += Math.max(0, end - Math.max(last, start));
    last = Math.max(end, last);
  }
  return { sessionSeconds: sum / 1000, unionSeconds: union / 1000 };
}

function recordResult(call, data, timestamp, pairs, texts) {
  const text = resultText(data);
  const metrics = data.toolTelemetry?.metrics;
  const tokens = metrics?.result_token_count;
  const { name, key } = call;
  const shell = name === "bash" || name === "read_bash";
  const exit = data.shellExecution?.exitCode ?? metrics?.exit_code ??
    text.match(/<shellId: [^\n>]+ completed with exit code (-?\d+)>\s*$/)?.[1];
  const fingerprint = hash(text);
  const repeatedPair = !name.startsWith("playwright") && text.length > 50 && pairs.has(key + fingerprint);
  const repeatedText = text.length >= 500 && texts.has(name + fingerprint);
  pairs.add(key + fingerprint);
  texts.add(name + fingerprint);
  const ms = isoTime(timestamp) - isoTime(call.timestamp);
  for (const row of call.rows) {
    const tool = row.byTool[name];
    tool.completed++;
    if (ms >= 0) increment(tool, "elapsedMs", ms);
    row.completed++;
    if (data.success === false) { row.failures++; tool.failures++; }
    if (shell && Number(exit)) { row.nonzeroShell++; tool.nonzeroShell++; }
    if (Number.isFinite(tokens)) {
      row.measuredResults++;
      tool.measuredResults++;
      increment(row, "resultTokens", tokens);
      increment(tool, "resultTokens", tokens);
    }
    if (repeatedPair) { row.repeatPairs++; tool.repeatPairs++; }
    if (repeatedText) {
      row.repeatText++;
      row.repeatTextTokens += tokens ?? 0;
      tool.repeatText++;
      tool.repeatTextTokens += tokens ?? 0;
    }
    if (shell && /Playwright is not available/.test(text)) increment(row.signals, "missingPlaywright");
    if (shell && /no chart marked with data-cr-chart/.test(text)) increment(row.signals, "missingChartMarker");
    if (shell && /"inertBands":\s*\[\s*\{/.test(text)) increment(row.signals, "inertBand");
    if (shell && /Not possible to fast-forward/.test(text)) increment(row.signals, "diverged");
    if (shell && /Updating [a-f0-9]+\.\.[a-f0-9]+\s+Fast-forward/i.test(text)) increment(row.signals, "fastForward");
  }
}

async function inspect(job, state) {
  const { total, boundary, labels, coverage } = state;
  const session = { ...counters(), number: job.number, parent: job.parent, agents: [], compactionEvents: [], resumeEvents: [] };
  if (labels) session.label = job.label;
  const calls = new Map(), agents = new Map(), children = [], messages = new Map();
  const ids = new Set(), inputs = new Set(), pairs = new Set();
  let repository, checkpoint, head;
  for await (const event of events(job.dir, boundary, coverage)) {
    const { id, timestamp, type, data: d = {}, agentId } = event;
    if (id && ids.has(id)) { coverage.duplicateEvents++; continue; }
    if (id) ids.add(id);
    if (type === "session.start") {
      repository = d.context?.repository;
      head = d.context?.headCommit;
      session.contextTier = d.contextTier ?? null;
    }
    if (agentId && !agents.has(agentId)) {
      const agent = { ...counters(), number: agents.size + 1 };
      agents.set(agentId, agent);
      session.agents.push(agent);
    }
    const agent = agents.get(agentId);
    const rows = agent ? [total, session, agent] : [total, session];
    if (Number.isFinite(isoTime(timestamp))) for (const row of rows) {
      if (!row.start || isoTime(timestamp) < isoTime(row.start)) row.start = timestamp;
      if (!row.end || isoTime(timestamp) > isoTime(row.end)) row.end = timestamp;
    }
    if (type === "subagent.started" && agent) {
      if (labels) agent.label = d.agentDescription;
      const prompt = calls.get(d.toolCallId)?.args.prompt;
      if (labels && typeof prompt === "string") agent.promptRevision = prompt.match(/\b[a-f0-9]{40}\b/i)?.[0];
      agent.complete = false;
    }
    if (type === "subagent.completed" && agent) agent.complete = true;
    if (type === "session.usage_record" || type === "session.compaction_complete") {
      const compact = type === "session.compaction_complete";
      const u = compact ? d.compactionTokensUsed : d.usage;
      if (compact) {
        for (const row of rows) row.compactions++;
        session.compactionEvents.push({ timestamp, before: d.preCompactionTokens, after: d.postCompactionTokens,
          blockingMs: d.attemptMetrics?.blockingWaitMs, aic: credits(u?.copilotUsage?.totalNanoAiu) });
      }
      if (!u) { coverage.missingUsage++; continue; }
      const uid = u.accounting?.usageId;
      if (uid && state.usageIds.has(uid)) { coverage.duplicateUsage++; continue; }
      if (uid) state.usageIds.add(uid);
      for (const row of rows) charge(row, u);
    }
    if (type === "session.resume") {
      for (const row of rows) row.resumes++;
      session.resumeEvents.push({ timestamp, priorAic: credits(session.nanoAic), priorInput: session.inputTokens });
    }
    if (type === "session.binary_asset") for (const row of rows) {
      row.assets++;
      row.assetBytes += d.byteLength ?? 0;
    }
    if (!agent && ["session.usage_checkpoint", "session.shutdown"].includes(type) && Number.isFinite(d.totalNanoAiu)) {
      checkpoint = d.totalNanoAiu;
    }
    if (type === "tool.execution_start") {
      const name = d.toolName ?? "unknown", args = d.arguments ?? {};
      const key = hash(JSON.stringify([agentId, name, args]));
      const commands = name === "bash" ? bashCommands(args.command) : null;
      for (const row of rows) {
        row.tools++;
        const tool = row.byTool[name] ??= { calls: 0, completed: 0, failures: 0, nonzeroShell: 0,
          elapsedMs: null, measuredResults: 0, resultTokens: null, repeatInputs: 0, repeatPairs: 0,
          repeatText: 0, repeatTextTokens: 0 };
        tool.calls++;
        if (commands) {
          tool.commands ??= Object.create(null);
          for (const [command, count] of commands) {
            const entry = tool.commands[command] ??= { mentions: 0, bashCalls: 0 };
            entry.mentions += count;
            entry.bashCalls++;
          }
        }
        if (inputs.has(key)) { row.repeatInputs++; tool.repeatInputs++; }
        if (name === "bash" && /\bfinish\.mjs\b/.test(args.command)) increment(row.signals, "finishMentions");
      }
      inputs.add(key);
      calls.set(d.toolCallId, { name, key, rows, args, timestamp });
      if (name === "send_session_message" && typeof args.message === "string") {
        if (!messages.has(args.session_id)) messages.set(args.session_id, []);
        messages.get(args.session_id).push(args.message);
      }
    }
    if (type === "tool.execution_complete") {
      const call = calls.get(d.toolCallId);
      if (!call) { coverage.unmatchedResults++; continue; }
      calls.delete(d.toolCallId);
      recordResult(call, d, timestamp, pairs, state.texts);
      if (state.children && childTools.has(call.name)) {
        const child = childSessionId(resultText(d));
        if (!child) coverage.unresolved++;
        else children.push({ id: child, label: call.args.name, prompt: call.args.kickoff?.prompt });
      }
    }
  }
  coverage.pendingTools += calls.size;
  if (typeof job.prompt === "string") {
    session.kickoffChars = job.prompt.length;
    const sha = job.prompt.match(/\b[a-f0-9]{40}\b/i)?.[0];
    if (sha && head) session.firstPromptShaMatchesHead = sha === head;
    if (labels) session.promptRevision = sha;
  }
  session.checkpointAic = credits(checkpoint);
  session.checkpointDelta = checkpoint == null || session.nanoAic == null ? null : credits(session.nanoAic - checkpoint);
  session.spanSeconds = duration(session);
  for (const agent of session.agents) {
    agent.spanSeconds = duration(agent);
    finish(agent);
  }
  for (const child of children) {
    child.repository = repository;
    child.messages = [child.prompt, ...(messages.get(child.id) ?? [])].filter(Boolean);
  }
  return { session: finish(session), children };
}

async function audit(targets, { root = stateDir(), cutoff, children = true, discover = false, labels = false } = {}) {
  const boundary = cutoff === undefined ? undefined : isoTime(cutoff);
  if (Number.isNaN(boundary)) throw new Error("invalid --cutoff: expected an ISO-8601 timestamp with timezone");
  const coverage = { missing: 0, ambiguous: 0, unresolved: 0, discovered: 0, malformed: 0, undated: 0,
    duplicateEvents: 0, duplicateUsage: 0, missingUsage: 0, pendingTools: 0, unmatchedResults: 0 };
  const state = { total: counters(), boundary, labels, children, coverage, usageIds: new Set(), texts: new Set() };
  const sessions = [], seen = new Set();
  const queue = targets.map(target => ({ dir: existsSync(file(target)) ? resolve(target) : join(root, target), parent: null }));
  let index;
  for (const job of queue) {
    if (!existsSync(file(job.dir)) && discover && job.repository) {
      index ??= await indexKickoffs(root, boundary);
      const matches = new Set(job.messages.flatMap(message => index.get(hash([job.repository, message].join("\0"))) ?? []));
      if (matches.size > 1) { coverage.ambiguous++; continue; }
      if (matches.size === 1) {
        job.dir = [...matches][0];
        coverage.discovered++;
      }
    }
    if (!existsSync(file(job.dir))) { coverage.missing++; continue; }
    const actual = realpathSync(file(job.dir));
    if (seen.has(actual)) continue;
    seen.add(actual);
    const { session, children: launched } = await inspect({ ...job, number: sessions.length + 1 }, state);
    sessions.push(session);
    for (const child of launched) queue.push({ ...child, dir: join(root, child.id), parent: session.number });
  }
  state.total.spanSeconds = duration(state.total);
  Object.assign(state.total, sessionTiming(sessions));
  return { cutoff, coverage, total: finish(state.total), sessions };
}

function quote(value) {
  const cell = typeof value === "string" ? value.replace(/^\s*[=+@-]/, "'$&") : String(value ?? "");
  return `"${cell.replaceAll('"', '""')}"`;
}

function bashInventory(total, { json, csv }) {
  const bash = total.byTool.bash;
  const rows = Object.entries(bash?.commands ?? {}).map(([command, counts]) => ({
    command, ...counts, sharePercent: 100 * counts.bashCalls / bash.calls,
  })).sort((a, b) => b.mentions - a.mentions || a.command.localeCompare(b.command));
  if (json) return JSON.stringify(rows);
  if (csv) return ["command,mentions,bashCalls,sharePercent", ...rows.map(r =>
    [quote(r.command), r.mentions, r.bashCalls, r.sharePercent].join(","))].join("\n");
  return [
    `Bash commands: ${bash?.calls ?? 0} calls (static mentions, not confirmed executions)`,
    "Mentions\tCalls\tShare\tCommand",
    ...rows.map(r => [r.mentions, r.bashCalls, `${r.sharePercent.toFixed(2)}%`, r.command].join("\t")),
  ].join("\n");
}

function inventory(total, { json, csv }) {
  const rows = Object.entries(total.byTool).map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.calls - a.calls || a.name.localeCompare(b.name));
  if (json) return JSON.stringify(rows);
  if (csv) {
    const columns = ["name", "calls", "sharePercent", "completed", "failures", "nonzeroShell", "elapsedMs",
      "measuredResults", "resultTokens", "repeatInputs", "repeatPairs", "repeatText", "repeatTextTokens"];
    return [columns.join(","), ...rows.map(row => columns.map(key => quote(row[key])).join(","))].join("\n");
  }
  return [
    `Tool inventory: ${rows.length} tools, ${total.tools} calls (including embedded agents)`,
    "Calls\tShare\tFailed\tRepeats\tMetered\tTokens\tSeconds\tTool",
    ...rows.map(r => [r.calls, `${r.sharePercent.toFixed(2)}%`, r.failures, r.repeatInputs, r.measuredResults,
      r.resultTokens ?? "?", r.elapsedMs == null ? "?" : (r.elapsedMs / 1000).toFixed(2), r.name].join("\t")),
    ...(total.byTool.bash ? [bashInventory(total, {})] : []),
  ].join("\n");
}

function render(report, options) {
  const { total, sessions, coverage } = report;
  if (options.bash) return bashInventory(total, options);
  if (options.tools) return inventory(total, options);
  if (options.json) return JSON.stringify(report);
  const rows = [["total", total]];
  for (const session of sessions) {
    rows.push([`S${session.number}`, session]);
    for (const agent of session.agents) rows.push([`S${session.number}.A${agent.number}`, agent]);
  }
  if (options.csv) {
    const columns = ["label", "parent", "start", "end", "spanSeconds", "aic", "checkpointAic", "checkpointDelta",
      "requests", "unpriced", "partialUsage", "inputTokens", "cacheReadTokens", "cacheWriteTokens", "outputTokens", "peakInput",
      "tools", "failures", "nonzeroShell", "measuredResults", "resultTokens", "repeatInputs", "repeatPairs", "repeatTextTokens", "compactions"];
    return [`scope,${columns.join(",")}`, ...rows.map(([scope, row]) =>
      [scope, ...columns.map(key => quote(row[key]))].join(","))].join("\n");
  }
  return [
    "Sessions include embedded agents (.A); do not sum agent rows. ? = unavailable.",
    "Scope\tAIC\tInput\tCache read\tOutput\tTools\tResult tokens\tModels / label",
    ...rows.map(([scope, r]) => [scope, r.aic?.toFixed(2), r.inputTokens, r.cacheReadTokens, r.outputTokens,
      r.tools, r.resultTokens, Object.keys(r.models).join(", "), r.label ?? ""].map(v => v ?? "?").join("\t")),
    `Coverage: ${sessions.length} sessions; ${total.measuredResults}/${total.tools} tool results metered; ${total.unpriced} unpriced, ${total.partialUsage} incomplete requests.`,
    `Wall span ${total.spanSeconds ?? "?"}s; summed session spans ${total.sessionSeconds ?? "?"}s, union ${total.unionSeconds ?? "?"}s (include waits).`,
    `Costs in AIC: ${JSON.stringify(total.tokenCosts)}; compactions ${total.compactions}; resumes ${total.resumes}.`,
    `Tool failures ${total.failures}; nonzero shell results ${total.nonzeroShell} (can overlap).`,
    `Repeat inputs ${total.repeatInputs}; same input and text ${total.repeatPairs}; repeated large text ${total.repeatTextTokens} reported tokens.`,
    `Signals (not verdicts): ${JSON.stringify(total.signals)}`,
    `Coverage counters: ${JSON.stringify(coverage)}`,
    inventory(total, options),
  ].join("\n");
}

async function main() {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      "state-dir": { type: "string" }, cutoff: { type: "string" }, "no-children": { type: "boolean" },
      discover: { type: "boolean" }, labels: { type: "boolean" }, json: { type: "boolean" },
      csv: { type: "boolean" }, tools: { type: "boolean" }, bash: { type: "boolean" }, help: { type: "boolean", short: "h" },
    } });
    if (values.help) console.log(usage);
    else {
      if (!positionals.length || (values.csv && values.json) || (values.tools && values.bash)) throw new Error(usage);
      const report = await audit(positionals, { root: stateDir(values["state-dir"]), cutoff: values.cutoff,
        children: !values["no-children"], discover: values.discover, labels: values.labels });
      console.log(render(report, values));
      const { missing, ambiguous, unresolved, malformed, missingUsage } = report.coverage;
      if (missing || ambiguous || unresolved || malformed || missingUsage || report.sessions.some(s =>
        s.aic == null || s.unpriced || s.partialUsage || s.checkpointDelta)) {
        console.error("Incomplete or unreconciled audit. Inspect --json coverage and session checkpoints.");
        process.exitCode = 1;
      }
    }
  } catch (error) {
    console.error(`audit: ${error.message}`);
    process.exitCode = 2;
  }
}

module.exports = { audit };
if (require.main === module) main();
