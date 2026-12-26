import assert from "node:assert/strict";
import { test } from "node:test";
import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { layout } from "./pdf-layout.mjs";

const view = { width: 400, height: 300, userUnit: 1, transform: [1, 0, 0, 1, 0, 0] };

function text(str, x, top) {
  return { str, width: str.length * 5, height: 10, transform: [10, 0, 0, 10, x, top + 2], fontName: "F" };
}

function line(x, y, end, foot) {
  return [OPS.constructPath, [null, [[0, x, y, 1, end, foot]], [x, y, end, foot]]];
}

async function run(items, paths) {
  const page = {
    async getTextContent() { return { items, styles: { F: { ascent: 0.8, descent: -0.2 } } }; },
    async getOperatorList() {
      return { fnArray: paths.map(([op]) => op), argsArray: paths.map(([, args]) => args) };
    },
  };
  return (await layout(page, view, [])).visuals;
}

function gridLines(yValues) {
  return [
    ...yValues.map(y => line(20, y, 120, y)),
    line(20, yValues[0], 20, yValues.at(-1)),
    line(70, yValues[0], 70, yValues.at(-1)),
    line(120, yValues[0], 120, yValues.at(-1)),
  ];
}

function partialLines(yValues) {
  return yValues.map(y => line(20, y, 120, y));
}

test("table context keeps trailing rows and ignores captions in another column", async () => {
  const visuals = await run([
    text("Table 1: Results", 20, 50),
    ...[110, 130, 150, 170, 190].flatMap((y, i) => [
      text(`Group ${i}`, 25, y - 5),
      text(`Rate ${i}`, 75, y - 5),
    ]),
    text("Figure 2: unrelated right column", 220, 145),
  ], gridLines([100, 120, 140, 160, 180, 200]));

  assert.deepEqual(visuals[0].rows, [
    ["Group 0", "Rate 0"], ["Group 1", "Rate 1"], ["Group 2", "Rate 2"],
    ["Group 3", "Rate 3"], ["Group 4", "Rate 4"],
  ]);
});

test("a caption in another column does not hide trailing table text", async () => {
  const visuals = await run([
    text("Table 1: Results", 20, 50),
    text("Group", 25, 105),
    text("Rate", 75, 105),
    text("Control", 25, 125),
    text("72%", 75, 125),
    text("Figure 2: unrelated right column", 220, 155),
    text("Trailing row: 68%", 25, 170),
  ], partialLines([100, 120, 140]));

  assert.equal(visuals[0].method, "context");
  assert.equal(visuals[0].bbox[0], 0, "use the wider context crop");
  assert.match(visuals[0].layout, /Trailing row: 68%/);
});

test("a distant continuation after a nearby note uses the wider crop", async () => {
  const visuals = await run([
    text("Table 1: Results", 20, 50),
    text("Group", 25, 105),
    text("Rate", 75, 105),
    text("Control", 25, 125),
    text("72%", 75, 125),
    text("Note", 25, 145),
    text("Trailing row: 68%", 25, 165),
  ], partialLines([100, 120, 140]));

  assert.equal(visuals[0].method, "context");
  assert.equal(visuals[0].bbox[0], 0, "use the wider context crop");
  assert.match(visuals[0].layout, /Trailing row: 68%/);
});
