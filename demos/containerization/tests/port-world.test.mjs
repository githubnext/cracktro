import assert from "node:assert/strict";
import { test } from "node:test";
import {
  animateBreakbulkPort,
  animateTerminalPort,
  createBreakbulkPortWorld,
  createContainerCadSpec,
  createContainerCadView,
  createPortWorld,
  createTerminalPortWorld,
  paintBreakbulkWarehouse,
  paintTerminalYard,
  projectBreakbulkWarehouseSnapshot,
  projectTerminalYardSnapshot,
} from "../world/port-world.js";
import * as CracktroCAD from "../../../skills/cracktro/engine/cracktrocad.js";
import { Scene } from "../../../skills/cracktro/engine/cracktro3d.js";

function assertPlainFinite(value) {
  if (typeof value === "number") assert.ok(Number.isFinite(value));
  else if (Array.isArray(value)) value.forEach(assertPlainFinite);
  else if (value !== null && typeof value === "object") {
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    Object.values(value).forEach(assertPlainFinite);
  } else assert.ok(["string", "boolean"].includes(typeof value) || value === null);
}

function nodes(objects) {
  return objects.flatMap(node => [node, ...nodes(node.children ?? [])]);
}

test("both port scenes are finite, unique, and accepted by Cracktro3D", () => {
  for (const world of [createTerminalPortWorld(), createBreakbulkPortWorld()]) {
    assertPlainFinite(world);
    const all = nodes(world.objects);
    assert.equal(new Set(all.map(node => node.id)).size, all.length);
    for (const id of ["ship-hull", "ship-deck", "quay", "crane-west", "crane-east",
      "yard", "road", "truck", "rail-bed", "rail-wagon"]) {
      assert.ok(all.some(node => node.id === id), id);
    }

    new Scene(world).sample(16 / 9);
  }
});

test("the normalized CAD detail compiles to a separate native 3D view with its framing pass", () => {
  const spec = createContainerCadSpec();
  assertPlainFinite(spec);
  assert.equal(spec.dimensions, undefined);
  assert.equal(spec.annotations, undefined);
  const ids = spec.parts.map(part => part.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("container-wall"));
  assert.ok(ids.filter(id => id.startsWith("container-corrugation-")).length >= 2);
  for (const id of ["container-corner-post", "container-corner-interface-0", "container-corner-interface-1"]) {
    assert.ok(ids.includes(id));
  }
  const compiled = CracktroCAD.compile(spec);
  const detail = createContainerCadView(CracktroCAD);
  assert.deepEqual(detail.scene, compiled.scene);
  assert.equal(detail.options.passes.length, compiled.options.passes.length);
  assert.equal(typeof detail.options.update, "function");
  assert.equal(typeof detail.options.passes[0].setup, "function");
  assert.deepEqual(compiled.labels, []);
  assert.deepEqual(compiled.annotations, []);
  const scene = new Scene(detail.scene);
  detail.options.passes[0].setup({ scene, drawList: [], width: 1600, height: 900 });
  scene.sample(16 / 9, { values: {} }, undefined, detail.options.update);
  for (const id of ids) assert.ok(scene.nodes.has(id), id);
  assert.equal(spec.parts[0].color, createPortWorld().objects.find(node => node.id === "ship-container-0-0").color);
  spec.parts[0].size[0] = 100;
  assert.notDeepEqual(spec, createContainerCadSpec());
});

test("the variants retain common framing while changing the cargo interface", () => {
  const modern = createPortWorld();
  const historic = createPortWorld({ variant: "breakbulk" });
  assert.deepEqual(modern.camera, historic.camera);
  const modernIds = nodes(modern.objects).map(node => node.id);
  const historicIds = nodes(historic.objects).map(node => node.id);
  for (const id of ["ship-container-0-0", "truck-container", "rail-container"]) {
    assert.ok(modernIds.includes(id));
    assert.ok(!historicIds.includes(id));
  }
  for (const id of ["ship-crate", "ship-sack", "ship-barrel", "warehouse-roof",
    "truck-crate", "rail-sack", "rail-barrel"]) {
    assert.ok(historicIds.includes(id));
    assert.ok(!modernIds.includes(id));
  }
});

test("worlds are independent and reject unknown variants", () => {
  const first = createPortWorld();
  const second = createPortWorld();
  assert.deepEqual(first, second);
  first.camera.position[0] = 999;
  assert.notDeepEqual(first, second);
  assert.throws(() => createPortWorld({ variant: "live" }), /variant/);
});

test("native yard meshes conserve class counts at capacity and clear stale instances", () => {
  const scene = new Scene(createTerminalPortWorld());
  const mixed = {
    yard: 6, yardCapacity: 30,
    importYard: 2, exportYard: 3, transshipmentYard: 1,
  };
  const full = { ...mixed, yard: 200, yardCapacity: 200, importYard: 200, exportYard: 0, transshipmentYard: 0 };
  const roles = ["importYard", "exportYard", "transshipmentYard"];
  const draw = units => scene.sample(16 / 9, {}, units, ({ nodes }, _frame, sample) => paintTerminalYard(nodes, sample));
  const counts = () => roles.map(role => scene.nodes.get(`yard-${role}`).count);
  for (const state of [full, mixed]) {
    const units = projectTerminalYardSnapshot(Object.freeze(state));
    assert.equal(new Set(units.map(unit => unit.position.join(","))).size, state.yard);
    draw(units);
    assert.deepEqual(counts(), roles.map(role => state[role]));
  }
  draw(undefined);
  assert.deepEqual(counts(), [0, 0, 0]);
});

test("breakbulk meshes restack across stages and port node animations follow the frame", () => {
  const breakbulkScene = new Scene(createBreakbulkPortWorld());
  const initial = projectBreakbulkWarehouseSnapshot(0, 0);
  const sorting = projectBreakbulkWarehouseSnapshot(1, 0);
  assert.notDeepEqual(initial, sorting);
  assert.notDeepEqual(initial, projectBreakbulkWarehouseSnapshot(0, 2));
  for (const [stage, units] of [[0, initial], [1, sorting], [0, initial]]) {
    breakbulkScene.sample(16 / 9, {}, units, ({ nodes }, _frame, sample) => {
      paintBreakbulkWarehouse(nodes, sample, stage);
    });
    for (const role of ["crate", "sack", "barrel"]) {
      const expected = units.filter(unit => unit.role === role);
      const row = breakbulkScene.nodes.get(`warehouse-${role}`);
      assert.ok(expected.length > 0);
      assert.equal(row.count, expected.length);
      assert.equal(row.instances[16], Math.fround(expected[0].bay === stage ? 1 : .72));
    }
  }
  animateBreakbulkPort(breakbulkScene.nodes, { values: { "--reveal-1": 0, "--reveal-2": 0 }, ambientTime: 0 });
  const startCrate = [...breakbulkScene.nodes.get("ship-crate").position];
  const startCrane = [...breakbulkScene.nodes.get("crane-west").position];
  animateBreakbulkPort(breakbulkScene.nodes, { values: { "--reveal-1": 1, "--reveal-2": 0 }, ambientTime: 1.5 });
  assert.notDeepEqual([...breakbulkScene.nodes.get("ship-crate").position], startCrate);
  assert.notDeepEqual([...breakbulkScene.nodes.get("crane-west").position], startCrane);

  const terminalScene = new Scene(createTerminalPortWorld());
  animateTerminalPort(terminalScene.nodes, { ambientTime: 0 }, { cranes: 2, craneOutage: false, railShare: .3, onVessels: 4 });
  const craneT0 = [...terminalScene.nodes.get("crane-west").position];
  animateTerminalPort(terminalScene.nodes, { ambientTime: 1.5 }, { cranes: 4, craneOutage: true, railShare: .5, onVessels: 2 });
  assert.notDeepEqual([...terminalScene.nodes.get("crane-west").position], craneT0);
  assert.equal(+terminalScene.nodes.get("crane-east").position[0].toFixed(2), 2.8);
});

test("live yard projection rejects nonconserved or out-of-range snapshots", () => {
  const valid = {
    yard: 1, yardCapacity: 10,
    importYard: 1, exportYard: 0, transshipmentYard: 0,
  };
  assert.throws(() => projectTerminalYardSnapshot(undefined), /state/);
  assert.throws(() => projectTerminalYardSnapshot({ ...valid, yard: 2 }), /conserve cargo/);
  assert.throws(() => projectTerminalYardSnapshot({ ...valid, yardCapacity: 0 }), /conserve cargo/);
  assert.throws(() => projectTerminalYardSnapshot({
    yard: 201, yardCapacity: 201,
    importYard: 201, exportYard: 0, transshipmentYard: 0,
  }), /200-unit/);
});
