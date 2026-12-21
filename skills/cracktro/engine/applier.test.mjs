import assert from "node:assert/strict";
import test from "node:test";
import { mountTargets } from "./applier.js";

test("ordered creates and edits bind only current slots and skip unchanged values", () => {
  const writes = [];
  const root = {
    ownerDocument: { createElement: tag => ({ tag, style: { setProperty: (...args) => writes.push(args) } }) },
    insertBefore(node, before) { assert.equal(before, null); this.child = node; },
  };
  const dom = mountTargets(root);
  dom.patch({
    layoutVersion: 2,
    ops: [
      { op: "create", id: 1, tag: "div", parent: 0 },
      { op: "class", id: 1, className: "updated" },
      { op: "styleStatic", id: 1, name: "color", value: "red" },
    ],
    slots: [{ slot: 0, id: 1, prop: "--x" }],
  });
  assert.equal(root.child.className, "updated");
  for (const [version, value] of [[1, 5], [2, 0], [2, 0], [3, 4], [2, -1]])
    dom.apply(version, Float32Array.of(value));
  assert.deepEqual(writes, [["color", "red"], ["--x", "0"], ["--x", "-1"]]);
});
