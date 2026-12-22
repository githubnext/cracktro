import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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
  return { cwd, read, write, run, env };
}

test("syntax errors stop the card before even a missing story is checked", t => {
  const { read, write, run } = fixture(t);
  const captions = read("public/talk/captions.js");
  write("public/talk/deck/title.js", "const bad = ;\n");
  const result = run("title", "--story", "missing.json");
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^FAIL syntax: .*title\.js:1: SyntaxError: .+\n$/);
  assert.equal(read("public/talk/captions.js"), captions);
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

test("scores-only refuses to reuse verification when no successful cache exists", t => {
  const { cwd, run, write } = fixture(t);
  const scores = ".cracktro-work/rank/title.json";
  mkdirSync(join(cwd, ".cracktro-work", "rank"), { recursive: true });
  write(scores, JSON.stringify([{ id: "title", scores: { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 } }]));
  const result = run("title", "--scores-only", "--scores", scores);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^FAIL story-check: score-only continuation is stale or unavailable/m);
  assert.doesNotMatch(result.stdout, /verify|reading|Commit candidates/);
});

test("scores-only requires scores and cannot be combined with fresh", t => {
  const { run } = fixture(t);
  const missingScores = run("title", "--scores-only");
  assert.equal(missingScores.status, 2);
  assert.match(missingScores.stderr, /--scores-only requires --scores FILE/);

  const conflictingOptions = run("title", "--scores-only", "--scores", "scores.json", "--fresh");
  assert.equal(conflictingOptions.status, 2);
  assert.match(conflictingOptions.stderr, /--scores-only cannot be combined with --fresh/);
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
  const { cwd, read, write, run, env } = fixture(t, chrome);
  const edit = (file, before, after) => write(file, read(file).replace(before, after));
  write("public/shared.css", "body { color: #24292f; }\n");
  edit("public/talk/index.html", "</head>", '  <link rel="stylesheet" href="../shared.css">\n  </head>');
  edit("slides/title.md", "Welcome to this presentation.", "New opening.");
  edit("slides/first-idea.md", "What is the one idea to remember?", "Pending neighbour.");
  const result = run("title");
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const lines = result.stdout.trim().split("\n");
  assert.deepEqual(lines.map(l => l.split(":")[0]), [
    "PASS syntax", "PASS story-check", "SKIP evidence", "PASS reading", "PASS verify",
    "SKIP rank-total", "Commit candidates", "PASS title",
  ]);
  const verifyLine = lines.find(line => line.startsWith("PASS verify:"));
  assert.match(verifyLine, /title light ok .*title dark ok /);
  const report = JSON.parse(readFileSync(verifyLine.split("; ").at(-2), "utf8"));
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
  const captions = read("public/talk/captions.js");
  assert.match(captions, /New opening/);
  assert.doesNotMatch(captions, /Pending neighbour/);
  const candidates = lines.find(line => line.startsWith("Commit candidates"));
  assert.match(candidates, /public[\\\/]+talk[\\\/]+deck[\\\/]+title\.js.*slides[\\\/]+title\.md/);
  assert.doesNotMatch(candidates, /captions\.js|first-idea|verify\.json/);

  execFileSync("git", ["init", "-q"], { cwd });
  write(".gitignore", ".cracktro-work/\n");
  const scoresOnly = ".cracktro-work/rank/title.json";
  mkdirSync(join(cwd, ".cracktro-work", "rank"), { recursive: true });
  const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
  write(scoresOnly, JSON.stringify([{ id: "title", scores: full }]));
  const continued = run("title", "--scores", scoresOnly);
  assert.equal(continued.status, 0, continued.stderr || continued.stdout);
  assert.match(continued.stdout, /^PASS score-only: unchanged verified artifacts for #title/m);
  assert.match(continued.stdout, /^PASS syntax:/m);
  assert.match(continued.stdout, /^PASS reading:/m);
  assert.doesNotMatch(continued.stdout, /^PASS verify/m);
  assert.match(continued.stdout, /PASS rank-total: 100\/100/m);

  edit("slides/title.md", "New opening.", "Changed after verification.");
  const changedSlide = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedSlide.status, 1);
  assert.match(changedSlide.stderr, /score-only continuation is stale or unavailable/);
  edit("slides/title.md", "Changed after verification.", "New opening.");

  const runtime = read("public/talk/runtime.js");
  write("public/talk/runtime.js", `${runtime}\n`);
  const changedRuntime = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedRuntime.status, 1);
  assert.match(changedRuntime.stderr, /score-only continuation is stale or unavailable/);
  write("public/talk/runtime.js", runtime);

  env.CRACKTRO_SHOOT_CHROME_ARGS = "--disable-gpu";
  const changedArgs = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedArgs.status, 1);
  assert.match(changedArgs.stderr, /score-only continuation is stale or unavailable/);
  delete env.CRACKTRO_SHOOT_CHROME_ARGS;

  env.CRACKTRO_NODE_MODULES = join(cwd, "alternate-node-modules");
  const changedPlaywright = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedPlaywright.status, 1);
  assert.match(changedPlaywright.stderr, /score-only continuation is stale or unavailable/);
  delete env.CRACKTRO_NODE_MODULES;

  env.CHROME_PATH = `${chrome}.changed`;
  const changedBrowser = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedBrowser.status, 1);
  assert.match(changedBrowser.stderr, /score-only continuation is stale or unavailable/);
  env.CHROME_PATH = chrome;

  write("public/shared.css", "body { color: #0969da; }\n");
  const changedSharedStyle = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedSharedStyle.status, 1);
  assert.match(changedSharedStyle.stderr, /score-only continuation is stale or unavailable/);
  write("public/shared.css", "body { color: #24292f; }\n");

  const neighbour = read("slides/first-idea.md");
  edit("slides/first-idea.md", "### One clear idea", "### Your story — tokens expire");
  const changedStory = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(changedStory.status, 1);
  assert.match(changedStory.stderr, /FAIL story-check: .*heading starts with band title "Your story"/);
  assert.doesNotMatch(changedStory.stdout, /PASS score-only:/);
  write("slides/first-idea.md", neighbour);

  const cache = JSON.parse(read(".cracktro-work/finish/title.json"));
  const frame = cache.artifacts.files.find(([file]) => /step-\d+\.png$/.test(file));
  assert.ok(frame, "cache includes full-resolution frames");
  rmSync(frame[0]);
  const missingFrame = run("title", "--scores-only", "--scores", scoresOnly);
  assert.equal(missingFrame.status, 1);
  assert.match(missingFrame.stderr, /score-only continuation is stale or unavailable/);

  const story = ".cracktro-work/stories/title.json";
  const scores = ".cracktro-work/rank/title.json";
  for (const dir of ["stories", "rank"]) mkdirSync(join(cwd, ".cracktro-work", dir), { recursive: true });
  const dossier = JSON.parse(readFileSync(here("../story/examples/delight.json"), "utf8"));
  write(story, JSON.stringify({ ...dossier, id: "title" }));
  write(scores, JSON.stringify([{ id: "title", scores: full }]));
  edit("slides/title.md", "New opening.", "Shared draft.");
  const shared = run("title", "--shared", "--story", story, "--scores", scores);
  assert.equal(shared.status, 0, shared.stderr || shared.stdout);
  assert.match(shared.stdout, /^SKIP reading: shared checkout/m);
  assert.match(shared.stdout, /handoff only: .*rank.*title\.json.*stories.*title\.json/);
  assert.match(shared.stdout, /PASS title 100\/100\n$/);
  assert.equal(read("public/talk/captions.js"), captions);
  assert.doesNotMatch(read("slides/title.md"), /#### Rank/);
  assert.equal(execFileSync("git", ["ls-files"], { cwd, encoding: "utf8" }), "");

  const sharedContinuation = run("title", "--scores", scores);
  assert.equal(sharedContinuation.status, 0, sharedContinuation.stderr || sharedContinuation.stdout);
  assert.match(sharedContinuation.stdout, /^PASS reading:/m);
  assert.match(sharedContinuation.stdout, /^PASS verify:/m);
  assert.match(read("public/talk/captions.js"), /Shared draft/);

  write(scores, JSON.stringify({ id: "title", scores: { ...full, thesis: 0, arc: 0 }, why: "No thesis or arc." }));
  const low = run("title", "--shared", "--scores", scores);
  assert.equal(low.status, 1);
  assert.match(low.stdout, /^PASS score-only: unchanged verified artifacts for #title/m);
  assert.match(low.stderr, /^FAIL rank-total: .*below the required 80/m);
  assert.doesNotMatch(low.stdout, /Commit candidates|PASS title/);
});
