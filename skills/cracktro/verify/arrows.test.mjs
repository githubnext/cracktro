import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { arrowHead, lintArrows, lintSource, parseCLI, parsePath, run } from "./arrows.mjs";

const lint = (...ds) => lintArrows(ds.map(d => ({ d })));

test("a head skewed off a curve's end tangent is reported with a symmetric fix", () => {
  // The #steps-before-slides arc before its fix: the curve lands steeply but the head points down-right.
  const [finding, ...rest] = lint("M392 146C470 20 902 20 980 146", "M961 128L980 146L986 120");
  assert.equal(rest.length, 0);
  assert.equal(finding.problem, "skewed");
  assert.ok(finding.skew > 14 && finding.skew < 16, String(finding.skew));
  assert.deepEqual(lint("M392 146C470 20 902 20 980 146", finding.suggestion), []);
});

test("aligned heads pass across straight, curved, relative, closed and start-point arrows", () => {
  assert.deepEqual(lint("M930 230V142M914 160L930 142L946 160"), []);
  assert.deepEqual(lint("M1114 294C1330 294 1440 262 1440 142M1424 160L1440 142L1456 160"), []);
  assert.deepEqual(lint("m10 10 h100", "M98 4l12 6-12 6z"), []);
  assert.deepEqual(lint("M200 50 Q150 0 100 50", arrowHead([100, 50], [-50, 50], 16)), []);
  assert.deepEqual(lint("M100 50 H300", "M112 38L100 50L112 62"), [], "head on the shaft's start");
});

test("a head that misses its shaft end or straddles nothing is reported", () => {
  assert.equal(lint("M0 50H100", "M108 40L120 50L108 60")[0].problem, "detached");
  assert.equal(lint("M0 50H100", "M88 40L100 50L96 38")[0].problem, "skewed", "both wings on one side");
  assert.deepEqual(lint("M0 50H100", "M88 140L100 150L88 160"), [], "an unrelated chevron far away");
  assert.deepEqual(lint("M120 40V440H900"), [], "an L-shaped axis is not a head");
});

test("source extraction skips placeholders, transforms and opted-out heads", () => {
  const src = `
    const shape = '<path d="M0 50H100"/><path class="tip" d="M88 40L100 50L88 44" data-cracktro-arrow="ignore"/>';
    x = \`<path d="M0 0H\${w}"/><path transform="rotate(9)" d="M88 40L100 50L88 44"/>\`;
    y = '<path class="ln" d="M0 90H100"/>\\n<path d="M88 80L100 90L95 70"/>';`;
  const findings = lintSource(src);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].line, 4);
});

test("path parsing handles implicit commands and smooth curves", () => {
  const [a, b] = parsePath("M19 19 6 6M6 6c10 0 10 10 20 10s10 10 20 10");
  assert.deepEqual(a.segs[0].end, [6, 6]);
  assert.deepEqual(b.segs[1].pts[0], [36, 16]);
  assert.deepEqual(b.segs.at(-1).end, [46, 26]);
  assert.match(arrowHead([0, 0], [1, 0], 10, 60), /^M-8\.7 5L0 0L-8\.7 -5$/);
});

test("source extraction checks literal paths in DOM-built artwork", () => {
  const src = `s("path", { class: "ln", d: "M0 50H100" });
s("path", { d: "M88 40L100 50L96 38" })
s("path", { d: "M88 40L100 50L96 38", "data-cracktro-arrow": "ignore" })
s("path", { d: "M88 40L100 50L96 38", transform: "rotate(9)" })`;
  assert.deepEqual(lintSource(src).map(f => f.line), [2]);
});

test("the starter deck has no broken arrows", async () => {
  const lines = [];
  assert.equal(await run([fileURLToPath(new URL("../starter", import.meta.url))], l => lines.push(l)), 0, lines.join("\n"));
});

test("CLI help, arguments and exit codes", () => {
  const script = fileURLToPath(new URL("./arrows.mjs", import.meta.url));
  const help = spawnSync(process.execPath, [script, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /data-cracktro-arrow="ignore"/);
  assert.equal(spawnSync(process.execPath, [script], { encoding: "utf8" }).status, 2);
  assert.throws(() => parseCLI(["x", "--max-skew=-1"]), /nonnegative/);
  assert.equal(parseCLI(["x", "--join", "2"]).join, 2);
});
