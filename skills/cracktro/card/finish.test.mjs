import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";

const here = file => fileURLToPath(new URL(file, import.meta.url));

function fixture(t, chrome) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), "cracktro card "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const read = file => readFileSync(join(cwd, file), "utf8");
  const write = (file, text) => writeFileSync(join(cwd, file), text);
  const env = { ...process.env, TMPDIR: cwd, TMP: cwd, TEMP: cwd, DEBUG: "", CHROME_PATH: chrome };
  mkdirSync(join(cwd, ".github"));
  write(".github/cracktro.md", "---\ndeck: public/talk\nslides: slides.md\n---\n");
  execFileSync(process.execPath, [here("../scaffold.mjs"), "--minimal", "--title", "Fixture"], { cwd, env });
  const run = (...args) => spawnSync(process.execPath, [here("./finish.mjs"), ...args], { cwd, env, encoding: "utf8" });
  return { cwd, read, write, run };
}

test("syntax errors stop the card before even a missing story is checked", t => {
  const { read, write, run } = fixture(t);
  const captions = read("public/talk/captions.json");
  write("public/talk/deck/title.js", "const bad = ;\n");
  const result = run("title", "--story", "missing.json");
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^FAIL syntax: .*title\.js:1: SyntaxError: .+\n$/);
  assert.equal(read("public/talk/captions.json"), captions);
  for (const id of ["../title", "title,first-idea", ""]) assert.equal(run(id).status, 2);
});

test("a wrong dossier and unverifiable evidence stop before the browser", t => {
  const { read, write, run } = fixture(t);
  const wrong = run("title", "--story", here("../story/examples/delight.json"));
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /^FAIL story-check: .*#title/);
  const js = "public/talk/deck/title.js";
  write(js, read(js) + '\nCracktroDeck.evidence({kind: "run", lines: makeLines()});\n');
  const result = run("title");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^FAIL evidence: .*unverifiable/);
  assert.doesNotMatch(result.stdout, /verify|reading|Commit candidates/);
});

test("engine-free hand-drawn slides need a dossier engine decision before evidence", t => {
  const { read, write, run } = fixture(t);
  const js = "public/talk/deck/title.js";
  const marks = Array.from({ length: 24 }, (_, i) => `s("circle", { cx: ${i}, cy: 0, r: 1 })`).join(",\n");
  write(js, `${read(js)}\nwindow.CracktroDeck.slide({ id: "unused-marks", build: ({ s }) => [${marks}] });\n`);
  const bare = run("title");
  assert.equal(bare.status, 1);
  assert.match(bare.stderr, /^FAIL engines: #title: none; 2\d hand-drawn primitives \(budget 20\) and no dossier engines record/);
  assert.doesNotMatch(bare.stdout, /evidence/);

  const dossier = JSON.parse(readFileSync(here("../story/examples/delight.json"), "utf8"));
  const story = "title-story.json";
  write(story, JSON.stringify({ ...dossier, id: "title",
    engines: { considered: ["viz", "sketch"], reason: "Hand-placed glyph grid; neither layout preserves the counted arrangement." } }));
  const justified = run("title", "--story", story);
  assert.match(justified.stdout, /^PASS engines: none; 2\d hand-drawn primitives; bespoke drawing justified/m);
});

test("@browser finish checks both themes and refreshes only the target; shared scores never stage files or change captions", async t => {
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    return t.skip(error.message);
  }
  const chrome = findChrome() || chromium.executablePath();
  if (!existsSync(chrome)) return t.skip(`No Chromium at ${chrome}`);
  const { cwd, read, write, run } = fixture(t, chrome);
  const edit = (file, before, after) => write(file, read(file).replace(before, after));
  edit("slides/title.md", "Welcome to this presentation.", "New opening.");
  edit("slides/first-idea.md", "What is the one idea to remember?", "Pending neighbour.");
  const result = run("title");
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const lines = result.stdout.trim().split("\n");
  assert.deepEqual(lines.map(l => l.split(":")[0]), [
    "PASS syntax", "PASS story-check", "PASS engines", "SKIP evidence", "PASS verify", "PASS reading",
    "SKIP rank-total", "Commit candidates", "PASS title",
  ]);
  assert.match(lines[4], /title pref=light ok .*title pref=dark ok /);
  const report = JSON.parse(readFileSync(lines[4].split("; ").at(-2), "utf8"));
  assert.deepEqual(report.signals.records.map(r => r.id), ["title"]);
  assert.deepEqual(Object.keys(report.diagnose.themes), ["light", "dark"]);
  assert.ok(existsSync(report.sheets[0]));
  const title = read("slides/title.md");
  write("slides/title.md", `${title}\n#### Visualization\n\nslide-type: data\ntechniques: bar-chart\ncomposition: single\nanimation: progressive-reveal\n`);
  const brokenChart = run("title");
  assert.equal(brokenChart.status, 1);
  assert.match(brokenChart.stderr, /^FAIL verify: #title: no chart marked with data-cr-chart; .*verify\.json\n$/);
  assert.doesNotMatch(brokenChart.stdout, /PASS verify|PASS reading|Commit candidates/);
  write("slides/title.md", title);
  const captions = read("public/talk/captions.json");
  assert.match(captions, /New opening/);
  assert.doesNotMatch(captions, /Pending neighbour/);
  assert.match(lines[7], /public[\\\/]+talk[\\\/]+deck[\\\/]+title\.js.*slides[\\\/]+title\.md/);
  assert.doesNotMatch(lines[7], /captions\.json|first-idea|verify\.json/);

  execFileSync("git", ["init", "-q"], { cwd });
  write(".gitignore", ".cracktro-work/\n");
  const story = ".cracktro-work/stories/title.json";
  const scores = ".cracktro-work/rank/title.json";
  for (const dir of ["stories", "rank"]) mkdirSync(join(cwd, ".cracktro-work", dir), { recursive: true });
  const dossier = JSON.parse(readFileSync(here("../story/examples/delight.json"), "utf8"));
  write(story, JSON.stringify({ ...dossier, id: "title" }));
  const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
  write(scores, JSON.stringify([{ id: "title", scores: full, layoutReview: [] }]));
  edit("slides/title.md", "New opening.", "Shared draft.");
  const shared = run("title", "--shared", "--story", story, "--scores", scores);
  assert.equal(shared.status, 0, shared.stderr || shared.stdout);
  assert.match(shared.stdout, /^SKIP reading: shared checkout/m);
  assert.match(shared.stdout, /^Runtime integration: N\/A; 0 reused, 0 missed, 0 custom$/m);
  assert.match(shared.stdout, /handoff only: .*rank.*title\.json.*stories.*title\.json/);
  assert.match(shared.stdout, /PASS title 100\/100\n$/);
  assert.equal(read("public/talk/captions.json"), captions);
  assert.doesNotMatch(read("slides/title.md"), /#### Rank/);
  assert.equal(execFileSync("git", ["ls-files"], { cwd, encoding: "utf8" }), "");

  write(scores, JSON.stringify({ id: "title", scores: { ...full, thesis: 2, arc: 2, voice: 2 }, why: "Weak thesis, arc and voice." }));
  const low = run("title", "--shared", "--scores", scores);
  assert.equal(low.status, 0, low.stderr || low.stdout);
  assert.match(low.stdout, /^PASS story-check: .*1 dossier/m);
  assert.match(low.stdout, /^PASS rank-total: 84\.8\/100/m);
  assert.match(low.stdout, /PASS title 84\.8\/100/);

  write(scores, JSON.stringify({ id: "title", scores: { thesis: 2, arc: 2, focus: 2, encoding: 2, evidence: 2, voice: 2, memorability: 2 } }));
  const belowFloor = run("title", "--shared", "--scores", scores);
  assert.equal(belowFloor.status, 1);
  assert.match(belowFloor.stderr, /^FAIL rank-total: 66\.7\/100 is below the required 70/m);

  write(scores, JSON.stringify({ id: "title", scores: { ...full, memorability: 1 }, why: "The image is predictable." }));
  const boring = run("title", "--shared", "--scores", scores);
  assert.equal(boring.status, 1);
  assert.match(boring.stderr, /^FAIL rank-total: boringness 2\/3 exceeds 1/m);
});

test("@browser shared finish previews a nested workspace member without a built runtime", async t => {
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    return t.skip(error.message);
  }
  const chrome = findChrome() || chromium.executablePath();
  if (!existsSync(chrome)) return t.skip(`No Chromium at ${chrome}`);
  const root = mkdtempSync(join(realpathSync(tmpdir()), "cracktro workspace card "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skill = join(root, ".agents/skills/cracktro");
  cpSync(here("../"), skill, { recursive: true, filter: path => !path.endsWith("node_modules") });
  writeFileSync(join(skill, "SKILL.md"), "---\nmetadata:\n    github-repo: githubnext/cracktro\n    github-ref: refs/tags/v1.2.3\n---\n");
  const env = { ...process.env, TMPDIR: root, TMP: root, TEMP: root, CHROME_PATH: chrome,
    CRACKTRO_NODE_MODULES: process.env.CRACKTRO_NODE_MODULES || here("../node_modules") };
  const member = join(root, "talks/nested");
  mkdirSync(member, { recursive: true });
  writeFileSync(join(root, "cracktro.workspace.json"), JSON.stringify({ release: "v1.2.3" }));
  writeFileSync(join(member, "Cracktro.md"), "---\npage: custom-route\n---\n# Nested\n");
  execFileSync(process.execPath, [join(skill, "workspace.mjs"), "scaffold", "talks/nested"], { cwd: root, env });
  const captions = join(member, "public/captions.json");
  const before = readFileSync(captions, "utf8");
  const result = spawnSync(process.execPath, [join(skill, "card/finish.mjs"), "title", "--shared"],
    { cwd: member, env, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /title pref=light ok .*title pref=dark ok /);
  const report = JSON.parse(readFileSync(result.stdout.match(/; ([^;]+verify\.json);/)[1], "utf8"));
  assert.equal(new URL(report.url).pathname, "/custom-route/");
  assert.deepEqual(report.signals.records.map(record => record.id), ["title"]);
  assert.equal(readFileSync(captions, "utf8"), before);
  assert.ok(!readdirSync(root).some(name => name.startsWith(".cracktro-stage-") || name === ".cracktro-output"));
});
