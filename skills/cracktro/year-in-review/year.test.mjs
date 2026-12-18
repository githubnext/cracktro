import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { splitMonth, steering } from "./analysis.mjs";
import { examples, fixture } from "./examples.mjs";
import { bundle, emit, prepare, validate } from "./export.mjs";
import { classify, minimize } from "./privacy.mjs";
import { compose } from "./story.mjs";

const key = Buffer.alloc(32, 42);
const report = (raw, policy = {}) => prepare(raw, policy, key);
const story = (raw, id) => report(raw).stories.find(s => s.id === id);

test("steering credits human comments, inline feedback and change requests, not authorship or bot activity", () => {
  const { raw, add } = fixture("Pilot");
  const agent = { actor: "Copilot", actorType: "agent" };
  const links = [add(1, "pr", agent)];
  const feedback = { peer: "Copilot", peerType: "agent", links };
  add(1, "inline", { ...feedback, published: true });
  add(1, "inline", feedback); // Legacy draft timestamp: publication unknown.
  add(2, "comment", feedback);
  add(2, "review", { ...feedback, changesRequested: true });
  add(2, "revision", { ...agent, links, actor: "copilot-swe-agent[bot]" });
  add(3, "revision", { ...agent, links });
  add(4, "merge", feedback);
  add(2, "comment", { ...feedback, links: ["example/lantern:issue:1"] });
  add(3, "comment", { ...feedback, peerType: "bot" });
  add(4, "comment", { ...feedback, actor: "someone-else" });
  const second = [add(3, "pr", agent)];
  add(3, "revision", { ...agent, links: second });
  add(4, "comment", { ...feedback, links: second });
  add(4, "revision", { ...agent, links: second }); // Same instant, not after.
  add(5, "revision", { ...agent, links: second, actor: "copilot-swe-agent[bot]" });
  raw.events.push(raw.events[1]);
  assert.deepEqual(steering(minimize(raw, {}, key).rows), { prs: 2, comments: 3, reviews: 1, requests: 1, followed: 1, returned: 0 });
  const card = story(raw, "steering");
  assert.match(card.headline, /Pilot guided work on 2 agent-authored PRs/);
  assert.match(card.detail, /1 requesting changes/);
  assert.doesNotMatch(JSON.stringify(report(raw)), /Copilot|someone-else|bot\]/i);
});

test("editor cannot invent stories, inject text or omit known operator credit from an agent story", () => {
  const { report } = examples().find(e => e.name === "operator");
  assert.deepEqual(compose(report).stories.slice(-3, -1).map(s => s.id), ["steering", "iteration"]);
  assert.deepEqual(report.stories.find(s => s.id === "iteration").points.map(p => p.value), [6, 6, 4]);
  for (const plan of [["agents"], ["agents", "steering", "steering"], ["<script>"], [], [{ id: "steering" }]])
    assert.throws(() => compose(report, plan));
});

test("new, sparse and confidential profiles decline unsupported conclusions", () => {
  const { raw, add } = fixture();
  assert.throws(() => bundle(report(raw)), /Insufficient/);
  add(1, "commit");
  for (let i = 0; i < 30; i++) add(2, "review", { repo: "secret/internal", public: false, peer: "hidden", peerType: "human" });
  assert.deepEqual(report(raw, { publicNames: ["secret/internal"] }).stories, []);
  assert.match(JSON.stringify(report(raw, { mode: "personal" })), /secret\/internal/);
  assert.throws(() => report(raw, { mode: "shared" }));
  assert.throws(() => report(raw, { publicNames: ["https://example.invalid"] }));
});

test("archived events require current public visibility even with a name permission", () => {
  const { raw, add } = fixture();
  for (let i = 0; i < 30; i++) add(1, "commit", { source: "gh-archive", files: ["docs/test.md"] });
  for (const visibility of [undefined, "internal", "private", "public"]) {
    if (visibility) raw.provenance.repositories = { "example/lantern": { visibility } };
    for (const mode of ["anonymous", "shareable"]) {
      const result = report(raw, { mode, publicNames: ["example/lantern"] });
      assert.equal(result.stories.length > 0, visibility === "public");
    }
  }
});

test("self integration is not support and partial events do not qualify a rhythm", () => {
  const { raw, add } = fixture();
  for (let i = 0; i < 10; i++) {
    add(1, "commit");
    add(8, "merge", { peer: raw.subject, peerType: "human" });
  }
  assert.equal(story(raw, "stewardship"), undefined);
  assert.equal(story(raw, "review"), undefined);
  raw.coverage[12].status = raw.coverage[19].status = "partial";
  add(2, "issue");
  add(3, "issue");
  assert.equal(story(raw, "rhythm"), undefined);
});

test("private metadata and untrusted text stay out; aliases are consistent within one export only", () => {
  const { raw } = examples().find(e => e.name === "steward");
  for (const row of raw.events) Object.assign(row, {
    title: "sensitive@example.org", avatar: "https://avatar.invalid", labels: ["@Secret"], files: ["personnel/names.txt"],
  });
  const a = report(raw), b = prepare(raw, {}, Buffer.alloc(32, 43));
  const extract = r => JSON.stringify(r).match(/Peer [a-f0-9]+/g);
  assert.ok(extract(a).length > 1);
  assert.equal(new Set(extract(a)).size, 1);
  assert.notDeepEqual(extract(a), extract(b));
  assert.doesNotMatch(JSON.stringify(a), /examplefriend|example\/|sensitive|avatar|secret|personnel/i);
  assert.match(JSON.stringify(report(raw, { mode: "personal" })), /examplefriend/);
  const anonymous = report(raw, { mode: "anonymous", publicNames: ["example/comet"] });
  assert.doesNotMatch(JSON.stringify(anonymous), /example|friend|Peer |Project |2025-0/i);
  assert.deepEqual(anonymous.stories.map(s => s.id), ["review"]);
  assert.equal(anonymous.stories[0].points[0].value, 30);
});

test("one incomplete month blocks splits and previous-year contrasts, but preserves measured zero", () => {
  const { raw, add } = fixture();
  add(0, "issue");
  for (let i = 0; i < 12; i++) add(i % 2 + 1, "commit");
  assert.ok(story(raw, "history"));
  raw.coverage[14].status = "partial";
  assert.equal(story(raw, "history"), undefined);
  assert.deepEqual(story(raw, "rhythm").points.slice(0, 4).map(p => p.value), [6, 6, null, 0]);
  assert.equal(splitMonth(Array(12).fill(5)), null);
  assert.equal(splitMonth([4, 4, 4, 4, 4, 50, 4, 4, 4, 4, 4, 4]), null);
  assert.deepEqual(splitMonth([1, 1, 1, 1, 1, 1, 7, 7, 7, 7, 7, 7]), { i: 6, left: 1, right: 7 });
});

test("path and label classifications use bounded vocabulary, not filenames as prose", () => {
  assert.deepEqual(classify({ files: ["docs/guide.md", "lib/entry.test.ts", "src/lib.ts", "go.sum", ".github/workflows/main.yml"],
    labels: ["BUG", "Refactor", "feature", "not really a bug"] }), {
    tags: ["automation", "dependencies", "docs", "feature", "fix", "refactor", "tests"], tech: ["TypeScript"],
  });
  assert.deepEqual(classify({ files: ["src/contest.js", "docsify/main", "README"] }), { tags: [], tech: ["JavaScript"] });
});

test("multi-project focus uses half-specific denominators and merged medians resist outliers", () => {
  const { raw, add } = fixture();
  for (const month of [2, 8]) {
    for (const days of [2, 1, 3, 90, 4, 5]) add(month, "pr", { durationDays: days, repo: `example/project-${month}` });
    for (let i = 0; i < 4; i++) add(month, "discussion", { repo: `example/other-${i}` });
  }
  assert.deepEqual(story(raw, "focus").points.map(p => p.value), [60, 60]);
  assert.deepEqual(story(raw, "lifecycle").points.map(p => p.value), [3.5, 3.5]);
  assert.equal(story(raw, "agents"), undefined);
});

test("workflow context, unrelated executions and ordinary bot runs do not establish agent use", () => {
  const { raw, add } = fixture();
  const workflow = add(2, "workflow", { context: true, agentic: true });
  for (let i = 0; i < 6; i++) {
    add(3, "run", { context: true, agentic: true, links: [workflow] });
    add(4, "run", { actorType: "bot", links: [workflow] });
  }
  assert.deepEqual(report(raw).stories, []);
  add(1, "run", { agentic: true, links: [workflow] });
  add(3, "run", { agentic: true, links: ["missing"] });
  assert.equal(story(raw, "workflows"), undefined);
  for (let i = 0; i < 3; i++) add(4, "run", { agentic: true, links: [workflow] });
  assert.deepEqual(story(raw, "workflows").points.map(p => p.value), [1, 3]);
});

test("generated decks reproduce the cuts, evidence and chart values, with no unattested feature trail", () => {
  for (const { name, raw, report, plan, deck } of examples()) {
    const expected = JSON.parse(readFileSync(new URL(`examples/${name}.json`, import.meta.url)));
    assert.deepEqual(deck, expected);
    const files = bundle(report, plan);
    const claims = JSON.parse(files.get("evidence.json")).claims;
    assert.deepEqual(claims.map(c => c.id), plan);
    assert.ok(deck.stories.every(s => claims.some(c => c.evidence === s.evidence)));
    assert.deepEqual(deck.stories.map(s => s.id), ["opening", ...plan, "reflection"]);
    if (name === "maker") {
      raw.events.find(r => r.kind === "release").links = [];
      assert.equal(story(raw, "feature"), undefined);
    }
  }
});

test("validate every file, not only visible text or a deck-supplied manifest", t => {
  const dir = mkdtempSync(join(tmpdir(), "year-review-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { report, plan } = examples()[0];
  const expected = bundle(report, plan);
  const root = join(dir, "deck");
  emit(root, expected);
  for (const name of ["deck.js", "engine/runtime.js", "index.html", "evidence.json", "deck.js.map", ".hidden", "avatar.png"]) {
    const file = join(root, name);
    writeFileSync(file, "unapproved");
    assert.throws(() => validate(root, expected), /Unapproved/);
    if (expected.has(name)) writeFileSync(file, expected.get(name));
    else rmSync(file);
  }
  rmSync(join(root, "deck.js"));
  assert.throws(() => validate(root, expected), /Incomplete/);
  if (process.platform !== "win32") {
    symlinkSync(join(root, "index.html"), join(root, "deck.js"));
    assert.throws(() => validate(root, expected), /Unapproved/);
  }
});

test("private CLI binds the reviewed mode and input to the cut, not editor-modified handoff files", t => {
  const cwd = mkdtempSync(join(tmpdir(), "year-handoff-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL("./export.mjs", import.meta.url));
  const run = (action, out, ...args) => execFileSync(process.execPath,
    [cli, action, "--raw", "raw", "--key", "key", "--out", out, ...args], { cwd, stdio: "pipe" });
  const { raw } = examples().find(e => e.name === "steward");
  writeFileSync(join(cwd, "raw"), JSON.stringify(raw));
  writeFileSync(join(cwd, "policy"), '{"mode":"anonymous"}');
  run("prepare", "handoff", "--policy", "policy");
  assert.doesNotMatch(readFileSync(join(cwd, "handoff/report.json"), "utf8"), /ExampleGuide/);
  writeFileSync(join(cwd, "handoff/report.json"), "untrusted");
  assert.throws(() => run("build", "deck"), /privacy policy differs/);
  run("build", "deck", "--policy", "policy");
  run("validate", "deck", "--policy", "policy");
  assert.doesNotMatch(readFileSync(join(cwd, "deck/index.html"), "utf8"), /ExampleGuide|untrusted/);
  writeFileSync(join(cwd, "raw"), "{}");
  assert.throws(() => run("validate", "deck", "--policy", "policy"), /privacy policy differs/);
});
