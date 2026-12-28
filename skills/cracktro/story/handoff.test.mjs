import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { reconcileHandoff, validateHandoff } from "./handoff.mjs";

const sha = n => String(n).repeat(40);
const slide = (id, reading) => `### ${id.toUpperCase()} {#${id}}
#### Summary
Summary for ${id}.
#### Keywords
${id}
#### Captions
- First turn.
- Second turn.
${reading ? `#### Reading\n[{"type":"text","text":"More context."}]\n` : ""}#### Visualization
slide-type: data
`;

function fixture(t, { includeB = true, staleCaptions = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "cracktro-handoff-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const deck = join(root, "talk");
  mkdirSync(join(deck, "deck"), { recursive: true });
  const ids = includeB ? ["a", "b"] : ["a"];
  writeFileSync(join(deck, "deck.js"), "// shared deck\n");
  if (staleCaptions) writeFileSync(join(deck, "captions.js"), "window.CracktroCaptions = {};\n");
  writeFileSync(join(deck, "index.html"), [
    ...ids.map(id => `<script type="module" src="./deck/${id}.js"></script>`),
    '<script type="module" src="./deck.js"></script>',
  ].join("\n"));
  writeFileSync(join(deck, "deck", "a.js"), "// A\n");
  if (includeB) writeFileSync(join(deck, "deck", "b.js"), "// B\n");
  writeFileSync(join(deck, "slides.md"), slide("a", true) + (includeB ? slide("b", false) : ""));
  return { root, deck, slidesFile: join(deck, "slides.md") };
}

const handoff = ({ integrated = sha(1), pushed = sha(1), partialSave = false, includeB = true } = {}) => ({
  version: 1,
  lastIntegratedRevision: integrated,
  lastPushedRevision: pushed,
  plannedSlides: ["a", "b", "c"],
  activeSlide: includeB ? "b" : null,
  unfinished: includeB ? ["Add B's Reading equivalent, then verify it."] : [],
  checksOwed: ["Run the story and build checks on the integrated revision."],
  partialSave,
  verified: {
    a: { revision: integrated, result: "pass", checks: ["reading", "story"] },
  },
});

test("reconciles verified, partial and planned-only slides without editing the checkout", t => {
  const f = fixture(t);
  const before = [
    f.slidesFile,
    join(f.deck, "index.html"),
    join(f.deck, "deck", "a.js"),
    join(f.deck, "deck", "b.js"),
  ].map(path => [path, readFileSync(path, "utf8")]);
  const args = { ...f, head: sha(1), dirty: false };
  const first = reconcileHandoff(handoff(), args);
  const second = reconcileHandoff(handoff(), args);
  assert.deepEqual(second, first, "reconciliation is deterministic and idempotent");
  assert.deepEqual(first.plannedSlides.map(item => [item.id, item.state]), [
    ["a", "integrated-and-verified"],
    ["b", "partially-integrated"],
    ["c", "planned-only"],
  ]);
  assert.deepEqual(first.plannedSlides[1].missing, ["Reading equivalent required by the declared visualization"]);
  assert.equal(first.checkout.integratedRevisionConfirmedPushed, true);
  assert.deepEqual(first.warnings, []);
  assert.deepEqual(
    before.map(([path]) => [path, readFileSync(path, "utf8")]),
    before,
    "the command does not mutate slide sources or registration",
  );
});

test("stale generated captions prevent a verified status", t => {
  const f = fixture(t, { staleCaptions: true });
  const result = reconcileHandoff(handoff(), { ...f, head: sha(1), dirty: false });
  assert.match(result.warnings.join("\n"), /stale source captions\.js/);
  assert.equal(result.plannedSlides.find(item => item.id === "a").state, "integrated-but-unverified");
  assert.ok(result.plannedSlides[0].verificationReasons.includes("generated source captions are stale"));
});

test("duplicate slide registrations are flagged instead of treated as integrated", t => {
  const f = fixture(t);
  const index = join(f.deck, "index.html");
  writeFileSync(index, `${readFileSync(index, "utf8")}\n<script type="module" src="./deck/a.js"></script>`);
  const result = reconcileHandoff(handoff(), { ...f, head: sha(1), dirty: false });
  assert.match(result.warnings.join("\n"), /duplicate registration for deck\/a\.js/);
  assert.equal(result.plannedSlides.find(item => item.id === "a").state, "partially-integrated");
});

test("an older checkout reports its revision mismatch and does not claim missing local slide work", t => {
  const f = fixture(t, { includeB: false });
  const result = reconcileHandoff(handoff({ integrated: sha(2), pushed: sha(1), includeB: false }), {
    ...f,
    head: sha(1),
    dirty: false,
  });
  assert.equal(result.checkout.matchesLastIntegratedRevision, false);
  assert.equal(result.checkout.integratedRevisionConfirmedPushed, false);
  assert.equal(result.plannedSlides.find(item => item.id === "b").state, "planned-only");
  assert.equal(result.plannedSlides.find(item => item.id === "a").verification, "unknown-or-stale");
});

test("an explicitly partial save cannot claim slide verification", t => {
  const f = fixture(t);
  const result = reconcileHandoff(handoff({ partialSave: true }), { ...f, head: sha(1), dirty: false });
  assert.equal(result.checkpoint.partialSave, true);
  assert.equal(result.plannedSlides.find(item => item.id === "a").state, "integrated-but-unverified");
});

test("reports uncommitted local work separately and does not verify a dirty checkout", t => {
  const f = fixture(t);
  const result = reconcileHandoff(handoff(), { ...f, head: sha(1), dirty: true });
  assert.equal(result.checkout.workingTreeDirty, true);
  assert.match(result.checkout.localWorkNote, /fresh checkout cannot see them/);
  assert.equal(result.plannedSlides.find(item => item.id === "a").state, "integrated-but-unverified");
});

test("validates checkpoint IDs, revisions and per-slide evidence", () => {
  const valid = handoff();
  assert.equal(validateHandoff(valid), valid);
  assert.throws(() => validateHandoff({ ...valid, plannedSlides: ["a", "a"] }), /unique lowercase kebab-case/);
  assert.throws(() => validateHandoff({ ...valid, lastIntegratedRevision: "short" }), /full 40- or 64-character/);
  assert.throws(() => validateHandoff({ ...valid, activeSlide: "not-planned" }), /id from plannedSlides/);
});

test("the CLI prints a JSON report from a clean committed checkout", t => {
  const f = fixture(t);
  execFileSync("git", ["init", "--quiet", f.root]);
  execFileSync("git", ["add", "talk/deck.js", "talk/index.html", "talk/deck/a.js", "talk/deck/b.js", "talk/slides.md"], { cwd: f.root });
  execFileSync("git", [
    "-c", "user.name=Fixture",
    "-c", "user.email=fixture@example.test",
    "-c", "commit.gpgsign=false",
    "-c", "core.hooksPath=/dev/null",
    "commit", "--quiet", "-m", "fixture",
  ], { cwd: f.root });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: f.root, encoding: "utf8" }).trim();
  const checkpoint = join(tmpdir(), `cracktro-handoff-${process.pid}.json`);
  t.after(() => rmSync(checkpoint, { force: true }));
  writeFileSync(checkpoint, JSON.stringify(handoff({ integrated: head, pushed: head })));

  const cli = execFileSync(process.execPath, [
    fileURLToPath(new URL("./handoff.mjs", import.meta.url)),
    "--handoff", checkpoint,
    "--root", f.root,
    "--deck", "talk",
    "--slides", "talk/slides.md",
  ], { cwd: f.root, encoding: "utf8" });
  const report = JSON.parse(cli);
  assert.equal(report.checkout.workingTreeDirty, false);
  assert.equal(report.plannedSlides[0].state, "integrated-and-verified");
});
