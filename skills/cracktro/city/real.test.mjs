import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { test } from "node:test";
import { CITY_PREFIX, checksOf, createRealCity, labelsIn, planAction, toCityData } from "./real.mjs";

const require = createRequire(import.meta.url);
const C = require("../engine/city.js");
const { live, readToken } = require("../engine/city/real.js");

const REPO = "octo/city";
const fixture = () => ({
  repo: { nameWithOwner: REPO, url: "https://github.com/octo/city", defaultBranchRef: { name: "main" } },
  login: "octocat",
  issues: [
    { number: 1, title: "Fix the parser", state: "OPEN", assignees: [{ login: "octocat" }], labels: [{ name: "bug" }], url: "https://github.com/octo/city/issues/1", createdAt: "2026-01-01T10:00:00Z", updatedAt: "2026-01-02T10:00:00Z" },
    { number: 2, title: "Old idea", state: "CLOSED", assignees: [{ login: "someone" }], labels: [], url: "https://github.com/octo/city/issues/2", createdAt: "2026-01-01T09:00:00Z", updatedAt: "2026-01-03T10:00:00Z" },
    { number: 3, title: "Let Copilot do it", state: "OPEN", assignees: [{ login: "Copilot" }], labels: [], url: "https://github.com/octo/city/issues/3", createdAt: "2026-01-04T09:00:00Z", updatedAt: "2026-01-04T09:00:00Z" },
  ],
  pulls: [
    { number: 4, title: "Parser fix", state: "OPEN", isDraft: false, additions: 10, deletions: 2, author: { login: "someone" }, url: "https://github.com/octo/city/pull/4", headRefName: "fix", reviewDecision: "APPROVED",
      statusCheckRollup: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "SUCCESS" }], closingIssuesReferences: [{ number: 1 }], updatedAt: "2026-01-05T10:00:00Z" },
    { number: 5, title: "WIP", state: "OPEN", isDraft: true, additions: 1, deletions: 0, author: { login: "octocat" }, url: "https://github.com/octo/city/pull/5", headRefName: "wip", statusCheckRollup: [], updatedAt: "2026-01-05T11:00:00Z" },
    { number: 6, title: "Landed", state: "MERGED", isDraft: false, additions: 3, deletions: 3, author: { login: "octocat" }, url: "https://github.com/octo/city/pull/6", headRefName: "landed", statusCheckRollup: [], mergedAt: "2026-01-03T12:00:00Z", updatedAt: "2026-01-03T12:00:00Z" },
  ],
  runs: [
    { databaseId: 100, workflowName: "CI", workflowDatabaseId: 10, status: "in_progress", conclusion: "", headBranch: "main", event: "push", url: "https://github.com/octo/city/actions/runs/100", createdAt: "2026-01-05T12:00:00Z", updatedAt: "2026-01-05T12:01:00Z" },
    { databaseId: 99, workflowName: "CI", workflowDatabaseId: 10, status: "completed", conclusion: "failure", headBranch: "main", event: "push", url: "https://github.com/octo/city/actions/runs/99", createdAt: "2026-01-04T12:00:00Z", updatedAt: "2026-01-04T12:01:00Z" },
    { databaseId: 98, workflowName: "Triage", workflowDatabaseId: 11, status: "completed", conclusion: "success", headBranch: "main", event: "issues", url: "https://github.com/octo/city/actions/runs/98", createdAt: "2026-01-04T13:00:00Z", updatedAt: "2026-01-04T13:01:00Z" },
  ],
  workflows: [
    { id: 10, name: "CI", path: ".github/workflows/ci.yml", state: "active" },
    { id: 11, name: "Triage", path: ".github/workflows/triage.lock.yml", state: "active" },
  ],
  labels: [{ name: "bug", color: "D73A4A" }, { name: "docs", color: "nothex" }, { name: "" }],
});

// A gh stand-in that answers the reads from the fixture and records every write.
function fakeGh(raw = fixture()) {
  const calls = [];
  const run = async args => {
    calls.push(args);
    const [a, b] = args;
    if (a === "api") return `${raw.login}\n`;
    if (a === "repo") return JSON.stringify(raw.repo);
    if (b === "list") return JSON.stringify({ issue: raw.issues, pr: raw.pulls, run: raw.runs, workflow: raw.workflows, label: raw.labels }[a]);
    if (a === "issue" && b === "create") return "https://github.com/octo/city/issues/7\n";
    return "";
  };
  return { run, calls, writes: () => calls.filter(c => !(c[0] === "api" || c[0] === "repo" || c[1] === "list")) };
}

test("toCityData maps GitHub state to valid city data that links every building to github.com", () => {
  const { data, dispatch, branch } = toCityData(fixture());
  const model = C.normalize(data);
  assert.equal(branch, "main");
  assert.equal(data.branch.status, "running");
  assert.deepEqual(data.issues.map(i => [i.id, i.state, i.assignee ?? ""]), [["issue-1", "open", "mona"], ["issue-2", "closed", "ducky"], ["issue-3", "open", "copilot"]]);
  assert.deepEqual(data.pulls.map(p => [p.id, p.state, p.checks ?? "", p.author ?? "", p.closes ?? ""]),
    [["pull-4", "open", "success", "ducky", "issue-1"], ["pull-5", "draft", "", "mona", ""], ["pull-6", "merged", "success", "mona", ""]]);
  assert.deepEqual(data.runs.map(r => [r.id, r.status]), [["run-100", "running"]]);
  assert.deepEqual(data.agents.map(a => [a.id, a.status]), [["agent-11", "success"]]);
  assert.deepEqual(dispatch.get("agent-11"), { workflow: 11, name: "Triage" });
  for (const e of [...data.issues, ...data.pulls, ...data.runs, ...data.agents]) assert.match(e.url, /^https:\/\/github\.com\/octo\/city\//);
  assert.equal(data.branch.url, "https://github.com/octo/city/tree/main");
  assert.ok(!JSON.stringify(data).includes("octocat") && !JSON.stringify(data).includes("someone"), "logins never reach the data");
  assert.equal(model.byId.get("pull-4").closes, "issue-1");
});

test("checksOf and labelsIn summarize GitHub values safely", () => {
  assert.equal(checksOf([]), "");
  assert.equal(checksOf([{ __typename: "CheckRun", status: "IN_PROGRESS" }, { __typename: "CheckRun", status: "COMPLETED", conclusion: "FAILURE" }]), "failure");
  assert.deepEqual(labelsIn(fixture().labels), [{ name: "bug", color: "#d73a4a" }, { name: "docs", color: "" }]);
  assert.deepEqual(labelsIn(null), []);
});

test("planAction turns city writes into gh arguments and rejects the rest", async () => {
  const gh = fakeGh(), city = createRealCity({ mode: "write", repo: REPO, run: gh.run, token: "t".repeat(32) });
  await city.poll();
  // planAction takes the server snapshot; reach it through a write that only plans.
  const plan = action => planAction(action, { repo: REPO, snapshot: snapshotOf(fixture()) });
  assert.deepEqual(plan({ type: "issue.create", title: " New ", body: "Hi", labels: ["bug"], assignee: "copilot" }),
    [["issue", "create", "--repo=octo/city", "--title=New", "--body=Hi", "--label=bug", "--assignee=@copilot"]]);
  assert.deepEqual(plan({ type: "issue.edit", id: "issue-1", labels: [], assignee: "", state: "closed" }),
    [["issue", "edit", "1", "--repo=octo/city", "--remove-label=bug", "--remove-assignee=@me"], ["issue", "close", "1", "--repo=octo/city"]]);
  assert.deepEqual(plan({ type: "issue.edit", id: "issue-1", title: "Fix the parser" }), []);
  assert.deepEqual(plan({ type: "workflow.dispatch", id: "run-100" }), [["workflow", "run", "10", "--repo=octo/city", "--ref=main"]]);
  assert.deepEqual(plan({ type: "pull.merge", id: "pull-4" }), [["pr", "merge", "4", "--repo=octo/city", "--squash"]]);
  for (const [action, status, message] of [
    [{ type: "issue.create", title: "x", labels: ["nope"] }, 400, /label "nope" does not exist/],
    [{ type: "issue.create", title: "x", assignee: "ducky" }, 400, /Ducky stands for other contributors/],
    [{ type: "issue.create", title: "two\nlines" }, 400, /one line/],
    [{ type: "issue.edit", id: "issue-9" }, 404, /not in the city/],
    [{ type: "pull.merge", id: "pull-5" }, 409, /not open and ready/],
    [{ type: "pull.merge", id: "pull-4", method: "force" }, 400, /method/],
    [{ type: "workflow.dispatch", id: "issue-1" }, 404, /dispatch/],
    [{ type: "repo.delete" }, 400, /type must be/],
  ]) assert.throws(() => plan(action), e => e.status === status && message.test(e.message), JSON.stringify(action));
});

// The same snapshot createRealCity keeps, built from the fixture for planAction.
function snapshotOf(raw) {
  const out = toCityData(raw);
  return { ...out, labels: labelsIn(raw.labels),
    issues: new Map(raw.issues.map(i => [i.number, { title: i.title, state: i.state === "CLOSED" ? "closed" : "open", labels: i.labels.map(l => l.name),
      logins: i.assignees.map(a => (a.login === raw.login ? "@me" : a.login)), assignee: out.data.issues.find(x => x.number === i.number).assignee ?? "" }])),
    pulls: new Map(raw.pulls.map(p => [p.number, { state: p.state, isDraft: p.isDraft }])) };
}

test("act runs writes through gh in write mode only and returns fresh state", async () => {
  const gh = fakeGh();
  const reader = createRealCity({ mode: "read", repo: REPO, run: gh.run });
  await assert.rejects(reader.act({ type: "issue.create", title: "x" }), e => e.status === 403);
  assert.deepEqual(gh.writes(), []);

  const writer = createRealCity({ mode: "write", repo: REPO, run: gh.run });
  const out = await writer.act({ type: "issue.create", title: "Hello" });
  assert.equal(out.id, "issue-7");
  assert.equal(out.url, "https://github.com/octo/city/issues/7");
  assert.equal(out.state.data.name, REPO);
  assert.deepEqual(out.state.labels.map(l => l.name), ["bug", "docs"]);
  await writer.act({ type: "pull.merge", number: 4 });
  assert.deepEqual(gh.writes().map(c => c.slice(0, 2)), [["issue", "create"], ["pr", "merge"]]);
  assert.throws(() => createRealCity({ repo: "not a repo", run: gh.run }), /owner\/name/);
  assert.throws(() => createRealCity({ mode: "admin", repo: REPO, run: gh.run }), /read or write/);
});

async function serve(city) {
  const server = createServer((req, res) => city.handle(req, res));
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}${CITY_PREFIX}`;
  return { base, close: () => new Promise(r => server.close(r)) };
}

test("handle needs the token, same-origin JSON writes and serves state", async () => {
  const gh = fakeGh(), token = "s".repeat(32);
  const city = createRealCity({ mode: "write", repo: REPO, run: gh.run, token });
  const { base, close } = await serve(city);
  try {
    const auth = { authorization: `Bearer ${token}` };
    assert.equal((await fetch(`${base}state`)).status, 401);
    assert.equal((await fetch(`${base}state`, { headers: { authorization: "Bearer wrong" } })).status, 401);
    const ok = await fetch(`${base}state`, { headers: auth });
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("cache-control"), "no-store");
    const state = await ok.json();
    assert.equal(state.mode, "write");
    assert.equal(state.data.issues.length, 3);
    const post = (headers, body = "{}") => fetch(`${base}action`, { method: "POST", headers: { ...auth, ...headers }, body });
    assert.equal((await post({ "content-type": "text/plain" })).status, 415);
    assert.equal((await post({ "content-type": "application/json", origin: "https://evil.example" })).status, 403);
    assert.equal((await post({ "content-type": "application/json", "sec-fetch-site": "cross-site" })).status, 403);
    assert.equal((await post({ "content-type": "application/json" }, "{")).status, 400);
    assert.equal((await post({ "content-type": "application/json" }, "x".repeat(20000))).status, 413);
    const merged = await post({ "content-type": "application/json" }, JSON.stringify({ type: "pull.merge", id: "pull-4" }));
    assert.equal(merged.status, 200);
    assert.equal((await merged.json()).changed, true);
    assert.equal((await fetch(`${base}state`, { method: "DELETE", headers: auth })).status, 405);
    assert.equal((await fetch(`${base}other`, { headers: auth })).status, 404);
  } finally {
    city.close();
    await close();
  }
});

test("the browser client reads the token from the fragment and acts only in write mode", async () => {
  const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  let replaced = "";
  const token = "abcdefghijklmnop1234";
  assert.equal(readToken({ hash: `#slide=2&city=${token}`, pathname: "/deck/", search: "" }, { replaceState: (_, __, url) => { replaced = url; } }, storage), token);
  assert.equal(replaced, "/deck/#slide=2");
  assert.equal(readToken({ hash: "", pathname: "/", search: "" }, { replaceState() {} }, storage), token, "the tab keeps its token");
  assert.equal(readToken({ hash: "#city=short", pathname: "/", search: "" }, { replaceState() {} }, new Map()), null);
  assert.equal(live({ token: null }), null);

  const requests = [];
  const state = { mode: "read", repo: REPO, url: "https://github.com/octo/city", version: 1, updated: "2026-01-05T12:00:00Z", interval: 30000, error: "", labels: [], data: toCityData(fixture()).data };
  const fake = async (url, init = {}) => { requests.push([url, init]); return { ok: true, status: 200, json: async () => state }; };
  const client = live({ token, fetch: fake, timer: { setTimeout: () => 0, clearTimeout() {} } });
  client.refresh();
  await client.ready;
  assert.equal(client.mode, "read");
  assert.equal(client.data.name, REPO);
  assert.equal(requests[0][1].headers.Authorization, `Bearer ${token}`);
  await assert.rejects(client.act({ type: "pull.merge", id: "pull-4" }), /read only|read-only/);
  assert.equal(requests.length, 1, "a read-only client never posts");
});

test("a live world walks people but simulates nothing and refuses simulated writes", () => {
  const world = C.createWorld(toCityData(fixture()).data, { seed: 1 }, { live: true });
  assert.equal(world.live, true);
  const people = world.model.people.length;
  for (let i = 0; i < 200; i++) world.step();
  assert.equal(world.model.people.length, people, "assigning Copilot summons no coding agent");
  assert.throws(() => world.fileIssue({ title: "x" }), /live city/);
});
