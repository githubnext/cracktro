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
  projectBreakbulkWarehouseSnapshot,
  projectTerminalYardSnapshot,
} from "../world/port-world.js";
import { compile } from "../../../skills/cracktro/engine/voxels.js";
import * as CracktroCAD from "../../../skills/cracktro/engine/cracktrocad.js";
import { Scene } from "../../../skills/cracktro/engine/cracktro3d.js";
import { dimensions, packCells } from "../../../skills/cracktro/engine/voxel-bricks.js";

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

test("both static port variants are finite, unique, and accepted by the native engines", () => {
  for (const variant of ["container", "breakbulk"]) {
    const world = createPortWorld({ variant });
    assertPlainFinite(world);
    const all = [...nodes(world.scene.objects), ...world.volumes];
    assert.equal(new Set(all.map(node => node.id)).size, all.length);
    for (const id of ["ship-hull", "ship-deck", "quay", "crane-west", "crane-east",
      "yard", "yard-volume", "road", "truck", "rail-bed", "rail-wagon"]) {
      assert.ok(all.some(node => node.id === id), `${variant}: ${id}`);
    }

    for (const volume of world.volumes) {
      assert.deepEqual(volume.channels, ["material", "story"]);
      assert.ok(volume.size.every(n => Number.isInteger(n) && n > 0 && n <= 1024));
      assert.ok(volume.cellSize > 0);
      assert.ok(volume.source.cells.length > 0 && volume.source.cells.length <= 65536);
      const positions = new Set();
      const roles = Object.keys(volume.palette);
      const cells = volume.source.cells.map(([x, y, z, role, story]) => {
        assert.ok([x, y, z].every((v, i) => Number.isInteger(v) && v >= 0 && v < volume.size[i]));
        const key = `${x},${y},${z}`;
        assert.ok(!positions.has(key));
        positions.add(key);
        assert.ok(roles.includes(role));
        assert.ok(Number.isInteger(story) && story > 0 && story <= 255);
        return [x, y, z, roles.indexOf(role) + 1, story];
      });
      packCells(dimensions(volume.size, 2), roles.length, cells);
    }
    const compiled = compile(world);
    assert.equal(compiled.estimates.length, world.volumes.length);
    new Scene(world.scene).sample(16 / 9);
    new Scene(compiled.scene).sample(16 / 9);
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
  assert.equal(spec.parts[0].color, createPortWorld().volumes[0].palette.container.color);
  spec.parts[0].size[0] = 100;
  assert.notDeepEqual(spec, createContainerCadSpec());
});

test("the variants retain common framing while changing the cargo interface", () => {
  const modern = createPortWorld();
  const historic = createPortWorld({ variant: "breakbulk" });
  assert.deepEqual(modern.scene.camera, historic.scene.camera);
  assert.deepEqual(modern.volumes[0].palette, historic.volumes[0].palette);
  const modernIds = nodes(modern.scene.objects).map(node => node.id);
  const historicIds = nodes(historic.scene.objects).map(node => node.id);
  for (const id of ["ship-container-0-0", "truck-container", "rail-container"]) {
    assert.ok(modernIds.includes(id));
    assert.ok(!historicIds.includes(id));
  }
  for (const id of ["ship-crate", "ship-sack", "ship-barrel", "warehouse-roof",
    "truck-crate", "rail-sack", "rail-barrel"]) {
    assert.ok(historicIds.includes(id));
    assert.ok(!modernIds.includes(id));
  }
  assert.ok(modern.volumes[0].source.cells.every(cell => cell[3].startsWith("container")));
  assert.ok(historic.volumes[0].source.cells.every(cell => ["crate", "sack", "barrel"].includes(cell[3])));
});

test("worlds are independent and reject unknown variants", () => {
  const first = createPortWorld();
  const second = createPortWorld();
  assert.deepEqual(first, second);
  first.scene.camera.position[0] = 999;
  first.volumes[0].source.cells[0][0] = 999;
  assert.notDeepEqual(first, second);
  assert.throws(() => createPortWorld({ variant: "live" }), /variant/);
});

test("live yard occupancy projects conserved worker counts into bounded native voxel patches", () => {
  const world = createTerminalPortWorld();
  const state = {
    yard: 6, yardCapacity: 30,
    importYard: 2, exportYard: 3, transshipmentYard: 1,
  };
  const snapshot = projectTerminalYardSnapshot(state, 7);
  assert.deepEqual(world.volumes[0].channels, ["material", "story"]);
  assert.equal(world.volumes[0].editable, true);
  assert.equal(world.volumes[0].maxPatches, 2);
  assert.deepEqual(world.volumes[0].source.cells, []);
  assert.equal(snapshot.revision, 7);
  assert.deepEqual(snapshot.bricks.map(brick => brick.coord), [[0, 0, 0], [1, 0, 0]]);
  assert.ok(snapshot.bricks.every(brick => brick.data instanceof Uint8Array && brick.data.length === 1024));
  const roles = snapshot.bricks.flatMap(brick => [...brick.data].filter((_, i) => i % 2 === 0));
  const stories = snapshot.bricks.flatMap(brick => [...brick.data].filter((_, i) => i % 2 === 1));
  assert.equal(roles.filter(role => role === 1).length, state.importYard);
  assert.equal(roles.filter(role => role === 2).length, state.exportYard);
  assert.equal(roles.filter(role => role === 3).length, state.transshipmentYard);
  assert.equal(roles.filter(Boolean).length, state.yard);
  assert.equal(stories.filter(Boolean).length, state.yard);

  const animated = projectTerminalYardSnapshot(state, 8, 2);
  const animatedRoles = animated.bricks.flatMap(brick => [...brick.data].filter((_, i) => i % 2 === 0));
  assert.equal(animatedRoles.filter(role => role === 1).length, state.importYard);
  assert.equal(animatedRoles.filter(role => role === 2).length, state.exportYard);
  assert.equal(animatedRoles.filter(role => role === 3).length, state.transshipmentYard);
  assert.notDeepEqual(animated.bricks[0].data, snapshot.bricks[0].data);

  let latest = snapshot;
  const compiled = compile(world, { snapshot: () => latest });
  assert.equal(compiled.estimates.length, 1);
  latest = projectTerminalYardSnapshot({
    yard: 0, yardCapacity: 30,
    importYard: 0, exportYard: 0, transshipmentYard: 0,
  }, 9);
  assert.equal(latest.bricks.flatMap(brick => [...brick.data]).filter(Boolean).length, 0);
});

test("breakbulk warehouse patches and Float32Array port node animations advance across stages and ambient time", () => {
  const breakbulk = createBreakbulkPortWorld();
  assert.equal(breakbulk.volumes[0].maxPatches, 2);
  const snap0 = projectBreakbulkWarehouseSnapshot(0, 0, 1);
  const snap1 = projectBreakbulkWarehouseSnapshot(1, 2, 2);
  assert.notDeepEqual(snap0.bricks[0].data, snap1.bricks[0].data);

  const breakbulkScene = new Scene(compile(breakbulk).scene);
  animateBreakbulkPort(breakbulkScene.nodes, { values: { "--reveal-1": 0, "--reveal-2": 0 }, ambientTime: 0 });
  const startCrate = [...breakbulkScene.nodes.get("ship-crate").position];
  const startCrane = [...breakbulkScene.nodes.get("crane-west").position];
  animateBreakbulkPort(breakbulkScene.nodes, { values: { "--reveal-1": 1, "--reveal-2": 0 }, ambientTime: 1.5 });
  assert.notDeepEqual([...breakbulkScene.nodes.get("ship-crate").position], startCrate);
  assert.notDeepEqual([...breakbulkScene.nodes.get("crane-west").position], startCrane);

  const terminalScene = new Scene(compile(createTerminalPortWorld()).scene);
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
  assert.throws(() => projectTerminalYardSnapshot(valid, -1), /revision/);
  assert.throws(() => projectTerminalYardSnapshot({ ...valid, yard: 2 }, 1), /conserve cargo/);
  assert.throws(() => projectTerminalYardSnapshot({ ...valid, yardCapacity: 0 }, 1), /conserve cargo/);
  assert.throws(() => projectTerminalYardSnapshot({
    yard: 201, yardCapacity: 201,
    importYard: 201, exportYard: 0, transshipmentYard: 0,
  }, 1), /200-unit/);
});
