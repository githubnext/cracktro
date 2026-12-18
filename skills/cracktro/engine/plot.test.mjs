import assert from "node:assert/strict";
import { test } from "node:test";
import plot from "./plot.js";

test("CSS heights and SVG coordinates share tick values and reference geometry", () => {
  const css = plot.linear([0, 16], [0, 100]);
  const svg = plot.linear([0, 16], [360, 40]);
  assert.deepEqual(css.reference(5.5), { value: 5.5, position: 34.375 });
  assert.equal(svg.position(5.5), 250);
  assert.deepEqual(svg.ticks(4), css.ticks(4).map(({ value, position }) =>
    ({ value, position: 360 - position * 3.2 })));
});

test("ticks follow domain order, include both endpoints and do not clamp references", () => {
  const scale = plot.linear([3, -1]);
  assert.deepEqual(scale.ticks(2), [
    { value: 3, position: 0 }, { value: 1, position: 0.5 }, { value: -1, position: 1 },
  ]);
  assert.equal(scale.position(-2), 1.25);
});

test("invalid scales, positions and tick counts fail before rendering", () => {
  for (const domain of [[1, 1], [0], [0, Infinity], [0, "2"]]) {
    assert.throws(() => plot.linear(domain), /domain/);
  }
  assert.throws(() => plot.linear([1, 2], [NaN, 0]), /range/);
  const scale = plot.linear([0, 1]);
  assert.throws(() => scale.reference(null), /finite/);
  for (const count of [0, 1.5, 1001]) assert.throws(() => scale.ticks(count), /intervals/);
});
