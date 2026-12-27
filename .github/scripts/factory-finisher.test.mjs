import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createFinisherReader, evaluateFinisher } from "./factory-finisher.mjs";

const now = new Date("2026-12-07T12:00:00Z");
const sha = "a".repeat(40);
const baseSha = "b".repeat(40);
const old = "2026-12-07T10:00:00Z";
const ci = { id: 10, run_attempt: 1, status: "completed", conclusion: "failure", updated_at: old };
const comment = (id, body, login = "maintainer", createdAt = old) => ({
  id, body, user: { login }, created_at: createdAt, updated_at: createdAt,
});
const state = (extra = {}) => ({
  pr: {
    number: 7, state: "open", draft: false, updated_at: old, labels: [], assignees: [],
    user: { login: "author" }, base: { ref: "main", repo: { full_name: "o/r" } },
    head: { sha, repo: { full_name: "o/r" } },
  },
  defaultBranch: "main", baseSha, commitDate: old, issueComments: [], reviewComments: [],
  reviews: [], threads: [], ciRuns: [ci], activeRuns: [], ...extra,
});
const evaluate = (snapshot, extra = {}) => evaluateFinisher(snapshot, {
  repository: "o/r", now, runId: 99, ...extra,
});

test("selects only quiet, same-repository PRs with no cooperating workflow or coding agent", () => {
  const selected = evaluate(state());
  assert.equal(selected.ready, true);
  assert.match(selected.fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(evaluate(state({ pr: { ...state().pr, draft: true } })).ready, false);
  assert.equal(evaluate(state({ pr: { ...state().pr, head: { sha, repo: { full_name: "fork/r" } } } })).ready, false);
  assert.equal(evaluate(state({ pr: { ...state().pr, assignees: [{ login: "copilot-swe-agent[bot]" }] } })).ready, false);
  assert.equal(evaluate(state({ activeRuns: [{ id: 3, path: ".github/workflows/other.yml", status: "in_progress" }] })).ready, true);
  assert.equal(evaluate(state({ activeRuns: [{ id: 3, path: ".github/workflows/cracktro-factory-implement.lock.yml" }] })).ready, false);
  assert.equal(evaluate(state({ issueComments: [comment(1, "recent", "author", "2026-12-07T11:55:00Z")] })).ready, false);
  assert.equal(evaluate(state({ issueComments: [comment(1, "@copilot please inspect")] })).ready, false);
});

test("waits for recent CI and treats missing or stale CI as unverified, not successful", () => {
  const pending = { ...ci, status: "in_progress", conclusion: null, updated_at: "2026-12-07T11:50:00Z" };
  assert.equal(evaluate(state({ ciRuns: [pending], activeRuns: [pending] })).ready, false);
  assert.equal(evaluate(state({ ciRuns: [{ ...pending, updated_at: old }] })).ready, true);
  assert.equal(evaluate(state({ ciRuns: [{ ...pending, status: "waiting", updated_at: "2026-12-07T11:55:00Z" }] })).ready, false);
  assert.equal(evaluate(state({ ciRuns: [] })).ready, true);
  assert.equal(evaluate(state({ ciRuns: [{ ...ci, conclusion: "success" }] })).ready, false);
});

test("only treats unanswered unresolved feedback from verified writers as actionable", () => {
  const thread = (permission, extra = {}) => ({
    id: "thread", isResolved: false, isOutdated: false,
    comments: { totalCount: 1, nodes: [{ body: "Please fix", author: { login: "reviewer", __typename: "User" }, permission }] },
    ...extra,
  });
  const green = [{ ...ci, conclusion: "success" }];
  assert.equal(evaluate(state({ ciRuns: green, threads: [thread("write")] })).ready, true);
  assert.equal(evaluate(state({ ciRuns: green, threads: [thread("read")] })).ready, false);
  assert.equal(evaluate(state({ ciRuns: green, threads: [thread("write", { isResolved: true })] })).ready, false);
  assert.equal(evaluate(state({ ciRuns: green, threads: [thread("write", { comments: { totalCount: 2, nodes: [] } })] })).ready, false);
  const review = { id: 4, state: "CHANGES_REQUESTED", body: "Needs a fix", submitted_at: old,
    user: { type: "User", login: "reviewer" }, permission: "write" };
  assert.equal(evaluate(state({ ciRuns: green, reviews: [review] })).ready, true);
  assert.equal(evaluate(state({ ciRuns: green, reviews: [review, { ...review, id: 5, state: "APPROVED" }] })).ready, false);
});

test("persists fingerprints, refuses duplicates, rechecks changes and stops after two handoffs", () => {
  const first = evaluate(state());
  const marker = fingerprint => `<!-- cracktro-factory-finisher:${fingerprint} -->`;
  const previous = [
    comment(1, marker(first.fingerprint), "github-actions[bot]", "2026-12-07T10:10:00Z"),
    comment(2, "Investigating", "author", "2026-12-07T10:20:00Z"),
  ];
  assert.equal(evaluate(state({ issueComments: previous })).ready, false);
  assert.equal(evaluate(state(), { expectedFingerprint: "f".repeat(64) }).ready, false);
  assert.equal(evaluate(state(), { expectedBaseSha: "c".repeat(40) }).ready, false);
  const secondState = state({ issueComments: previous, ciRuns: [{ ...ci, conclusion: "timed_out" }] });
  const second = evaluate(secondState);
  assert.equal(second.ready, true);
  const twoHandoffs = [...previous,
    comment(3, marker(second.fingerprint), "github-actions[bot]", "2026-12-07T10:30:00Z"),
    comment(4, "Checking again", "author", "2026-12-07T10:40:00Z"),
  ];
  assert.equal(evaluate(state({ issueComments: twoHandoffs, ciRuns: [] })).ready, false);
  assert.equal(evaluate(state({ issueComments: [previous[0]] })).ready, false);
});

test("finisher metadata paginates threads, verifies reviewers and fails closed on incomplete reads", async () => {
  let incomplete = false;
  let activeRuns = [];
  const calls = [];
  const pr = state().pr;
  const fetchImpl = async (url, options) => {
    const parsed = new URL(url);
    const path = parsed.pathname;
    calls.push(path);
    let data;
    if (path === "/repos/o/r") data = { default_branch: "main" };
    else if (path === "/repos/o/r/pulls/7") data = pr;
    else if (path === "/repos/o/r/commits/main") data = { sha: baseSha };
    else if (path === `/repos/o/r/commits/${sha}`) data = { commit: { committer: { date: old } } };
    else if (path === "/repos/o/r/issues/7/comments" || path === "/repos/o/r/pulls/7/comments"
        || path === "/repos/o/r/pulls/7/reviews") data = [];
    else if (path === "/repos/o/r/collaborators/reviewer/permission") data = { permission: "write" };
    else if (path.endsWith("/actions/runs")) data = { workflow_runs: activeRuns };
    else if (path.endsWith("/actions/workflows/ci.yml/runs")) {
      data = { workflow_runs: [{ ...ci, conclusion: "success", head_sha: sha, event: "pull_request",
        pull_requests: [{ number: 7 }] }] };
    } else if (path === "/graphql") {
      const { cursor } = JSON.parse(options.body).variables;
      const nodes = cursor ? [] : [{ id: "thread", isResolved: false, isOutdated: false,
        comments: { totalCount: 1, nodes: [{ body: "Please fix", author: { login: "reviewer", __typename: "User" } }] } }];
      data = { data: { repository: { pullRequest: { reviewThreads: {
        nodes, pageInfo: { hasNextPage: incomplete ? null : !cursor, endCursor: cursor ? null : "next" },
      } } } } };
    } else throw new Error(`Unexpected request: ${url}`);
    return { ok: true, json: async () => data };
  };
  const reader = createFinisherReader({ repository: "o/r", token: "fixture", fetchImpl });
  const result = await reader.select({ prNumber: 7, runId: 99, now, expectedBaseSha: baseSha });
  assert.equal(result.ready, true);
  assert.equal(calls.filter(path => path === "/graphql").length, 2);
  assert.ok(calls.includes("/repos/o/r/collaborators/reviewer/permission"));
  activeRuns = [{ id: 3, path: ".github/workflows/ci.yml", status: "in_progress" }];
  const unrelatedCi = await reader.select({
    prNumber: 7, runId: 99, now, expectedBaseSha: baseSha, expectedFingerprint: result.fingerprint,
  });
  assert.equal(unrelatedCi.ready, true);
  activeRuns = [{ id: 3, path: ".github/workflows/cracktro-factory-implement.lock.yml", status: "in_progress" }];
  const recheck = await reader.select({
    prNumber: 7, runId: 99, now, expectedBaseSha: baseSha, expectedFingerprint: result.fingerprint,
  });
  assert.deepEqual(recheck, { ready: false, reason: "Another cooperating workflow is active; PR activity cannot be reconciled." });
  incomplete = true;
  await assert.rejects(reader.select({ prNumber: 7, runId: 99, now }), /Incomplete review-thread metadata/);
});

test("compiled publication requires a successful recheck and trusted issue or PR selection", () => {
  const workflow = name => readFileSync(new URL(`../workflows/${name}.lock.yml`, import.meta.url), "utf8")
    .replaceAll("\r\n", "\n");
  const job = (text, name) => {
    const match = text.match(new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  [\\w-]+:\\n|(?![\\s\\S]))`, "m"));
    assert.ok(match, `missing ${name} job`);
    return match[1];
  };
  for (const [name, prefilter, recheck] of [
    ["cracktro-factory-implement", "factory_prefilter", "factory_recheck"],
    ["daily-cracktro-accessibility", "factory_prefilter", "factory_recheck"],
    ["daily-cracktro-inclusive-experience", "factory_prefilter", "factory_recheck"],
    ["daily-cracktro-user-journey", "factory_prefilter", "factory_recheck"],
    ["cracktro-factory-finisher", "finisher_prefilter", "finisher_recheck"],
  ]) {
    const output = job(workflow(name), "safe_outputs");
    assert.match(output, new RegExp(`- ${recheck}\\b`));
    assert.match(output, new RegExp(`needs\\.${recheck}\\.result == 'success'`));
    assert.match(output, new RegExp(`needs\\.${recheck}\\.outputs\\.run_attempt == github\\.run_attempt`));
    assert.match(job(workflow(name), recheck), /run_attempt: ["']?\$\{\{ steps\.\w+\.outputs\.run_attempt \}\}/);
    if (!name.startsWith("daily-cracktro-")) assert.match(output, new RegExp(`- ${prefilter}\\b`));
    assert.match(job(workflow(name), prefilter), /ref: \$\{\{ github\.sha \}\}/);
  }
  const finisher = workflow("cracktro-factory-finisher");
  assert.match(job(finisher, "safe_outputs"), /needs\.finisher_recheck\.outputs\.ready == 'true'/);
  assert.match(job(finisher, "finisher_recheck"), /ready: ["']?\$\{\{ steps\.selection\.outputs\.ready \}\}/);
  const implementation = workflow("cracktro-factory-implement");
  assert.match(job(implementation, "factory_claim"), /name: Factory-claim-\$\{\{ needs\.factory_prefilter\.outputs\.issue_number \}\}/);
  assert.match(job(implementation, "agent"), /- factory_claim\b/);
  assert.match(job(implementation, "safe_outputs"), /cracktro\/issue-\$\{\{ needs\.factory_prefilter\.outputs\.issue_number \}\}/);
  assert.match(job(workflow("cracktro-factory-finisher"), "safe_outputs"),
    /cracktro-factory-finisher:\$\{\{ needs\.finisher_prefilter\.outputs\.fingerprint \}\}/);
});

test("compiled reviewer can build its prompt even when the PR base predates the workflow", () => {
  const lock = readFileSync(new URL("../workflows/cracktro-factory-review.lock.yml", import.meta.url), "utf8");
  const config = JSON.parse(JSON.parse(lock.match(/^\s+GH_AW_PROMPT_CONFIG: (.+)$/m)[1]));
  assert.ok(config.items.every(item => !item.author_file));
  assert.match(lock, /GH_AW_PROMPT_CONTENT_\d+: .*# Review a ready pull request/);
});

test("compiled reviewer skips integrity denials without bypassing GitHub MCP or masking read failures", () => {
  const lock = readFileSync(new URL("../workflows/cracktro-factory-review.lock.yml", import.meta.url), "utf8");
  const policy = JSON.parse(lock.match(/^\s+GH_AW_PI_TOOL_POLICY: '(.+)'$/m)[1]);
  const prompt = JSON.parse(lock.match(/^\s+GH_AW_PROMPT_CONTENT_\d+: (".*# Review a ready pull request.*")$/m)[1]);
  assert.ok(policy.bash.includes(":*"));
  assert.equal(policy.edit, false);
  assert.match(lock, /^\s+GH_AW_GITHUB_MIN_INTEGRITY: 'approved'$/m);
  assert.match(prompt, /Do not use Bash or another tool to retrieve evidence blocked by GitHub MCP/);
  assert.match(prompt, /closed, merged, draft, or no longer at that head SHA, use `noop`/);
  assert.match(prompt, /explicitly filtered essential evidence under its integrity\s+policy, use `noop` and state that manual review is needed/);
  assert.match(prompt, /Use `report_incomplete` for genuine tool\s+failures/);
});

test("compiled factory discovery uses read-only GitHub MCP without requiring gh or the introspection server", () => {
  for (const [name, readTools] of [
    ["cracktro-factory-dreamer", ["search_issues"]],
    ["cracktro-factory-research", ["search_issues", "search_pull_requests"]],
  ]) {
    const lock = readFileSync(new URL(`../workflows/${name}.lock.yml`, import.meta.url), "utf8");
    const { mcp_servers: servers } = JSON.parse(lock.match(/^# gh-aw-manifest: (.+)$/m)[1]);
    assert.deepEqual(servers.map(server => server.name).sort(), ["github", "safeoutputs"]);
    assert.deepEqual(servers.find(server => server.name === "github").tools.sort(), readTools);
    assert.match(lock, /"GITHUB_READ_ONLY": "1"/);
    assert.match(lock, /^\s+GH_AW_GITHUB_MIN_INTEGRITY: 'approved'$/m);
    assert.match(lock, /^\s+GH_AW_GITHUB_REPOS: (['"]?)\$\{\{ github\.repository \}\}\1$/m);
  }
});

test("compiled Dreamer reads run metadata without exposing authenticated Actions tools", () => {
  const lock = readFileSync(new URL("../workflows/cracktro-factory-dreamer.lock.yml", import.meta.url), "utf8");
  assert.match(lock, /github\.event\.repository\.private == false/);
  assert.doesNotMatch(lock, /^\s+actions: read$/m);
  assert.match(lock, /https:\/\/api\.github\.com\/repos\/\$\{REPOSITORY\}\/actions\/runs\?status=completed/);
});

test("Dreamer skips integrity-filtered overlap checks without masking read failures", () => {
  const lock = readFileSync(new URL("../workflows/cracktro-factory-dreamer.lock.yml", import.meta.url), "utf8");
  const policy = JSON.parse(lock.match(/^\s+GH_AW_PI_TOOL_POLICY: '(.+)'$/m)[1]);
  const prompt = readFileSync(new URL("../workflows/cracktro-factory-dreamer.md", import.meta.url), "utf8");
  assert.match(lock, /author_file\\":\\"\.github\/workflows\/cracktro-factory-dreamer\.md/);
  assert.equal(policy.bash, false);
  assert.equal(policy.edit, false);
  assert.match(lock, /^\s+GH_AW_GITHUB_MIN_INTEGRITY: 'approved'$/m);
  assert.match(prompt, /explicitly filters overlap evidence under its integrity policy,\s+use `noop` and state that manual review is needed/);
  assert.match(prompt, /stop without creating an\s+issue or claiming the proposal is nonduplicate/);
  assert.match(prompt, /Do not retrieve filtered\s+evidence through another tool/);
  assert.match(prompt, /An empty response alone is not an integrity\s+denial/);
  assert.match(prompt, /Use `report_incomplete` for genuine tool failures or otherwise\s+unavailable overlap evidence/);
});

function memoryBranches(lock) {
  return [...lock.matchAll(/^\s+BRANCH_NAME: (.+)$/gm)].map(([, value]) =>
    value.startsWith('"') ? JSON.parse(value) : value);
}

test("compiled accessibility publication permits scanner fixes and persists memory to a namespaced branch", () => {
  const lock = readFileSync(new URL("../workflows/daily-cracktro-accessibility.lock.yml", import.meta.url), "utf8");
  const config = JSON.parse(JSON.parse(lock.match(/^\s+GH_AW_SAFE_OUTPUTS_HANDLER_CONFIG: (.+)$/m)[1]));
  const paths = config.create_pull_request.allowed_files;
  assert.ok(paths.includes("skills/cracktro/a11y/scan.js"));
  assert.ok(paths.includes("skills/cracktro/a11y/scan.test.mjs"));
  assert.ok(!paths.some(path => path.startsWith(".github/") || path.startsWith("_site/")));
  const branches = memoryBranches(lock);
  assert.equal(branches.length, 2);
  assert.equal(branches[0], branches[1]);
  assert.match(branches[0], /^memory\/[^/]+$/);
});

test("compiled inclusive-experience publication keeps patches within the skill and uses its own memory branch", () => {
  const lock = readFileSync(new URL("../workflows/daily-cracktro-inclusive-experience.lock.yml", import.meta.url), "utf8");
  const config = JSON.parse(JSON.parse(lock.match(/^\s+GH_AW_SAFE_OUTPUTS_HANDLER_CONFIG: (.+)$/m)[1]));
  const pr = config.create_pull_request;
  assert.equal(pr.max, 1);
  // fixes land in the owning module with its nearest test and guide, e.g. repotown/ and repotown.md
  assert.deepEqual(pr.allowed_files, ["skills/cracktro/**"]);
  assert.match(lock, /factory-admission\.mjs accessibility start/);
  const branches = memoryBranches(lock);
  assert.deepEqual([...new Set(branches)], ["memory/cracktro-inclusive"]);
});

test("compiled JavaScript security publication permits source, tests and the guides they document", () => {
  const lock = readFileSync(new URL("../workflows/daily-cracktro-js-security.lock.yml", import.meta.url), "utf8");
  const config = JSON.parse(JSON.parse(lock.match(/^\s+GH_AW_SAFE_OUTPUTS_HANDLER_CONFIG: (.+)$/m)[1]));
  const paths = config.create_pull_request.allowed_files;
  for (const glob of ["skills/cracktro/*.md", "skills/cracktro/**/*.md", "skills/cracktro/**/*.js", "skills/cracktro/**/*.mjs"]) {
    assert.ok(paths.includes(glob), glob);
  }
  assert.ok(paths.every(path => path.startsWith("skills/cracktro/")));
});

test("compiled user-journey publication keeps patches in reusable source and its own memory branch", () => {
  const lock = readFileSync(new URL("../workflows/daily-cracktro-user-journey.lock.yml", import.meta.url), "utf8");
  const config = JSON.parse(JSON.parse(lock.match(/^\s+GH_AW_SAFE_OUTPUTS_HANDLER_CONFIG: (.+)$/m)[1]));
  assert.equal(config.create_pull_request.max, 1);
  assert.deepEqual(config.create_pull_request.allowed_files, ["skills/cracktro/**"]);
  assert.equal(config.create_issue.max, 1);
  assert.match(lock, /factory-admission\.mjs journey start/);
  assert.match(lock, /factory-admission\.mjs journey publish/);
  const branches = memoryBranches(lock);
  assert.deepEqual([...new Set(branches)], ["memory/cracktro-user-journey"]);
});
