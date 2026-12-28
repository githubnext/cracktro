import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { audit } from "./audit.mjs";
import { bashCommands } from "./bash-commands.mjs";

const script = fileURLToPath(new URL("./audit.mjs", import.meta.url));
const app = "11111111-1111-4111-8111-111111111111";
const local = "22222222222222222222222222222222";
const event = (second, type, data, agentId) => ({
  timestamp: `2026-12-22T01:00:${String(second).padStart(2, "0")}Z`, type, data, agentId,
});
const request = (id, nano) => ({
  accounting: { usageId: id }, model: "small", reasoningEffort: "low",
  inputTokens: 100, cacheReadTokens: 80, cacheWriteTokens: 15, outputTokens: 4,
  copilotUsage: { totalNanoAiu: nano, tokenDetails: [
    { tokenType: "cache_read", tokenCount: 80, costPerBatch: 1e9, batchSize: 1000 },
  ] },
});
const launch = [
  event(1, "tool.execution_start", { toolName: "create_session", toolCallId: "c",
    arguments: { name: "private title", kickoff: { prompt: "private kickoff" } } }),
  event(2, "tool.execution_complete", { toolCallId: "c", result: { content: `Created session (id: ${app})` } }),
];

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "cracktro-audit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(id, events, repository = "private/repo") {
    mkdirSync(join(root, id), { recursive: true });
    const start = event(0, "session.start", { context: { repository } });
    writeFileSync(join(root, id, "events.jsonl"), [start, ...events].map(e => JSON.stringify(e)).join("\n"));
  }
  return { root, write };
}

test("reconciles charges once, including nested agents and compaction, before a resume", async t => {
  const { root, write } = fixture(t);
  const usage = event(3, "session.usage_record", { usage: request("a", 1e9) }, "review");
  write("parent", [
    ...launch, event(2, "subagent.started", { agentDescription: "private reviewer" }, "review"),
    usage, usage, event(4, "session.usage_checkpoint", { totalNanoAiu: 1e9 }),
    event(5, "session.compaction_complete", { compactionTokensUsed: request("b", 5e8), preCompactionTokens: 90, postCompactionTokens: 30 }),
    event(6, "session.usage_checkpoint", { totalNanoAiu: 1.5e9 }),
    event(7, "session.resume", {}), event(8, "session.usage_record", { usage: request("resumed", 3e9) }),
  ]);
  write(app, [event(5, "session.usage_record", { usage: request("child", 2e9) })]);
  const report = await audit(["parent", "parent"], { root, cutoff: "2026-12-22T01:00:06Z" });
  assert.equal(report.total.aic, 3.5);
  assert.equal(report.total.inputTokens, 300);
  assert.equal(report.total.cacheReadTokens, 240);
  assert.equal(report.total.tokenCosts.cache_read, 0.24);
  assert.equal(report.total.models.small.requests, 3);
  assert.equal(report.total.peakInput, 100);
  assert.equal(report.sessions[0].agents[0].aic, 1);
  assert.equal(report.sessions[0].checkpointDelta, 0);
  assert.equal(report.coverage.duplicateUsage, 1);
  assert.equal(report.total.spanSeconds, 6);
  assert.equal(report.total.sessionSeconds, 11);
  assert.equal(report.total.unionSeconds, 6);
  assert.doesNotMatch(JSON.stringify(report), /private|11111111/);
  const resumed = await audit(["parent"], { root, children: false });
  assert.equal(resumed.sessions[0].resumeEvents[0].priorAic, 1.5);
  assert.equal(resumed.sessions[0].checkpointDelta, 3);
  await assert.rejects(audit(["parent"], { root, cutoff: "yesterday" }), /invalid --cutoff/);
});

test("remote discovery requires an exact, unambiguous kickoff or retry and honors cutoff", async t => {
  const { root, write } = fixture(t);
  write("parent", [...launch, event(4, "tool.execution_start", { toolName: "send_session_message",
    toolCallId: "retry", arguments: { session_id: app, message: "second attempt" } })]);
  const child = [event(3, "user.message", { content: "second attempt" })];
  write(local, child);
  write("3".repeat(32), child, "other/repo");
  assert.equal((await audit(["parent"], { root })).coverage.missing, 1);
  const opts = { root, discover: true };
  assert.equal((await audit(["parent"], { ...opts, cutoff: "2026-12-22T01:00:03Z" })).coverage.missing, 1);
  const report = await audit(["parent"], opts);
  assert.equal(report.coverage.discovered, 1);
  assert.equal(report.sessions[1].parent, 1);
  assert.equal(report.sessions[1].aic, null);
  write("4".repeat(32), child);
  const ambiguous = await audit(["parent"], opts);
  assert.equal(ambiguous.coverage.ambiguous, 1);
  assert.equal(ambiguous.sessions.length, 1);
});

test("counts repeated arguments separately from unchanged output and nonzero shell exits", async t => {
  const { root, write } = fixture(t);
  const calls = ["a", "a", "b"].flatMap((letter, i) => [
    event(i * 2, "tool.execution_start", { toolCallId: i, toolName: "bash", arguments: { command: "private command" } }),
    event(i * 2 + 1, "tool.execution_complete", { toolCallId: i, success: true,
      result: { content: `${letter.repeat(550)} Playwright is not available\n<shellId: 1 completed with exit code 1>` },
      toolTelemetry: { metrics: i === 2 ? {} : { result_token_count: 71 } } }),
  ]);
  write("session", [...calls, event(7, "session.usage_record", { usage: request("unique", 1e9) })]);
  const run = spawnSync(process.execPath, [script, "session", "--state-dir", root, "--json"], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.doesNotMatch(run.stdout, /private|Playwright is not available/);
  const { total } = JSON.parse(run.stdout);
  assert.equal(total.repeatInputs, 2);
  assert.equal(total.repeatPairs, 1);
  assert.equal(total.byTool.bash.repeatTextTokens, 71);
  assert.equal(total.byTool.bash.repeatInputs, 2);
  assert.equal(total.byTool.bash.repeatPairs, 1);
  assert.equal(total.byTool.bash.nonzeroShell, 3);
  assert.equal(total.measuredResults, 2);
  assert.equal(total.resultTokens, 142);
  assert.equal(total.failures, 0);
  assert.equal(total.nonzeroShell, 3);
  assert.equal(total.signals.missingPlaywright, 3);
});

test("Bash inventory distinguishes command mentions from calls without exposing arguments", t => {
  const { root, write } = fixture(t);
  const shell = (id, command, agent) => event(3, "tool.execution_start",
    { toolName: "bash", toolCallId: id, arguments: { command } }, agent);
  write("parent", [...launch,
    shell("a", `cd '/private folder' && git -C . status --short; git status | head -2`),
    shell("b", `env X=private node "$SKILL_DIR/story/rank.mjs" signals --url private && git diff`, "review"),
    event(4, "session.usage_record", { usage: request("parent", 1e9) })]);
  write(app, [shell("c", "git status && node ../../card/finish.mjs private"),
    event(4, "session.usage_record", { usage: request("child", 1e9) })]);
  const run = spawnSync(process.execPath, [script, "parent", "--state-dir", root, "--bash", "--json"], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.doesNotMatch(run.stdout, /private|SKILL_DIR/);
  const rows = JSON.parse(run.stdout);
  assert.deepEqual(rows[0], { command: "git status", mentions: 3, bashCalls: 2, sharePercent: 200 / 3 });
  assert.deepEqual(rows.slice(1).map(r => r.command), ["cd", "git diff", "head", "node card/finish.mjs", "node story/rank.mjs signals"]);
});

test("Bash aggregation ignores quoted text, comments, redirects and heredoc bodies", () => {
  const command = `echo 'git status && gh pr edit' 2>&1 # git status
python3 - <<'PY' | sort
git status; node story/rank.mjs signals
PY
git -c user.name=private commit -m "git diff; git status"
node --test \\
  private.test.mjs && gh pr view 2`;
  assert.deepEqual(Object.fromEntries(bashCommands(command)), {
    echo: 1, python3: 1, sort: 1, "git commit": 1, "node --test": 1, "gh pr view": 1,
  });
  assert.deepEqual([...bashCommands("./private-helper --private")], [["other", 1]]);
});

test("inventory ranks every tool across sessions and embedded agents without double counting", t => {
  const { root, write } = fixture(t);
  const start = (id, toolName, agent) => event(3, "tool.execution_start", { toolCallId: id, toolName }, agent);
  write("parent", [...launch, start("a", "view", "review"), start("b", "bash"),
    event(4, "tool.execution_complete", { toolCallId: "a", success: false,
      toolTelemetry: { metrics: { result_token_count: 0 } } }, "review"),
    event(5, "session.usage_record", { usage: request("parent", 1e9) })]);
  write(app, [start("c", "view"), event(4, "session.usage_record", { usage: request("child", 1e9) })]);
  const run = (...args) => {
    const result = spawnSync(process.execPath, [script, "parent", "--state-dir", root, ...args], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const rows = JSON.parse(run("--tools", "--json"));
  assert.deepEqual(rows.map(r => [r.name, r.calls, r.sharePercent, r.resultTokens]),
    [["view", 2, 50, 0], ["bash", 1, 25, null], ["create_session", 1, 25, null]]);
  assert.equal(rows[0].failures, 1);
  assert.equal(rows[0].completed, 1);
  assert.equal(rows[0].measuredResults, 1);
  assert.match(run(), /Tool inventory: 3 tools, 4 calls.*\nCalls.*\n2\t50\.00%.*\tview\n/);
  assert.match(run("--tools", "--csv"), /^name,calls,sharePercent,.*\n"view","2","50",/);
});

test("CLI reports missing, partial and unpriced evidence instead of inventing a charge", t => {
  const { root, write } = fixture(t);
  write("parent", [...launch, event(3, "session.usage_record", { usage: { inputTokens: 10, aiCreditsStatus: "partial" } }),
    event(4, "session.shutdown", { totalNanoAiu: 5e9 })]);
  const run = spawnSync(process.execPath, [script, "parent", "--state-dir", root, "--json"], { encoding: "utf8" });
  assert.equal(run.status, 1);
  const report = JSON.parse(run.stdout);
  assert.equal(report.total.aic, null);
  assert.equal(report.total.unpriced, 1);
  assert.equal(report.total.partialUsage, 1);
  assert.equal(report.sessions[0].checkpointAic, 5);
  assert.equal(report.coverage.missing, 1);
});

test("CSV separates embedded rows and protects private task names by default", t => {
  const { root, write } = fixture(t);
  write("parent", [
    event(1, "subagent.started", { agentDescription: "=private,task" }, "a"),
    event(2, "session.usage_record", { usage: request("x", 1e9) }, "a"),
  ]);
  const csv = (...args) => spawnSync(process.execPath, [script, "parent", "--state-dir", root, "--csv", ...args],
    { encoding: "utf8" }).stdout;
  const output = csv();
  assert.doesNotMatch(output, /private/);
  assert.deepEqual(output.trim().split("\n").map(line => line.split(",")[0]), ["scope", "total", "S1", "S1.A1"]);
  assert.match(csv("--labels"), /S1\.A1,"'=private,task"/);
});
