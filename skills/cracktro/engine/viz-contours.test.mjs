import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
const { segments, fill } = createRequire(import.meta.url)("./viz-contours.js");

function area(polygons) {
  return polygons.reduce((sum, ring) => sum + ring.reduce((a, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return a + (x * v - y * u) / 2;
  }, 0), 0);
}

test("contours agree at shared edges and filled cells exactly tile a linear half plane", () => {
  const values = [[0, 4, 8], [1, 5, 9], [2, 6, 10]];
  const lines = segments(values, 3);
  assert.deepEqual(lines, [[[.75, 0], [.5, 1]], [[.5, 1], [.25, 2]]]);
  assert.equal(area(fill(values, 3)), 3);
  assert.deepEqual(segments([[0, 0], [0, 0]], 0), []);
  assert.equal(area(fill([[0, 0], [0, 0]], 0)), 1);
  assert.deepEqual(fill([[-1, 0], [-1, -1]], 0), []);
});

test("all 16 sign patterns and both saddle topologies conserve complementary area", () => {
  for (let mask = 0; mask < 16; mask++) {
    for (const magnitudes of [[1, 1, 1, 1], [100, 2, 2, .01], [1, 2, 1, 5]]) {
      const [a,b,c,d] = magnitudes.map((v, i) => mask & 1 << i ? v : -v);
      const sum = area(fill([[a,b],[c,d]], 0)) + area(fill([[-a,-b],[-c,-d]], 0));
      assert.ok(Math.abs(sum - 1) < 1e-12);
    }
  }
  assert.equal(fill([[100,-2],[-2,.01]], 0).length, 2);
  const cross = segments([[1,-1],[-1,1]], 0);
  assert.equal(cross.length, 4);
  for (const [, center] of cross) assert.deepEqual(center, [.5,.5]);
  for (const bad of [[], [[1,2]], [[1,2],[1]], [[0,0],[1,Infinity]], [[1,2],[0,null]]])
    assert.throws(() => segments(bad, 0), RangeError);
});

test("level edges stay on the grid, split at junctions and never enclose a phantom triangle", () => {
  for (const sign of [1, -1]) {
    const corner = [[0, 0], [0, sign]];
    assert.deepEqual(segments(corner, 0), [[[0, 0], [1, 0]], [[0, 0], [0, 1]]]);
    assert.equal(area(fill(corner, 0)), sign > 0 ? 1 : 0);
    const fork = [[0, 0], [sign, -sign]];
    assert.equal(area(fill(fork, 0)), .5);
    assert.equal(segments(fork, 0).length, 3);
    assert.equal(segments([[sign, 0, sign], [sign, 0, sign]], 0).length, 1);
  }
  const grid = [[3, -5], [-9, 15]];
  assert.equal(segments(grid, 0).length, 4);
  assert.equal(area(fill(grid, 0)), .5625);
});
