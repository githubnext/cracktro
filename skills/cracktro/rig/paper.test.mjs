import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkPacket, paperReport, preparePaper } from "./paper-packet.mjs";

const visual = { id: "002-01", caption: "Fig. 2: After exclusion", method: "context", layout: "", rows: [] };
const packet = { sourceDigest: "a".repeat(64), pages: [
  { page: 1, text: "Before exclusion", warningCount: 0, visuals: [] },
  { page: 2, text: "96.8% after exclusion", warningCount: 1, visuals: [visual] },
] };
const finding = { id: "E1", page: 2, locator: "Results", quote: "96.8% after exclusion", statement: "Conditional rate" };
const panel = { id: "a", takeaway: "Rate excludes some cases", evidence: ["E1"] };
const figure = { id: visual.id, panels: [panel], unresolved: "" };
const reply = { findings: [finding], figures: [figure], limitations: ["Inspect exclusions"] };

test("dump selection excludes private metadata, OCR and unselected pages, and refuses path substitutions", t => {
  const dir = mkdtempSync(join(tmpdir(), "paper-rig-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "pages"));
  const pdf = "%PDF-fixture";
  const sha256 = createHash("sha256").update(pdf).digest("hex");
  writeFileSync(join(dir, "source.pdf"), pdf);
  writeFileSync(join(dir, "pages/001.txt"), packet.pages[0].text);
  const document = { format: "pdf", sha256, location: "private.pdf" };
  const page = { page: 1, text: "pages/001.txt", warnings: ["private"], ocr: "private.ocr.txt", visuals: [] };
  const save = () => writeFileSync(join(dir, "index.json"), JSON.stringify({ document, pages: [page, { page: 2 }] }));
  save();
  assert.throws(() => preparePaper(dir, [1]), /offline/);
  document.location = "https://example.org/paper.pdf";
  save();
  assert.deepEqual(preparePaper(dir, [1]), { sourceDigest: sha256, pages: [{ ...packet.pages[0], warningCount: 1 }] });
  page.text = "../private.txt";
  save();
  assert.throws(() => preparePaper(dir, [1]), /Invalid dump page/);
});

test("paper scope is bounded before inference; no silent truncation or OCR substitution", () => {
  checkPacket(packet);
  for (const text of ["", "x".repeat(49152)]) {
    assert.throws(() => checkPacket({ ...packet, pages: [{ ...packet.pages[0], text }] }));
  }
  assert.throws(() => checkPacket({ ...packet, pages: packet.pages.toReversed() }), /ascending/);
  assert.throws(() => checkPacket({ ...packet, sourceDigest: "changed" }), /pinned/);
});

test("pin, captions and review obligations come from the dump, not the reader", () => {
  const report = paperReport(packet, { ...reply, sourceDigest: "other", figures: [{ ...figure, caption: "wrong" }] });
  assert.equal(report.sourceDigest, packet.sourceDigest);
  assert.equal(report.figures[0].caption, visual.caption);
  assert.equal(report.figures[0].image, "visuals/002-01.png");
  assert.equal(report.pages[1].warningCount, 1);
  assert.match(report.reviewRequired, /independently/);
  assert.equal(report.findings[0].provenance, "reported");
  const pending = { ...figure, panels: [], unresolved: "Cannot separate panels" };
  assert.equal(paperReport(packet, { ...reply, figures: [pending] }).figures[0].unresolved, pending.unresolved);
});

test("block missing or cross-page evidence, dropped crops and invalid panel mappings", () => {
  assert.ok(paperReport(packet, null).blocked);
  for (const findings of [[], [finding, finding], [{ ...finding, quote: "99.9%" }],
    [{ ...finding, page: 1, quote: "Before exclusion" }]]) {
    assert.ok(paperReport(packet, { ...reply, findings }).blocked);
  }
  for (const panels of [{}, [null], [], [panel, panel], [{ ...panel, evidence: ["E2"] }]]) {
    assert.ok(paperReport(packet, { ...reply, figures: [{ ...figure, panels }] }).blocked);
  }
  for (const figures of [[], [{ ...figure, id: "001-01" }], [figure, figure]]) {
    assert.ok(paperReport(packet, { ...reply, figures }).blocked);
  }
});
