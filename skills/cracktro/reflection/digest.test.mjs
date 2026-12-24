import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collect, findLeaks, main, redact, render, sensitiveTerms } from "./digest.mjs";

const ROOT = "11111111-1111-4111-8111-111111111111";
const CHILD = "22222222-2222-4222-8222-222222222222";

function writeSession(state, id, events) {
  mkdirSync(join(state, id, "checkpoints"), { recursive: true });
  writeFileSync(join(state, id, "events.jsonl"), events.map(event => JSON.stringify(event)).join("\n") + "\n{partial");
}

const start = (toolCallId, toolName, args) => ({ type: "tool.execution_start", data: { toolCallId, toolName, arguments: args } });
const done = (toolCallId, data) => ({ type: "tool.execution_complete", data: { toolCallId, success: true, ...data } });

function fixture() {
  const state = mkdtempSync(join(tmpdir(), "cracktro-reflection-"));
  writeSession(state, ROOT, [
    { type: "session.start", data: { startTime: "t0", context: { repository: "acme/widgetry", branch: "acme/deck-branch", cwd: "/work/acme-widgetry" } } },
    { type: "user.message", data: { content: "create a deck" } },
    { type: "user.message", data: { content: "<system_notification>ignored</system_notification>" } },
    start("c1", "create_session", { name: "Research", kickoff: { prompt: "You are the researcher" } }),
    done("c1", { result: { content: `Created session "Research" (id: ${CHILD}) in project "widgetry".` } }),
    start("t1", "task", { name: "prod-gizmo-lab", prompt: "Produce deck/gizmo-lab.js; commit with git -c user.name=\"Ada Example\" -c user.email=\"ada@example.com\" commit" }),
    done("t1", { result: { content: "started in background" } }),
    { type: "subagent.completed", data: { toolCallId: "t1", agentDisplayName: "prod-gizmo-lab", totalToolCalls: 7, durationMs: 4000 } },
    start("s1", "bash", { command: "node .agents/skills/cracktro/story/check.mjs --help" }),
    done("s1", { shellExecution: { exitCode: 1 }, result: { content: "error: ENOENT: no such file or directory, stat '/work/acme-widgetry/--help'\nall good line" } }),
    start("s0", "bash", { command: "node .agents/skills/cracktro/story/check.mjs --help" }),
    done("s0", { shellExecution: { exitCode: 1 }, result: { content: "error: ENOENT: no such file or directory, stat '/work/other/--help'" } }),
    start("r1", "rename_branch", { name: "widget-talk" }),
    done("r1", { result: { content: 'Branch renamed to "acme/widget-talk".' } }),
    start("i1", "bash", { command: "gh issue create -R githubnext/cracktro --body-file x.md" }),
    done("i1", { shellExecution: { exitCode: 0 }, result: { content: "https://github.com/githubnext/cracktro/issues/999" } }),
    start("s2", "bash", { command: "cat .agents/skills/cracktro/slides.md" }),
    done("s2", { shellExecution: { exitCode: 0 }, result: { content: "warning: this is documentation text\nrelease: vX.Y.Z\nmetadata:\n    github-ref: refs/tags/v0.2.4" } }),
    start("v1", "view", { path: "/work/acme-widgetry/.agents/skills/cracktro/child-sessions.md" }),
    done("v1", { result: { content: "…" } }),
    start("f1", "invoke_canvas_action", { actionName: "evaluate_javascript" }),
    { type: "tool.execution_complete", data: { toolCallId: "f1", success: false, error: { message: "undefined is not an object (evaluating 'slides[n].group')" } } },
  ]);
  writeFileSync(join(state, ROOT, "checkpoints", "index.md"), "| # | Title | File |\n|---|---|---|\n| 1 | Deck setup | 001.md |\n");
  writeSession(state, CHILD, [
    { type: "session.start", data: { context: { repository: "acme/widgetry", cwd: "/work/acme-child" } } },
    { type: "user.message", data: { content: "Blocked: the sandbox denies reading /work/acme-widgetry/.cracktro-work/kickoffs/context-1.md" } },
  ]);
  return state;
}

test("collects a session tree into Cracktro reflection evidence", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const [root, child] = collect([ROOT], { root: state });

  assert.equal(child.id, CHILD);
  assert.equal(child.parent, ROOT);
  assert.match(child.userMessages[0].text, /^Blocked: the sandbox denies/);
  assert.deepEqual(root.userMessages.map(message => message.text), ["create a deck"]);
  assert.deepEqual(root.checkpoints, ["Deck setup"]);
  assert.deepEqual(root.skillFiles, ["cracktro/child-sessions.md"]);
  assert.deepEqual(root.skillVersions, ["v0.2.4"]);
  assert.match(root.failedTools[0].error, /slides\[n\]\.group/);
  assert.equal(root.shellFailures[0].exitCode, 1);
  assert.equal(root.shellFailures[0].toolCallId, "s1");
  assert.deepEqual(root.warnings, ["×2 error: ENOENT: no such file or directory, stat '…/--help'"],
    "only output from executed Cracktro scripts, not docs printed with cat, counted without paths");
  assert.deepEqual(root.issues, ["https://github.com/githubnext/cracktro/issues/999"]);
  assert.deepEqual(root.subagents, [{ name: "prod-gizmo-lab", toolCalls: 7, durationMs: 4000, prompt: root.subagents[0].prompt }],
    "a background task and its completion are one subagent");

  assert.equal(collect([ROOT], { root: state, children: false }).length, 1);
  const missing = collect(["33333333-3333-4333-8333-333333333333"], { root: state });
  assert.equal(missing[0].missing, true);
  assert.match(render(missing), /Not available in the local session state/);
});

test("reports bounded Fusion phases separately, in chronological order and redacted", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const phase = (timestamp, phaseKind, role, content, verdict = null) => ({
    type: "assistant.fusion_phase_completed", timestamp, data: { phaseKind, role, content, verdict },
  });
  writeSession(state, CHILD, [
    phase("2026-12-21T01:03:00Z", "repair", "repairer", "fixed acme/widgetry"),
    phase("2026-12-21T01:01:00Z", "solver", "primary", `built acme/widgetry ${"x".repeat(700)}`),
    phase("2026-12-21T01:02:00Z", "judge", "reviewer", "reviewed acme/widgetry", "reject"),
  ]);
  const sessions = collect([ROOT], { root: state });
  const child = sessions[1];
  assert.deepEqual(child.fusionPhases.map(({ phaseKind, role, verdict }) => [phaseKind, role, verdict]), [
    ["solver", "primary", null], ["judge", "reviewer", "reject"], ["repair", "repairer", null],
  ]);
  assert.equal(child.fusionPhases[0].content.length, 600);
  assert.deepEqual(child.children, []);
  assert.deepEqual(child.subagents, []);
  const text = render(sessions);
  assert.match(text, /Fusion phase summaries \(3\)/);
  assert.match(text, /judge.*reviewer.*reject.*reviewed/);
  assert.doesNotMatch(redact(text + JSON.stringify(child.fusionPhases), sensitiveTerms(sessions)), /acme|widgetry/);
  assert.doesNotMatch(render([sessions[0]]), /Fusion phase summaries/);
  const stdout = { text: "", write(c) { this.text += c; } };
  assert.equal(main([ROOT, "--state-dir", state, "--json", "--redact"], { stdout }), 0);
  const json = JSON.parse(stdout.text);
  assert.deepEqual(json[1].fusionPhases.map(phase => phase.phaseKind), ["solver", "judge", "repair"]);
  assert.equal(json[1].fusionPhases[1].verdict, "reject");
  assert.doesNotMatch(stdout.text, /acme|widgetry/);
});

test("cut-off filters each session before child discovery and marks undated evidence", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const lateChild = "33333333-3333-4333-8333-333333333333";
  const at = (timestamp, event) => ({ ...event, timestamp });
  const before = "2026-12-21T01:49:59Z";
  const cutoff = "2026-12-21T01:50:00Z";
  const after = "2026-12-21T01:50:01Z";
  writeSession(state, ROOT, [
    at(before, { type: "session.start", data: { context: { repository: "acme/widgetry" } } }),
    at(before, start("early", "create_session", {})),
    at(cutoff, done("early", { result: { content: `id: ${CHILD}` } })),
    at(before, start("late", "create_session", {})),
    at(after, done("late", { result: { content: `id: ${lateChild}` } })),
    at(cutoff, { type: "user.message", data: { content: "at boundary" } }),
    at(after, { type: "user.message", data: { content: "after boundary" } }),
    { type: "user.message", data: { content: "unknown time" } },
    at(after, { type: "user.message", data: { content: "deck/secret-slide.js" } }),
  ]);
  writeSession(state, CHILD, [
    at(before, { type: "user.message", data: { content: "child before" } }),
    at(cutoff, { type: "user.message", data: { content: "child boundary" } }),
    at(after, { type: "user.message", data: { content: "child after" } }),
  ]);
  writeSession(state, lateChild, [at(after, { type: "user.message", data: { content: "deck/late-slide.js" } })]);
  const sessions = collect([ROOT], { root: state, cutoff });
  assert.deepEqual(sessions.map(session => session.id), [ROOT, CHILD]);
  assert.deepEqual(sessions[0].userMessages.map(m => m.text), ["at boundary"]);
  assert.deepEqual(sessions[1].userMessages.map(m => m.text), ["child before", "child boundary"]);
  assert.deepEqual(sessions[0].undated, { events: 1, checkpoints: 1 });
  assert.deepEqual(sessions[0].checkpoints, []);
  for (const equivalent of ["2026-12-21T02:50:00+01:00", "2026-12-21T01:50Z",
    "20261221T015000Z", "2026-12-21T02:50+01", "2026-12-21T01:49:59.999Z"]) {
    const bounded = collect([ROOT], { root: state, cutoff: equivalent });
    assert.deepEqual(bounded.map(s => s.id), equivalent.endsWith(".999Z") ? [ROOT] : [ROOT, CHILD]);
  }
  assert.deepEqual(collect([ROOT], { root: state }).map(s => s.id), [ROOT, CHILD, lateChild]);
  assert.match(render(sessions), /Undated material excluded: 1 event\(s\), 1 checkpoint\(s\)/);
  assert.doesNotMatch(render(sessions), /after boundary|unknown time|Deck setup/);

  const io = () => ({ stdout: { text: "", write(c) { this.text += c; } }, stderr: { text: "", write(c) { this.text += c; } } });
  let streams = io();
  assert.equal(main([ROOT, "--state-dir", state, "--cutoff", cutoff, "--json", "--redact"], streams), 0);
  assert.doesNotMatch(streams.stdout.text, /after boundary|secret-slide|late-slide/);
  const draft = join(state, "issue.md");
  writeFileSync(draft, "secret-slide and late-slide");
  streams = io();
  assert.equal(main(["--leaks", draft, ROOT, "--state-dir", state, "--cutoff", cutoff], streams), 1);
  assert.match(streams.stderr.text, /secret-slide/);
  assert.match(streams.stderr.text, /late-slide/);
  for (const invalid of ["nonsense", "2026-02-30T01:00:00Z", "2026-12-21", "2026-12-21T01:50:00"]) {
    streams = io();
    assert.equal(main([ROOT, "--state-dir", state, "--cutoff", invalid], streams), 2);
    assert.match(streams.stderr.text, /invalid.*cutoff/i);
  }
});

test("help probes do not turn stale-rank guidance into warnings or hide command errors", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  writeSession(state, CHILD, [
    start("probe", "bash", { command: "node skills/cracktro/story/rank.mjs --help; head story-rank-procedure.md" }),
    done("probe", { result: { content: "error: unsupported option\n- A remake makes the Rank stale." } }),
    start("check", "bash", { command: "node scaffold.mjs --version && node story/check.mjs" }),
    done("check", { result: { content: "#cue: stale Rank" } }),
  ]);
  const [session] = collect([CHILD], { root: state });
  assert.deepEqual(session.warnings, ["error: unsupported option", "#cue: stale Rank"]);
});

test("indexes successful and failed helper calls without publishing their source in the index", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  writeSession(state, CHILD, [
    start("file", "create", { path: "/tmp/private-helper.py", file_text: "private source" }),
    done("file", {}),
    start("patch", "apply_patch", { input: "*** Begin Patch\n*** Add File: scratch.mjs\n+private source\n*** End Patch" }),
    start("write", "bash", { command: "cat > '$TMPDIR/helper.sh' <<'END'\nprivate source\nEND" }),
    start("rewrite", "edit", { path: "scratch.mjs" }),
    start("doc", "edit", { path: "slides.md" }),
    start("stock", "bash", { command: "node skills/cracktro/verify/slide.mjs title --json > report.json" }),
    start("inline", "bash", { command: "python3 -c 'private source'" }),
    done("inline", { shellExecution: { exitCode: 0 } }),
    start("stdin", "bash", { command: "node --input-type=module - <<'JS'\nprivate source\nJS" }),
    start("filter", "bash", { command: "node verify/slide.mjs title --json | jq .ok" }),
    done("filter", { shellExecution: { exitCode: 1 } }),
  ]);
  const sessions = collect([ROOT], { root: state });
  const calls = sessions[1].scriptCandidates;
  assert.deepEqual(calls.map(c => [c.toolCallId, c.form]), [
    ["file", "file edit"], ["patch", "file edit"], ["write", "file edit"], ["rewrite", "file edit"],
    ["inline", "inline"], ["stdin", "heredoc"], ["filter", "pipeline"],
  ]);
  const report = render(sessions);
  assert.match(report, /file edit: 4 call\(s\); sample ids: file, patch, write\n/);
  assert.match(report, /pipeline: 1 call\(s\); sample ids: filter/);
  assert.doesNotMatch(report + JSON.stringify(calls), /private source|private-helper|scratch\.mjs/);
});

test("Rig launch leads include successful stdin and file runs without exposing program inputs", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  writeSession(state, CHILD, [
    start("stdin", "bash", { command: 'node "$rig/run.ts" --server <private.ts' }),
    done("stdin", { shellExecution: { exitCode: 0 } }),
    start("file", "bash", { command: "printf '{}' | node node_modules/rig/run.ts private.ts --server" }),
    start("guarded", "bash", { command: "node --import ./readonly.mjs node_modules/rig/run.ts rig/review.ts --server" }),
    start("tool", "run_rig", { program: "private source" }),
    start("other", "bash", { command: "node other/run.ts" }),
  ]);
  const sessions = collect([CHILD], { root: state });
  assert.deepEqual(sessions[0].scriptCandidates.map(c => [c.toolCallId, c.form]), [
    ["stdin", "Rig launch"], ["file", "Rig launch"], ["guarded", "Rig launch"], ["tool", "Rig launch"],
  ]);
  assert.doesNotMatch(render(sessions), /private/);
});

test("redacts and detects identifying terms from the session", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const sessions = collect([ROOT], { root: state });
  const terms = sensitiveTerms(sessions);
  const text = render(sessions);
  const clean = redact(text, terms);

  for (const leaked of ["acme", "widgetry", "deck-branch", "/work/acme-widgetry", "Ada Example", "ada@example.com", "gizmo-lab", ROOT]) {
    assert.ok(text.includes(leaked), `fixture contains ${leaked}`);
    assert.ok(!clean.includes(leaked), `redacted ${leaked}`);
  }
  assert.ok(clean.includes("cracktro/child-sessions.md"), "Cracktro's own names stay");
  assert.deepEqual(findLeaks(clean, terms), []);
  assert.deepEqual(findLeaks("Seen in <repo> at /Users/someone/x, ~/.copilot/session-state/x and ~/.claude/projects/x", terms),
    ["<path>: /Users/someone", "<path>: ~/.copilot/session-state/x", "<path>: ~/.claude/projects/x"]);
  assert.ok(findLeaks("the widgetry deck", terms).includes("<repo>: widgetry"));
  assert.ok(findLeaks("pushed acme/widget-talk", terms).includes("<branch>: acme/widget-talk"), "renamed branches are identifying");
  assert.deepEqual(findLeaks("the widgetry deck", sensitiveTerms(sessions, ["widgetry"])), []);
});

test("discovers compact host session IDs without redacting part of a commit SHA", t => {
  const id = "0123456789abcdef0123456789abcdef";
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  writeSession(state, CHILD, [
    start("c2", "create_session", {}),
    done("c2", { result: { content: `Created session (id: ${id})` } }),
  ]);
  writeSession(state, id, []);
  const sessions = collect([ROOT], { root: state });
  assert.deepEqual(sessions.map(session => session.id), [ROOT, CHILD, id]);
  const sha = `${id}12345678`;
  const text = `Session ${id} at ${sha}`;
  assert.equal(redact(text, []), `Session <id> at ${sha}`);
  assert.deepEqual(findLeaks(text, []), [`<id>: ${id}`]);
});

test("the CLI prints usage, rejects unknown options and gates drafts on leaks", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const io = () => {
    const out = { text: "", write(chunk) { this.text += chunk; } };
    const err = { text: "", write(chunk) { this.text += chunk; } };
    return { stdout: out, stderr: err };
  };

  let streams = io();
  assert.equal(main(["--help"], streams), 0);
  assert.match(streams.stdout.text, /^Usage:/);
  streams = io();
  assert.equal(main(["--bogus"], streams), 2);
  assert.match(streams.stderr.text, /^error: .*--bogus/);

  const draft = join(state, "issue.md");
  writeFileSync(draft, "Reflection on a deck for acme/widgetry");
  streams = io();
  assert.equal(main(["--leaks", draft, ROOT, "--state-dir", state], streams), 1);
  assert.match(streams.stderr.text, /<owner>\/<repo>: acme\/widgetry/);
  writeFileSync(draft, "Reflection on a deck for <repo>");
  streams = io();
  assert.equal(main(["--leaks", draft, ROOT, "--state-dir", state], streams), 0);

  streams = io();
  assert.equal(main([ROOT, "--state-dir", state, "--redact"], streams), 0);
  assert.doesNotMatch(streams.stdout.text, /widgetry|acme/);
  assert.match(streams.stdout.text, /## S2 <id> \(child of S1\)/);
});

test("the CLI runs when reached through a symlinked path", t => {
  const state = fixture();
  t.after(() => rmSync(state, { recursive: true, force: true }));
  const link = join(state, "digest-link.mjs");
  symlinkSync(fileURLToPath(new URL("./digest.mjs", import.meta.url)), link);
  const run = spawnSync(process.execPath, [link, "--help"], { encoding: "utf8" });
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^Usage:/);
});

test("the leak check works from a consuming checkout without Copilot session logs", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-reflection-checkout-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  git("init", "-q", "-b", "talk-branch");
  git("config", "user.name", "Grace Sample");
  git("config", "user.email", "grace@example.org");
  git("remote", "add", "origin", "https://github.com/hopper/compilers.git");
  mkdirSync(join(dir, ".github"));
  writeFileSync(join(dir, ".github", "cracktro.md"), "---\ndeck: talk\nslides: talk/slides.md\n---\n");
  mkdirSync(join(dir, "talk"));
  writeFileSync(join(dir, "talk", "slides.md"), "### Nanoseconds {#wire-length}\n### Title {#title}\n");

  const draft = join(dir, "issue.md");
  const io = () => ({ stdout: { text: "", write(c) { this.text += c; } }, stderr: { text: "", write(c) { this.text += c; } } });
  writeFileSync(draft, "Seen in hopper/compilers on talk-branch by Grace Sample (grace@example.org), slide wire-length, title slide.");
  let streams = io();
  assert.equal(main(["--leaks", draft, "--checkout", dir], streams), 1);
  for (const leak of ["<owner>/<repo>: hopper/compilers", "<branch>: talk-branch", "<person>: Grace Sample", "<email>: grace@example.org", "<slide>: wire-length"]) {
    assert.ok(streams.stderr.text.includes(leak), leak);
  }
  assert.ok(!streams.stderr.text.includes("<slide>: title"), "generic slide ids are not identifying");

  writeFileSync(draft, "Seen in <repo> on <branch>; a <slide> and the title slide.");
  streams = io();
  assert.equal(main(["--leaks", draft, "--checkout", dir], streams), 0);
  streams = io();
  assert.equal(main(["--leaks", draft], streams), 2, "leaks mode needs a session or a checkout");
});
