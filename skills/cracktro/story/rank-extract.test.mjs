import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("./rank-extract.js", import.meta.url), "utf8");

function element({ classes = [], evidenceButton = false } = {}) {
  const classList = { contains: name => classes.includes(name) };
  return {
    classList,
    innerText: "Evidence fixture",
    textContent: "Evidence fixture",
    querySelector(selector) {
      if (selector === ".evb, .cr-evb" && evidenceButton) return { classList: { contains: () => true } };
      return null;
    },
    querySelectorAll: () => [],
    getAnimations: () => [],
  };
}

function contextFor(slides, { picture, oldPdf = false } = {}) {
  let current = -1;
  const deck = {
    list: () => slides.map(({ id }, index) => ({ id, heading: id, index })),
    slides,
    current: () => current,
    go: index => (current = index),
  };
  const window = {
    CracktroDeck: { deck: () => deck },
    CracktroPdf: { isEvidenceSlot: el =>
      el.hasAttribute?.("data-cracktro-evidence-slot") ||
      el.classList?.contains("cr-evb-slot") ||
      el.classList?.contains("evb-slot"), picture },
  };
  if (oldPdf) delete window.CracktroPdf.isEvidenceSlot;
  const canvases = {
    createElement(tag) {
      assert.equal(tag, "canvas");
      return {
        width: 0,
        height: 0,
        getContext: () => ({ fillRect() {}, drawImage() {} }),
        toDataURL: () => "data:image/jpeg;base64,fixture",
      };
    },
  };
  const sandbox = { window, document: canvases, fetch: async () => ({ ok: true }), setTimeout };
  runInNewContext(source, sandbox);
  return window.CracktroRank;
}

test("story extraction recognizes automatic and manually placed evidence buttons", async () => {
  const rank = contextFor([
    { id: "automatic", evidence: {}, el: element() },
    { id: "manual", el: element({ evidenceButton: true }) },
  ]);
  const records = await rank.extract({ settle: 0, step: 0 });
  assert.deepEqual(Array.from(records, ({ id, evidence }) => [id, evidence]), [["automatic", true], ["manual", true]]);
});

for (const oldPdf of [false, true]) {
test(`story capture excludes automatic, manual and legacy slots with ${oldPdf ? "old" : "current"} PDF`, async () => {
  let skip;
  const rank = contextFor([{
    id: "manual",
    el: element(),
  }], {
    oldPdf,
    picture: async (_el, options) => {
      skip = options.skip;
      return { src: "" };
    },
  });
  await rank.capture(["manual"], { settle: 0, step: 0 });
  const marker = (classes = [], attributes = []) => ({
    classList: { contains: name => classes.includes(name) },
    hasAttribute: name => attributes.includes(name),
  });
  assert.equal(skip(marker(["cr-evb-slot"])), true);
  assert.equal(skip(marker([], ["data-cracktro-evidence-slot"])), true);
  assert.equal(skip(marker(["evb-slot"])), true);
  assert.equal(skip(marker(["cr-evb"])), false);
  assert.equal(skip(marker()), false);
});
}
