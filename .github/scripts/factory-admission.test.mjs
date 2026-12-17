import assert from "node:assert/strict";
import { test } from "node:test";
import { activeWorkCount, createGitHubReader, evaluateAdmission } from "./factory-admission.mjs";

const monday = new Date("2026-12-07T12:00:00Z");
const successfulRun = { id: 1, run_attempt: 1, status: "completed", conclusion: "success" };
const issue = (number, extra = {}) => ({
  number, labels: ["cracktro:implement"], assignees: [], created_at: "2026-12-01T00:00:00Z",
  labelPermission: "write", previousClaim: false, ...extra,
});
const pr = (number, extra = {}) => ({
  number, state: "open", head: { ref: `feature/${number}`, sha: `sha-${number}` },
  linkedIssueNumbers: [], ciRuns: [successfulRun], ...extra,
});
const snapshot = (extra = {}) => ({
  issues: [issue(1)], openPulls: [], allPulls: [], baseSha: "base",
  baseRuns: [successfulRun], activeRuns: [], ...extra,
});
const evaluate = (state, options = {}) => evaluateAdmission(state, {
  mode: "implement", phase: "start", now: monday, runId: 99, ...options,
});

test("counts reservations, assignments, and linked or fork pull requests once", () => {
  const assigned = issue(2, { labels: [], assignees: [{ login: "author" }] });
  const linked = pr(10, { head: { ref: "fork-branch", sha: "sha-10" }, linkedIssueNumbers: [1] });
  assert.equal(activeWorkCount([issue(1), assigned], [linked, pr(11)]), 3);
  assert.equal(evaluate(snapshot({ issues: [issue(1), assigned], openPulls: [linked, pr(11)] })).ready, false);
});

test("admits a labeled reservation at capacity but not an additional accessibility fix", () => {
  const state = snapshot({ issues: [issue(1), issue(2), issue(3)] });
  assert.equal(evaluate(state, { issueNumber: 1 }).ready, true);
  assert.equal(evaluate(state, { mode: "accessibility" }).ready, false);
  assert.equal(evaluate(state, { mode: "journey" }).ready, false);
  assert.equal(evaluate(snapshot({ issues: [issue(1), issue(2)] }), { mode: "journey" }).ready, true);
  assert.equal(evaluate(snapshot({ issues: [...state.issues, issue(4)] })).ready, false);
});

test("allows unrelated CI and workflow activity but blocks active cooperating producers", () => {
  for (const phase of ["start", "publish"]) {
    const options = { phase, issueNumber: 1, expectedBaseSha: "base" };
    assert.equal(evaluate(snapshot({ baseRuns: [], openPulls: [pr(2, { ciRuns: [] })],
      activeRuns: [{ id: 3, path: ".github/workflows/ci.yml", status: "in_progress" }] }), options).ready, true);
  }
  assert.equal(evaluate(snapshot({ activeRuns: [{ id: 3, path: ".github/workflows/other.yml", status: "in_progress" }] })).ready, true);
  assert.equal(evaluate(snapshot({ activeRuns: [{ id: 99, path: "current", status: "in_progress" }] })).ready, true);
  const cooperating = { id: 3, path: ".github/workflows/cracktro-factory-implement.lock.yml" };
  assert.equal(evaluate(snapshot({ activeRuns: [{ ...cooperating, status: "queued" }] })).ready, true);
  assert.equal(evaluate(snapshot({ activeRuns: [cooperating] })).ready, false);
});

test("ignores queued debug runs in the shared coding group but not running ones", () => {
  const debugRun = { id: 3, path: ".github/workflows/daily-cracktro-debug.lock.yml" };
  for (const mode of ["implement", "accessibility"]) {
    assert.equal(evaluate(snapshot({ activeRuns: [{ ...debugRun, status: "queued" }] }), { mode }).ready, true);
    assert.equal(evaluate(snapshot({ activeRuns: [{ ...debugRun, status: "in_progress" }] }), { mode }).ready, false);
  }
});

test("requires a trusted label and does not retry prior or assigned work", () => {
  assert.equal(evaluate(snapshot({ issues: [issue(1, { labelPermission: "triage" })] })).ready, false);
  assert.equal(evaluate(snapshot({ issues: [issue(1, { assignees: [{ login: "someone" }] })] })).ready, false);
  assert.equal(evaluate(snapshot({ issues: [issue(1, { previousClaim: true })] })).ready, false);
  assert.throws(() => evaluate(snapshot({ issues: [issue(1, { previousClaim: undefined })] })), /incomplete claim history/);
  assert.equal(evaluate(snapshot({ allPulls: [pr(2, { state: "closed", head: { ref: "cracktro/issue-1" } })] })).ready, false);
  assert.equal(evaluate(snapshot({ openPulls: [pr(2, { linkedIssueNumbers: [1] })] })).ready, false);
});

test("scheduled selection skips attempted or unauthorized issues without starving later work", () => {
  const state = snapshot({ issues: [
    issue(1, { previousClaim: true }),
    issue(2, { labelPermission: "triage" }),
    issue(3),
  ] });
  assert.equal(evaluate(state).issueNumber, 3);
  assert.equal(evaluate(state, { issueNumber: 1 }).ready, false);
  assert.equal(evaluate(state, { issueNumber: 2 }).ready, false);
});

test("gates new work on weekdays and rechecks the selected issue and base before publication", () => {
  assert.equal(evaluate(snapshot(), { now: new Date("2026-12-06T12:00:00Z") }).ready, false);
  assert.equal(evaluate(snapshot(), { phase: "publish", now: new Date("2026-12-06T12:00:00Z"), issueNumber: 1, expectedBaseSha: "base" }).ready, true);
  assert.equal(evaluate(snapshot(), { phase: "publish", issueNumber: 1, expectedBaseSha: "old" }).ready, false);
  assert.equal(evaluate(snapshot({ issues: [] }), { phase: "publish", issueNumber: 1 }).ready, false);
});

test("paginates metadata and fails closed on incomplete or unauthorized reads", async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(String(url));
    const parsed = new URL(url);
    if (parsed.pathname === "/repos/o/r") return { ok: true, json: async () => ({ default_branch: "main" }) };
    if (parsed.pathname === "/repos/o/r/commits/main") return { ok: true, json: async () => ({ sha: "base" }) };
    if (parsed.pathname === "/repos/o/r/issues" && parsed.searchParams.get("page") === "1") {
      return { ok: true, json: async () => Array.from({ length: 100 }, (_, i) => ({ number: i + 1, labels: [], assignees: [] })) };
    }
    if (parsed.pathname === "/repos/o/r/issues") return { ok: true, json: async () => [] };
    if (parsed.pathname === "/repos/o/r/pulls") return { ok: true, json: async () => [] };
    if (parsed.pathname.endsWith("/actions/runs")) return { ok: true, json: async () => ({ workflow_runs: [] }) };
    if (parsed.pathname.endsWith("/actions/workflows/ci.yml/runs")) {
      return { ok: true, json: async () => ({ workflow_runs: [{ ...successfulRun, head_sha: "base", event: "push" }] }) };
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  const reader = createGitHubReader({ repository: "o/r", token: "fixture", fetchImpl });
  const result = await reader.snapshot();
  assert.equal(result.issues.length, 100);
  assert.ok(calls.some(url => url.includes("/issues?state=open&per_page=100&page=2")));
  assert.ok(!calls.some(url => url.includes("/actions/workflows/ci.yml/runs")));
  const denied = createGitHubReader({ repository: "o/r", token: "fixture", fetchImpl: async () => ({ ok: false, status: 403 }) });
  await assert.rejects(denied.snapshot(), /GitHub metadata request failed \(403\)/);
});

test("admission reads capacity without requiring CI for an unrelated open PR", async () => {
  const calls = [];
  const fetchImpl = async url => {
    const parsed = new URL(url);
    const path = parsed.pathname;
    calls.push(path);
    let data;
    if (path === "/repos/o/r") data = { default_branch: "main" };
    else if (path === "/repos/o/r/commits/main") data = { sha: "base" };
    else if (path === "/repos/o/r/issues") data = [];
    else if (path === "/repos/o/r/pulls") data = [pr(2)];
    else if (path === "/repos/o/r/actions/runs") data = { workflow_runs: [
      { id: 3, path: ".github/workflows/ci.yml", status: "in_progress" },
    ] };
    else if (path === "/graphql") data = { data: { repository: { pullRequest: {
      closingIssuesReferences: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
    } } } };
    else throw new Error(`Unexpected request: ${url}`);
    return { ok: true, json: async () => data };
  };
  const reader = createGitHubReader({ repository: "o/r", token: "fixture", fetchImpl });
  const result = await reader.snapshot(undefined, { includeCandidates: false });
  for (const phase of ["start", "publish"]) {
    assert.equal(evaluate(result, { mode: "journey", phase, expectedBaseSha: "base" }).ready, true);
  }
  assert.ok(!calls.some(path => path.includes("/actions/workflows/ci.yml/")));
});

test("records an attempt once per maintainer label application, including failed runs", async () => {
  let appliedAt = "2026-12-07T10:00:00Z";
  let startedAt = "2026-12-07T10:01:00Z";
  let recordedAttempt = 1;
  let incompleteCandidates = true;
  const calls = [];
  const fetchImpl = async url => {
    const parsed = new URL(url);
    const path = parsed.pathname;
    calls.push(path);
    let data;
    if (path === "/repos/o/r") data = { default_branch: "main" };
    else if (path === "/repos/o/r/commits/main") data = { sha: "base" };
    else if (path === "/repos/o/r/issues") data = incompleteCandidates
      ? [issue(1, { created_at: undefined }), issue(2, { created_at: undefined })]
      : [issue(1)];
    else if (path === "/repos/o/r/pulls") data = [];
    else if (path === "/repos/o/r/issues/1/events") data = [{
      id: 1, event: "labeled", label: { name: "cracktro:implement" },
      actor: { login: "maintainer", type: "User" }, created_at: appliedAt,
    }];
    else if (path === "/repos/o/r/collaborators/maintainer/permission") data = { permission: "write" };
    else if (path.endsWith("/actions/workflows/ci.yml/runs")) {
      data = { workflow_runs: [{ ...successfulRun, head_sha: "base", event: "push" }] };
    } else if (path.endsWith("/actions/workflows/cracktro-factory-implement.lock.yml/runs")) {
      data = { workflow_runs: [{ id: 42, updated_at: "2026-12-07T11:00:00Z" }] };
    } else if (path.endsWith("/actions/runs/42/jobs")) {
      data = { jobs: [{ name: "Factory-claim-1", status: "completed", conclusion: "cancelled",
        run_attempt: recordedAttempt, started_at: startedAt }] };
    } else if (path.endsWith("/actions/runs")) data = { workflow_runs: [] };
    else throw new Error(`Unexpected request: ${url}`);
    return { ok: true, json: async () => data };
  };
  const reader = createGitHubReader({ repository: "o/r", token: "fixture", fetchImpl });
  const accessibility = await reader.snapshot(undefined, { runId: 99, includeCandidates: false });
  assert.equal(accessibility.issues.length, 2);
  assert.ok(!calls.includes("/repos/o/r/issues/1/events"));
  assert.ok(!calls.some(path => path.includes("cracktro-factory-implement.lock.yml")));
  incompleteCandidates = false;
  assert.equal(evaluate(await reader.snapshot(1, { runId: 99 })).ready, false);
  assert.equal(evaluate(await reader.snapshot(1, { runId: 42, runAttempt: 1 })).ready, true);
  assert.equal(evaluate(await reader.snapshot(1, { runId: 42, runAttempt: 2 })).ready, false);
  recordedAttempt = undefined;
  await assert.rejects(reader.snapshot(1, { runId: 42, runAttempt: 2 }), /Incomplete workflow-attempt history/);
  recordedAttempt = 1;
  appliedAt = "2026-12-07T10:30:00Z";
  assert.equal(evaluate(await reader.snapshot(1, { runId: 99 })).ready, true);
  startedAt = null;
  await assert.rejects(reader.snapshot(1, { runId: 99 }), /Incomplete factory claim history/);
});
