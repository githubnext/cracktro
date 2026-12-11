import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DIALOGS, axeTags, focusOrderFindings, formatReport, mergeRules } from "./lint-axe.mjs";

const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");
const stop = (label, left, top, inStage = false) => ({ label, inStage, left, top, bottom: top + 30 });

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
