import test from "node:test";
import assert from "node:assert/strict";
import "./phase.js";
import "./phase-models.js";
import "./phase-analysis.js";
import "./phase-render.js";

test("finite presentation budgets: 100k map iterations and 32k projected samples", t => {
  const D = globalThis.CracktroDynamics;
  const start = performance.now();
  const sweep = D.sweep("logisticMap", { parameter: "r", values: D.axis([2, 4], 400), steps: 250, keep: 32 });
  const sampled = performance.now();
  const paths = D.ensemble("hopf", { starts: D.grid([[-1, 1], [-1, 1]], 16), steps: 127 });
  const solved = performance.now();
  const view = D.render.geometry(paths);
  const drawn = performance.now();
  assert.equal(sweep.rows.flatMap(row => row.response).length, 12800);
  assert.equal(view.paths.reduce((n, path) => n + path.points.length, 0), 32768);
  t.diagnostic(`sweep ${Math.round(sampled - start)} ms; ensemble ${Math.round(solved - sampled)} ms; geometry ${Math.round(drawn - solved)} ms`);
  assert.ok(drawn - start < 10000, "bounded small demo should complete within ten seconds");
});
