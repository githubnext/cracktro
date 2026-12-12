import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { parseSource, renderSource } = require("../engine/city/source.js");
const { createDrafts, liveProfile } = require("../engine/city/live-table.js");
const { AGENT } = require("../engine/city/editor.js");
const { ACTIONS } = require("../engine/city/actions-table.js");

const AGENTIC = `---
# Triage new issues
on:
  issues:
    types: [opened, reopened]
  workflow_dispatch:
  reaction: eyes
  roles: all
permissions:
  contents: read
  issues: read
  actions: write
engine:
  id: copilot
  model: gpt-5
network:
  allowed:
    - defaults
    - "*.example.com"
  firewall: true
tools:
  github:
    toolsets: [issues, labels]
  serena: ["go"]
safe-outputs:
  add-labels:
    allowed: [bug, enhancement]
  add-comment:
  staged: true
timeout-minutes: 15
mcp-servers:
  tavily:
    url: https://mcp.tavily.com
---

# Issue triage

Label the issue.
`;

test("parseSource reads the repo-memory branch-name and keeps it as written", () => {
  const p = parseSource("---\ntools:\n  repo-memory:\n    branch-name: memory/triage\n  edit:\n---\nHi\n", "agent");
  assert.equal(p.spec.memoryBranch, "memory/triage");
  assert.match(renderSource(p, { ...p.spec, tools: ["repo-memory"] }), /  repo-memory:\n    branch-name: memory\/triage\n---/);
  assert.throws(() => renderSource(p, { ...p.spec, memoryBranch: "memory/other" }), /kept as written/);
  assert.equal(parseSource("---\ntools:\n  repo-memory:\n---\n", "agent").spec.memoryBranch, "");
});

test("parseSource reads gh-aw blocks and lists what stays as written; an unchanged spec gives the file back", () => {
  const p = parseSource(AGENTIC, "agent");
  assert.deepEqual({ ...p.spec, prompt: undefined }, { on: "issues", reaction: "eyes", stopAfter: null, engine: "copilot", network: ["defaults"], permissions: ["contents", "issues"],
    tools: ["github"], outputs: ["add-labels", "add-comment"], memoryBranch: "", timeoutMinutes: 15, imports: [], maxAic: null, maxDailyAic: null, prompt: undefined });
  assert.equal(p.spec.prompt, "\n# Issue triage\n\nLabel the issue.\n");
  assert.deepEqual(p.kept, ["mcp-servers:", "on: workflow_dispatch", "on: roles", "engine: model", "network: allowed: *.example.com", "network: firewall",
    "permissions: actions", "tools: serena", "safe-outputs: staged"]);
  assert.equal(renderSource(p, p.spec), AGENTIC);
  const crlf = AGENTIC.replace(/\n/g, "\r\n");
  assert.equal(renderSource(parseSource(crlf, "agent"), parseSource(crlf, "agent").spec), crlf);
});

test("renderSource rewrites only the changed blocks and keeps every other line, setting and section", () => {
  const p = parseSource(AGENTIC, "agent");
  const out = renderSource(p, { ...p.spec, on: "workflow_dispatch", reaction: null, engine: "claude", network: ["defaults", "node"], permissions: ["contents"],
    tools: ["github", "bash"], outputs: ["add-labels"], timeoutMinutes: 20, prompt: `${p.spec.prompt}\nMore.\n` }, { branch: "main", name: "Triage" });
  assert.equal(out, `---
# Triage new issues
on:
  workflow_dispatch:
  roles: all
permissions:
  contents: read
  actions: write
engine:
  id: claude
  model: gpt-5
network:
  allowed:
    - defaults
    - "*.example.com"
    - node
  firewall: true
tools:
  github:
    toolsets: [issues, labels]
  serena: ["go"]
  bash:
safe-outputs:
  add-labels:
    allowed: [bug, enhancement]
  staged: true
timeout-minutes: 20
mcp-servers:
  tavily:
    url: https://mcp.tavily.com
---

# Issue triage

Label the issue.

More.
`);
  assert.equal(parseSource(out, "agent").spec.on, "workflow_dispatch", "picking a kept trigger drops the old one");
  // A new trigger takes the old one's place, with its default settings; new sections join the frontmatter.
  const swapped = renderSource(p, { ...p.spec, on: "slash_command", imports: ["shared/reporting.md"] }, { name: "Issue triage" });
  assert.match(swapped, /^on:\n {2}slash_command:\n {4}name: issue-triage\n {2}workflow_dispatch:\n/m);
  assert.match(swapped, /mcp-servers:\n {2}tavily:\n {4}url: https:\/\/mcp\.tavily\.com\nimports:\n {2}- shared\/reporting\.md\n---\n/);
  assert.throws(() => renderSource(p, { ...p.spec, tools: ["nope"] }), /tools has "nope"/);
});

test("parts blocks cannot encode are locked, and GitHub Actions files keep their jobs", () => {
  const agent = parseSource("---\non: issues\npermissions: read-all\n---\nHi\n", "agent");
  assert.equal(agent.locked.permissions, "permissions: read-all");
  assert.ok(agent.kept.includes("permissions: read-all"));
  assert.throws(() => renderSource(agent, { ...agent.spec, permissions: ["issues"] }), /permissions: read-all: kept as written/);
  assert.match(renderSource(agent, { ...agent.spec, tools: ["github"] }), /^---\non: issues\npermissions: read-all\ntools:\n {2}github:\n---\nHi\n$/);

  const ci = "name: CI\non: [push, pull_request]  # every change\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n";
  const p = parseSource(ci, "run");
  assert.deepEqual([p.spec.on, p.spec.permissions, p.kept], [["push", "pull_request"], [], ["name:", "jobs:"]]);
  assert.equal(renderSource(p, { ...p.spec, on: ["push", "workflow_dispatch"] }), ci.replace("on: [push, pull_request]  # every change", "on: [push, workflow_dispatch]"));
  // A schedule needs a cron, so on: becomes a map; new permissions go before jobs:, and a write scope covers its read.
  const out = renderSource(p, { ...p.spec, on: ["push", "schedule"], permissions: ["contents:read", "contents:write"] });
  assert.equal(out, "name: CI\non:\n  push:\n  schedule:\n    - cron: \"0 6 * * *\"\npermissions:\n  contents: write\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n");
  const target = parseSource("on:\n  pull_request_target:\n    types: [opened]\njobs: {}\n", "run");
  assert.deepEqual([target.spec.on, target.kept], [[], ["jobs:", "on: pull_request_target"]]);
  assert.equal(renderSource(target, { ...target.spec, on: ["workflow_dispatch"] }), "on:\n  pull_request_target:\n    types: [opened]\n  workflow_dispatch:\njobs: {}\n");
});

test("drafts keep changes per workflow file across building ids, and the live profile edits them", () => {
  const drafts = createDrafts(), file = { path: ".github/workflows/ci.yml", sha: "a".repeat(40), head: "b".repeat(40), branch: "main", kind: "run", content: "on: push\njobs: {}\n" };
  drafts.load("run-1", file);
  const runs = [];
  const profile = liveProfile(ACTIONS, drafts, { run: e => runs.push(e.id), save: async () => "" });
  assert.deepEqual(profile.stations.map(st => st.id), ["triggers", "permissions", "search", "yaml"]);
  assert.deepEqual(Object.keys(profile.groups), ["on", "perm"]);
  assert.equal(drafts.dirty("run-1"), false);
  profile.set(null, "run-1", { ...profile.spec({ id: "run-1" }), on: ["push", "workflow_dispatch"] });
  assert.equal(drafts.text("run-1"), "on: [push, workflow_dispatch]\njobs: {}\n");
  assert.equal(drafts.dirty("run-1"), true);
  assert.equal(drafts.load("run-2", file), drafts.load("run-1", file), "the next run of the same workflow finds the draft");
  assert.equal(drafts.dirty("run-2"), true);
  profile.dispatch(null, { id: "run-2" });
  assert.deepEqual(runs, ["run-2"]);
  drafts.saved("run-2");
  assert.equal(drafts.dirty("run-2"), false);
  assert.deepEqual(liveProfile(AGENT, drafts, {}).stations.map(st => st.id), ["craft", "engine", "network", "permissions", "settings", "search", "md"]);
});
