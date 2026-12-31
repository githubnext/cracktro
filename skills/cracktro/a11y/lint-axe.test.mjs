import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findChrome } from "../perf/perf.mjs";
import { loadPlaywright } from "../verify/shoot.mjs";
import { resolveAxePath } from "./axe-path.mjs";
import { DIALOGS, axeTags, focusOrderFindings, formatReport, HELP, mergeRules, parseCLI, run } from "./lint-axe.mjs";

const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");
const stop = (label, left, top, inStage = false) => ({ label, inStage, left, top, bottom: top + 30 });

test("axe CLI parses URL or --serve/--root options without launching a browser", () => {
  assert.deepEqual(parseCLI(["--help"]), { help: true });
  assert.match(HELP, /--serve/);
  const byUrl = parseCLI(["https://axe.test/deck/", "--aaa", "--best-practice", "--json", "--timeout", "5000"]);
  assert.equal(byUrl.url.href, "https://axe.test/deck/");
  assert.deepEqual([byUrl.aaa, byUrl.bestPractice, byUrl.json, byUrl.timeout], [true, true, true, 5000]);
  const served = parseCLI(["--serve", "--root", "/tmp/nested"]);
  assert.equal(served.serve, true);
  assert.equal(served.root, resolve("/tmp/nested"));
  assert.equal(served.url, undefined);
  assert.throws(() => parseCLI(["https://axe.test/", "--serve"]), /either a deck URL or --serve/);
  assert.throws(() => parseCLI(["https://axe.test/", "--root", "/tmp"]), /--root requires --serve/);
  assert.throws(() => parseCLI(["file:///tmp/index.html"]), /HTTP\(S\)/);
  assert.throws(() => parseCLI(["https://axe.test/", "--timeout", "0"]), /positive integer/);
});

test("axe lint opens each dialog through its runtime accessible names", () => {
  for (const [state, buttonName, dialogName] of DIALOGS) {
    const named = runtime.includes(`"aria-label": ${JSON.stringify(buttonName)}`) || runtime.includes(`}, ${JSON.stringify(buttonName)});`);
    assert.ok(named, `${state}: no runtime button "${buttonName}"`);
    assert.ok(runtime.includes(JSON.stringify(dialogName)), `${state}: no runtime dialog "${dialogName}"`);
  }
});

test("axe lint targets WCAG 2.2 AA by default and opts into AAA and best practices", () => {
  assert.deepEqual(axeTags(), ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
  assert.ok(axeTags({ aaa: true }).includes("wcag22aaa"));
  assert.ok(axeTags({ bestPractice: true }).includes("best-practice"));
});

test("merged results keep each rule's first failing step per target and its WCAG criteria", () => {
  const rule = (...targets) => ({ id: "list", impact: "serious", tags: ["cat.structure", "wcag2a", "wcag131"], help: "Lists", nodes: targets.map(t => ({ target: [t], failureSummary: "Fix" })) });
  const merged = mergeRules([], [rule("ol.a")], 0);
  mergeRules(merged, [rule("ol.a", "ol.b")], 2);
  assert.equal(merged.length, 1);
  assert.deepEqual(merged[0].criteria, ["wcag131"]);
  assert.deepEqual(merged[0].nodes.map(n => [n.target[0], n.step]), [["ol.a", 0], ["ol.b", 2]]);
});

test("focus order flags chrome that Tabs backwards and ignores slide content", () => {
  const dock = [stop("Zoom", 600, 670), stop("Boxes", 640, 670), stop("Arrows", 680, 670), stop("Notes", 900, 670)];
  assert.deepEqual(focusOrderFindings(dock, 1280), []);
  assert.deepEqual(focusOrderFindings([stop("Top", 10, 600), ...dock], 800), [], "a row below follows the row above");
  // slide content may run in columns; a stage stop between two chrome stops does not break the row
  assert.deepEqual(focusOrderFindings([dock[0], stop("Card", 900, 100, true), dock[1]], 1280), []);

  const scrambled = [dock[3], dock[0], dock[2], dock[1]];
  assert.deepEqual(focusOrderFindings(scrambled, 1280).map(n => n.target), [["Notes", "Zoom"], ["Arrows", "Boxes"]]);
  assert.match(focusOrderFindings([stop("Below", 10, 670), stop("Above", 10, 600)], 600)[0].failureSummary, /600px .*above it/);
});

test("report counts violating rules and lists review-only states", () => {
  const report = formatReport({ axe: "4.11.1", states: [
    { state: "page", violations: [], incomplete: [{ id: "x" }] },
    { state: "focus-order", violations: [{ id: "cracktro-focus-order", impact: "moderate", criteria: ["wcag243"], help: "Order",
      nodes: [{ target: ["A", "B"], failureSummary: "back to B" }] }], incomplete: [] },
  ] });
  assert.match(report, /page: 0 violation\(s\), 1 to review/);
  assert.match(report, /A >> B — back to B/);
  assert.match(report, /1 rule violation\(s\)\.$/);
});

test("lint-axe --serve --root preserves an explicit standalone deck inside an ancestor layout", async t => {
  const root = mkdtempSync(join(tmpdir(), "axe-explicit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const demo = join(root, "demo");
  const study = join(root, "examples", "study");
  mkdirSync(join(root, ".github"), { recursive: true });
  mkdirSync(shared, { recursive: true });
  mkdirSync(demo, { recursive: true });
  mkdirSync(study, { recursive: true });
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: demo\nserve: .\n---\n# Ancestor\n");
  writeFileSync(join(shared, "runtime.js"), "// shared runtime");
  writeFileSync(join(demo, "index.html"), "<!doctype html><title>Ancestor</title>");
  writeFileSync(join(study, "index.html"), '<!doctype html><title>Study</title><script type="module" src="../../shared/runtime.js"></script>');

  let servedUrl, html, sharedJs;
  const { exitCode } = await run(parseCLI(["--serve", "--root", study]), {
    axePath: "stub-axe.js",
    async withPage({ url }, visit) {
      servedUrl = url;
      html = await (await fetch(url)).text();
      sharedJs = await (await fetch(new URL("../../shared/runtime.js", url))).text();
      return visit(null, []);
    },
    async lint() { return { axe: "stub", tags: [], states: [] }; },
  });
  assert.equal(exitCode, 0);
  assert.equal(new URL(servedUrl).pathname, "/examples/study/");
  assert.match(html, /<title>Study<\/title>/);
  assert.equal(sharedJs, "// shared runtime");
});

test("@browser lint-axe --serve --root scans an explicit standalone deck inside an ancestor layout", async t => {
  const executablePath = findChrome();
  if (!executablePath) return t.skip("No Chrome/Chromium found (set CHROME_PATH).");
  const axePath = resolveAxePath();
  if (!axePath) return t.skip("axe-core is not installed.");
  try { await loadPlaywright(); }
  catch (error) { return t.skip(`Playwright is unavailable: ${error.message}`); }

  const skillDir = fileURLToPath(new URL("..", import.meta.url));
  const root = mkdtempSync(join(tmpdir(), "axe-browser-explicit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const shared = join(root, "shared");
  const demo = join(root, "demo");
  const study = join(root, "examples", "study");
  mkdirSync(join(root, ".github"), { recursive: true });
  mkdirSync(shared, { recursive: true });
  mkdirSync(demo, { recursive: true });
  mkdirSync(study, { recursive: true });
  cpSync(join(skillDir, "engine", "runtime.js"), join(shared, "runtime.js"));
  writeFileSync(join(root, ".github", "cracktro.md"), "---\ndeck: demo\nserve: .\n---\n# Ancestor\n");
  writeFileSync(join(demo, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Ancestor</title></head><body>
<div id="cracktro-loader">Loading</div><script type="module" src="../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "ancestor-only", build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("h1", {}, "Wrong")) }) });
  CracktroDeck.create({ themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } }, sound: false });
</script></body></html>\n`);
  writeFileSync(join(study, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Study</title></head><body>
<div id="cracktro-loader">Loading</div><script type="module" src="../../shared/runtime.js"></script>
<script type="module">
  CracktroDeck.slide({ id: "study-slide", build: ({ h }) => ({ group: "paper", el: h("section", { class: "slide" }, h("h1", {}, "Right")) }) });
  CracktroDeck.create({ themes: { paper: { light: true, base: [246, 248, 250], pattern: "none", glow: 0 } }, sound: false });
</script></body></html>\n`);

  const stdout = execFileSync(process.execPath, [
    join(skillDir, "a11y", "lint-axe.mjs"),
    "--serve", "--root", study, "--json",
  ], { encoding: "utf8" });
  const parsed = JSON.parse(stdout);
  assert.ok(parsed.axe);
  assert.equal(parsed.states.some(s => s.state === "slide:ancestor-only"), false);
});
