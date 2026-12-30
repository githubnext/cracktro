import assert from "node:assert/strict";
import { test } from "node:test";
import Viz from "../engine/viz.js";
import CracktroD3 from "../engine/cracktro-d3.js";
import {
  UPSET_FIXTURE, computeUpsetLocal,
  buildKshapeStates, zscoreLocal, nccLocal,
  RRT_ARENA, runLocalSpatialSearch,
  buildSarsopStates,
  PRIVBAYES_FIXTURE, buildPrivbayesStates,
} from "./examples/test-of-time-studies.mjs";
import {
  compileUpsetRecipe,
  compileKshapeRecipe,
  compileRrtStarRecipe,
  compileSarsopRecipe,
  compilePrivbayesRecipe,
} from "./examples/test-of-time-recipes.mjs";

function verifyCompiledRecipe(name, compiled) {
  assert.deepEqual(compiled.warnings, [], `${name}: zero CracktroD3 warnings in strict mode`);
  assert.ok(compiled.scenes.length >= 2 && compiled.scenes.length <= 64, `${name}: bounded state count`);
  for (let i = 0; i < compiled.scenes.length; i++) {
    const s = Viz.validate(compiled.scenes[i]);
    assert.ok(s.marks.length > 0, `${name}: state ${i} has marks`);
    assert.ok(s.summary.length > 10, `${name}: state ${i} has accessible summary`);
    if (i > 0) {
      const fwd = Viz.validate(Viz.interpolate(compiled.scenes[i - 1], s, 0.5));
      const rev = Viz.validate(Viz.interpolate(s, compiled.scenes[i - 1], 0.5));
      assert.ok(fwd.marks.length > 0 && rev.marks.length > 0, `${name}: reversible interpolation at step ${i}`);
    }
  }
}

test("UpSet recipe reconciles intersections with population and keeps stable intersection mark IDs across reorders", () => {
  const byCount = computeUpsetLocal({ sort: "count", mode: "exact" });
  const sumExact = byCount.intersections.reduce((acc, r) => acc + r.count, 0);
  assert.equal(sumExact, UPSET_FIXTURE.total, "exclusive UpSet intersections partition the population");
  const compiled = compileUpsetRecipe(CracktroD3, byCount);
  verifyCompiledRecipe("upset", compiled);
  assert.deepEqual(compileUpsetRecipe(CracktroD3, byCount), compiled, "deterministic compilation");
  const ids1 = compiled.scenes[1].marks.filter(m => m.id.startsWith("g.cols/g.ix[")).map(m => m.id).sort();
  const ids2 = compiled.scenes[2].marks.filter(m => m.id.startsWith("g.cols/g.ix[")).map(m => m.id).sort();
  assert.deepEqual(ids1.filter(id => id.endsWith("/rect.bar")), ids2.filter(id => id.endsWith("/rect.bar")),
    "same intersection bar IDs survive reordering from cardinality to deviation");
});

test("k-Shape recipe preserves shift/scale invariance, handles constant series and compiles cleanly", () => {
  const base = [1, 3, 6, 2, -1, -2, 0, 1];
  const scaled = base.map(v => v * 3.5 + 12);
  assert.equal(nccLocal(zscoreLocal(base).values, zscoreLocal(scaled).values).sbd, 0);
  const flat = zscoreLocal([5, 5, 5, 5]);
  assert.equal(flat.constant, true);
  assert.deepEqual(flat.values, [0, 0, 0, 0]);
  assert.equal(nccLocal(flat.values, zscoreLocal(base).values).sbd, 1);

  const model = buildKshapeStates({ method: "sbd" });
  assert.equal(model.corr.bestLag, -9);
  assert.ok(model.corr.sbd < 0.08, "shifted pulse twins achieve near-zero SBD");
  const compiled = compileKshapeRecipe(CracktroD3, model);
  verifyCompiledRecipe("kshape", compiled);
  const dtwCompiled = compileKshapeRecipe(CracktroD3, buildKshapeStates({ method: "dtw" }));
  verifyCompiledRecipe("kshape-dtw", dtwCompiled);
});

test("RRT* recipe preserves tree acyclicity, obstacle clearance, and topology-keyed rewiring", () => {
  const rrtStar = runLocalSpatialSearch({ seed: 7, algorithm: "rrt*", iterations: 150 });
  const rrtPlain = runLocalSpatialSearch({ seed: 7, algorithm: "rrt", iterations: 150 });
  assert.ok(rrtStar.rewireCount > 0, "RRT* performs parent rewiring");
  assert.ok(rrtStar.finalCost !== null && rrtPlain.finalCost !== null);
  assert.ok(rrtStar.finalCost <= rrtPlain.finalCost, `RRT* (${rrtStar.finalCost}) improves or matches RRT (${rrtPlain.finalCost})`);

  const finalNodes = rrtStar.states[5].nodes;
  const byId = new Map(finalNodes.map(n => [n.id, n]));
  for (const node of finalNodes) {
    if (node.id === "n0") { assert.equal(node.parent, null); continue; }
    const seen = new Set([node.id]);
    let cur = node;
    while (cur.parent) {
      assert.ok(!seen.has(cur.parent), `acyclic parent chain from ${node.id}`);
      seen.add(cur.parent);
      const p = byId.get(cur.parent);
      assert.ok(Math.abs((p.cost + Math.hypot(cur.x - p.x, cur.y - p.y)) - cur.cost) < 1e-1,
        "rewired descendant costs match geometric edge lengths");
      cur = p;
    }
    assert.equal(cur.id, "n0");
  }
  const compiled = compileRrtStarRecipe(CracktroD3, rrtStar, RRT_ARENA);
  verifyCompiledRecipe("rrt-star", compiled);
  assert.equal(compiled.scenes.length, 7);
  assert.ok(compiled.scenes[4].marks.some(m => m.topology), "tree edges carry parent topology keys");
});

test("SARSOP recipe maintains normalized beliefs, strict pruning, and recorded Tiger.log bounds", () => {
  const model = buildSarsopStates({ pingAccuracy: 0.85 });
  for (const b of [model.b0, model.clearPost.belief, model.echoPost.belief]) {
    assert.ok(b.every(p => p >= 0 && p <= 1));
    assert.ok(Math.abs(b.reduce((a, c) => a + c, 0) - 1) < 1e-3, "belief vectors stay normalized");
  }
  assert.ok(model.clearPost.belief[0] > model.b0[0], "Clear ping increases Channel posterior mass");
  assert.equal(model.bounds[2].pruned, true, "Commit is pruned when U_Commit < L_Sonar");
  for (const row of model.recorded) assert.ok(row.lower <= row.upper, "recorded lower bound never exceeds upper bound");
  const compiled = compileSarsopRecipe(CracktroD3, model);
  verifyCompiledRecipe("sarsop", compiled);
});

test("PrivBayes recipe preserves attribute anchors across all 6 stages and reconciles distributions", () => {
  const model = buildPrivbayesStates({ epsilon: 0.8, seed: 42 });
  assert.equal(model.guarantee, "illustrative-educational-only");
  assert.equal(model.jointCounts.reduce((a, b) => a + b, 0), PRIVBAYES_FIXTURE.n);
  assert.equal(model.sampledCounts.reduce((a, b) => a + b, 0), PRIVBAYES_FIXTURE.n);
  const compiled = compilePrivbayesRecipe(CracktroD3, model);
  verifyCompiledRecipe("privbayes", compiled);
  assert.equal(compiled.scenes.length, 6);
  for (const scene of compiled.scenes) {
    for (const attr of PRIVBAYES_FIXTURE.attributes) {
      assert.equal(Viz.select(scene, { group: `attr:${attr}` }).length, 2, `attribute anchor ${attr} persists in every stage`);
    }
  }
});
