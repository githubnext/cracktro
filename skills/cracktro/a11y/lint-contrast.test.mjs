import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastFindings, contrastSchemes } from "./lint-contrast.mjs";

const node = (target, data, failureSummary = "Review the background") => ({
  target: [target], any: [{ data }], failureSummary,
});
const colors = { fgColor: "#777777", bgColor: "#ffffff" };
const rules = (...nodes) => [{ nodes }];

test("selects both schemes or an explicit scheme without treating typos as a mode", () => {
  assert.deepEqual(contrastSchemes("both"), ["light", "dark"]);
  assert.deepEqual(contrastSchemes("dark"), ["dark"]);
  assert.throws(() => contrastSchemes("dakr"), /--scheme/);
});

test("contrast lint reports measured failures at the applicable text size threshold", () => {
  const report = contrastFindings({
    violations: rules(
      node(".small", { ...colors, contrastRatio: 4.47, expectedContrastRatio: "4.5:1" }),
      node(".large", { ...colors, contrastRatio: 2.99, expectedContrastRatio: "3:1" }),
      node(".boundary", { ...colors, contrastRatio: 4.5, expectedContrastRatio: "4.5:1" }),
    ),
    incomplete: [],
  }, 2);
  assert.deepEqual(report, {
    violations: [
      { step: 2, target: [".small"], ratio: 4.47, minimum: 4.5, foreground: "#777777", background: "#ffffff" },
      { step: 2, target: [".large"], ratio: 2.99, minimum: 3, foreground: "#777777", background: "#ffffff" },
    ],
    incomplete: [],
  });
});

test("measured 1:1 contrast fails even when axe marks it incomplete; unknown backgrounds need review", () => {
  const report = contrastFindings({
    violations: [],
    incomplete: rules(
      node(".same-color", { ...colors, fgColor: "#ffffff", contrastRatio: 1, expectedContrastRatio: "4.5:1", messageKey: "equalRatio" }),
      node(".canvas", { contrastRatio: 0, expectedContrastRatio: "4.5:1", messageKey: "imgNode" }),
      node(".one-character", { ...colors, contrastRatio: 4.47, expectedContrastRatio: "4.5:1", messageKey: "shortTextContent" }),
    ),
  }, 0);
  assert.deepEqual(report.violations.map(({ target, ratio }) => [target[0], ratio]), [[".same-color", 1]]);
  assert.deepEqual(report.incomplete, [
    { step: 0, target: [".canvas"], reason: "Review the background" },
    { step: 0, target: [".one-character"], reason: "Review the background" },
  ]);
});
