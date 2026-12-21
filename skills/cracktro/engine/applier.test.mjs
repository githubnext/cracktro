import assert from "node:assert/strict";
import test from "node:test";
import { mountTargets } from "./applier.js";

test("a graph loop restores host variables on exit and teardown without removing host content", () => {
  const props = new Map([["--time", "9"], ["--color", "green"]]);
  const root = {
    style: {
      getPropertyValue: key => props.get(key) ?? "",
      getPropertyPriority: () => "",
      setProperty: (key, value) => props.set(key, value),
    },
  };
  const dom = mountTargets(root);
  dom.patch({ layoutVersion: 1, ops: [{ op: "styleStatic", id: 0, name: "--color", value: "red" }],
    slots: [{ slot: 0, id: 0, prop: "--time" }] });
  dom.apply(1, [2]);
  assert.equal(props.get("--time"), "2");
  assert.equal(props.get("--color"), "red");
  dom.patch({ layoutVersion: 2, ops: [], slots: [] });
  assert.equal(props.get("--time"), "9");
  dom.clear();
  assert.equal(props.get("--color"), "green");
});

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
