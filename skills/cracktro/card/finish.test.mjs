import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { checkReceipts, simulationOwners, slideDigest } from "./handoff.mjs";
import { loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { seedSlides } from "./seed.mjs";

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

test("a minimal shell with short bands needs no simulation file for dispatch", t => {
  const { cwd } = fixture(t);
  const result = execFileSync(process.execPath, [here("./handoff.mjs"), "plan"], { cwd, encoding: "utf8" });
  assert.deepEqual(JSON.parse(result), []);
});

test("dispatch checks actual content membership before assigning a band simulation", () => {
  const slides = [{ id: "title" }, { id: "header" }, { id: "locked", frozen: "keep" },
    { id: "term", visualization: { "slide-type": "definition" } }, { id: "a" }, { id: "b" }, { id: "c" }];
  const shell = { groups: new Map(slides.map(s => [s.id, "flow"])), headers: new Set(["header"]) };
  assert.deepEqual(simulationOwners(slides.slice(0, -1), shell), []);
  assert.throws(() => simulationOwners(slides, shell), /flow: 3 content slides/);
  const band = { id: "flow", substantive: true, processes: ["requests wait"], mechanism: "queue grows",
    candidates: ["supermarket-checkouts", "canal-locks", "custom:airport"].map(metaphor => ({
      metaphor, breaks: "No routing", scores: { fidelity: 3, clarity: 3, familiarity: 3, feasibility: 3 },
    })),
    selected: "supermarket-checkouts", engine: "pipeline", prediction: "Less waiting",
    intervention: "Add a lane", observable: "Queue length", slides: ["c"] };
  const pass = { version: 1, deck: "talk", revision: "abc", bands: [band] };
  assert.deepEqual(simulationOwners(slides, shell, pass),
    [{ band: "flow", id: "c", intervention: "Add a lane", observable: "Queue length" }]);
  assert.throws(() => simulationOwners(slides, shell, { ...pass, bands: [{ ...band, slides: ["locked"] }] }), /#locked/);
  const short = { ...pass, bands: [{ ...band, substantive: false, slides: ["a"] }] };
  assert.throws(() => simulationOwners(slides, shell, short), /3 content slides/);
  assert.equal(simulationOwners(slides.slice(0, -1), shell, short)[0].id, "a");
  const still = { reason: "Proof", loss: "Cannot test the queue" };
  assert.deepEqual(simulationOwners(slides, shell, { ...pass, bands: [{ ...band, selected: undefined, still }] }), []);
  assert.throws(() => simulationOwners(slides, shell, { ...pass, bands: [{ ...band, still: {} }] }), /loss/);
});

test("approved scenes seed distinct, ordered fragments without replacing prior work", t => {
  const root = mkdtempSync(join(tmpdir(), "seed-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "slides.md");
  const scenes = ["wait", "run"].map(id => ({ slide: { id }, copy: {
    headline: `Why ${id}?`, revealHeadline: `Result for ${id}`, subhead: `Explain ${id}`, captions: [`First ${id}\n#### Rank`, `Then ${id}`],
  } }));
  assert.throws(() => seedSlides({ scenes: [scenes[0], { ...scenes[1], copy: scenes[0].copy }] }, file), /duplicate Heading/);
  assert.ok(!existsSync(file));
  seedSlides({ scenes }, file);
  const slides = loadSlides(file);
  assert.deepEqual(slides.map(s => s.heading), ["Why wait?", "Why run?"]);
  assert.deepEqual(slides.map(s => [s.id, s.summary, s.captions[0]]), [
    ["wait", "Explain wait", "First wait #### Rank"], ["run", "Explain run", "First run #### Rank"],
  ]);
  assert.throws(() => seedSlides({ scenes }, file), /Refusing to overwrite/);
});

test("existing receipts fail before browser or syntax checks and are never overwritten", t => {
  const { cwd, read, write, run } = fixture(t);
  write("title.json", "prior");
  write("public/talk/deck/title.js", "const bad = ;");
  const result = run("title", "--receipt", cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^FAIL receipt: .*fresh receipt directory/);
  assert.equal(read("title.json"), "prior");
});

test("stale receipts may be replaced after a passing run; current ones are kept", t => {
  const { cwd, read, write, run } = fixture(t);
  const layout = loadLayout(cwd);
  const slide = loadSlides(layout.slides).find(s => s.id === "title");
  write("title.json", JSON.stringify({ id: "title", status: "pass", digest: slideDigest(layout.deck, slide) }));
  const current = run("title", "--receipt", cwd);
  assert.match(current.stderr, /^FAIL receipt: .*already current/);
  const stale = JSON.stringify({ id: "title", status: "pass", digest: "old" });
  write("title.json", stale);
  write("public/talk/deck/title.js", "const bad = ;");
  const failed = run("title", "--receipt", cwd);
  assert.match(failed.stderr, /^FAIL syntax/, "a stale receipt no longer forces a fresh directory");
  assert.equal(read("title.json"), stale, "failed runs leave the stale receipt for handoff to reject");
});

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
  const result = run("title", "--receipt", cwd);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const layout = loadLayout(cwd);
  checkReceipts(layout, cwd, ["title:0"]);
  assert.throws(() => checkReceipts(layout, cwd, ["title:1"]), /expected 1 animated/);
  assert.throws(() => checkReceipts(layout, cwd, ["first-idea:0"]), /ENOENT/);
  const lines = result.stdout.trim().split("\n");
  assert.deepEqual(lines.map(l => l.split(":")[0]), [
    "PASS syntax", "PASS story-check", "SKIP evidence", "PASS verify", "PASS reading",
    "SKIP rank-total", "Commit candidates", "PASS title",
  ]);
  assert.match(lines[3], /title light ok .*title dark ok /);
  const report = JSON.parse(readFileSync(lines[3].split("; ").at(-2), "utf8"));
  assert.deepEqual(report.signals.records.map(r => r.id), ["title"]);
  assert.deepEqual(Object.keys(report.diagnose.themes), ["light", "dark"]);
  assert.ok(existsSync(report.sheets[0]));
  const title = read("slides/title.md");
  edit("slides/title.md", "### Fixture", "### Different headline");
  const mismatch = run("title", "--receipt", join(cwd, "receipts"));
  assert.match(mismatch.stderr, /match the Markdown heading to the initial runtime heading/);
  assert.ok(existsSync(join(cwd, "receipts")));
  assert.ok(!existsSync(join(cwd, "receipts/title.json")));
  write("slides/title.md", `${title}\n#### Visualization\n\nslide-type: data\ntechniques: bar-chart\ncomposition: single\nanimation: progressive-reveal\n`);
  assert.throws(() => checkReceipts(layout, cwd, ["title:0"]), /stale/);
  const brokenChart = run("title");
  assert.equal(brokenChart.status, 1);
  assert.match(brokenChart.stderr, /^FAIL verify: #title: no chart marked with data-cr-chart; .*verify\.json\n$/);
  assert.doesNotMatch(brokenChart.stdout, /PASS verify|PASS reading|Commit candidates/);
  write("slides/title.md", title);
  const captions = read("public/talk/captions.js");
  assert.match(captions, /New opening/);
  assert.doesNotMatch(captions, /Pending neighbour/);
  assert.match(lines[6], /public[\\\/]+talk[\\\/]+deck[\\\/]+title\.js.*slides[\\\/]+title\.md/);
  assert.doesNotMatch(lines[6], /captions\.js|first-idea|verify\.json/);

  execFileSync("git", ["init", "-q"], { cwd });
  write(".gitignore", ".cracktro-work/\n");
  const story = ".cracktro-work/stories/title.json";
  const scores = ".cracktro-work/rank/title.json";
  for (const dir of ["stories", "rank"]) mkdirSync(join(cwd, ".cracktro-work", dir), { recursive: true });
  const dossier = JSON.parse(readFileSync(here("../story/examples/delight.json"), "utf8"));
  write(story, JSON.stringify({ ...dossier, id: "title" }));
  const full = { thesis: 3, arc: 3, focus: 3, encoding: 3, evidence: 3, voice: 3, memorability: 3 };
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

test("@browser integration checks receipts before rebuilding Reading and running consumer CI", async t => {
  let chromium;
  try {
    chromium = await loadPlaywright();
  } catch (error) {
    return t.skip(error.message);
  }
  const chrome = findChrome() || chromium.executablePath();
  if (!existsSync(chrome)) return t.skip(`No Chromium at ${chrome}`);
  const { cwd, read, write, run } = fixture(t, chrome);
  const integrate = spec => spawnSync(process.execPath, [here("./handoff.mjs"), "integrate", cwd, spec],
    { cwd, encoding: "utf8", env: { ...process.env, TMPDIR: cwd, CHROME_PATH: chrome } });
  const result = run("title", "--shared", "--receipt", cwd);
  assert.equal(result.status, 0, result.stderr);
  const captions = "public/talk/captions.js";
  write(captions, "// stale");
  assert.equal(integrate("title:1").status, 1);
  assert.equal(read(captions), "// stale");
  const pass = integrate("title:0");
  assert.equal(pass.status, 0, pass.stderr || pass.stdout);
  assert.match(pass.stdout, /overflow: PASS/);
  assert.match(read(captions), /Welcome to this presentation/);
  assert.doesNotMatch(read("public/talk/index.html"), /https:\/\/cracktro\.local\/deck\//);
});
