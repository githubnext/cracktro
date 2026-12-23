import { Renderer, Scene } from "./cracktro3d.js";
import { count, dimensions, index, packDense } from "./voxel-bricks.js";
import { createVoxelPass, prepareRaycast } from "./voxels.js";

const canvas = document.querySelector("canvas");
const result = document.querySelector("output");
const check = (ok, message) => { if (!ok) throw new Error(message); };
const palette = new Uint8Array(1024);
palette.set([255, 0, 0, 255, 0, 255, 0, 255], 4);
const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
function pixel(x = 60, y = 60) {
  const out = new Uint8Array(4);
  gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out);
  return out;
}

// Independent unit-grid reference: no paging, tiling, occupancy or GPU matrices.
function reference(data, size, origin, ray) {
  const cell = origin.map(Math.floor);
  const delta = ray.map(v => v === 0 ? Infinity : Math.abs(1/v));
  const next = ray.map((v, i) => v === 0 ? Infinity : (cell[i] + +(v > 0) - origin[i]) / v);
  for (let i = 0; i < 256; i++) {
    if (cell.every((v, axis) => v >= 0 && v < size[axis])) {
      const m = data[index(...cell, size)];
      if (m) return m;
    }
    const t = Math.min(...next);
    for (let j = 0; j < 3; j++) if (next[j] === t) {
      next[j] += delta[j];
      cell[j] += Math.sign(ray[j]);
    }
  }
  return 0;
}

function rays(sources) {
  const size = [33,17,81], data = new Uint8Array(count(size));
  for (let y = 2; y < 15; y++) for (let x = 3; x < 30; x++) data[index(x,y,7,size)] = x < 16 ? 1 : 2;
  for (let i = 0; i < 8; i++) data[index(8+i,8,24+i,size)] = 2;
  const packed = packDense(dimensions(size), 2, data);
  const pass = createVoxelPass({ id: "grid", palette, cellSize: .1, render: { debug: "material" } }, packed, sources);
  const scene = new Scene({ camera: { position: [0,0,7], height: 4, fov: 30 }, objects: [{ id: "grid", children: [] }] });
  const renderer = new Renderer(canvas, scene, { passes: [pass] });
  for (const type of ["orthographic", "perspective"]) for (const eye of [7, .5]) {
    Object.assign(scene.camera, { type, position: [0,0,eye] });
    renderer.render();
    let hits = 0;
    for (const x of [6, 28, 44, 60, 74, 88, 112]) for (const y of [40, 60, 71]) {
      const a = (x-60)*2/121, b = (y-60)*2/121, k = Math.tan(Math.PI/12);
      const ortho = type === "orthographic";
      const expected = reference(data, size, [16.5+(ortho ? 20*a : 0),8.5+(ortho ? 20*b : 0),40.5+10*eye],
        ortho ? [0,0,-1] : [k*a,k*b,-1]);
      const rgba = pixel(x, y);
      check(rgba[0] === expected && rgba[3] === (expected ? 255 : 0),
        `${type} eye=${eye} (${x},${y}): expected ${expected}, got ${rgba}`);
      if (expected) hits++;
    }
    check(hits && !gl.getError(), "no GPU hits or invalid draw");
  }
  renderer.dispose();
  const debug = createVoxelPass({ id: "grid", palette, cellSize: .1, render: { debug: "bounds", stepLimit: 1 } }, packed, sources);
  const limited = new Renderer(canvas, scene, { passes: [debug] });
  limited.render();
  check(pixel().join() === "255,0,255,255", "exhaustion was not visible");
  limited.dispose();
}

function composition(sources) {
  const size = [9,9,9], data = new Uint8Array(count(size) * 2);
  data.set([1,37], index(4,4,5,size)*2);
  const pass = createVoxelPass({ id: "grid", palette, cellSize: .2, render: { ao: true, shadows: true } },
    packDense(dimensions(size, 2), 2, data), sources);
  const scene = new Scene({ camera: { position: [0,0,4] }, objects: [
    { id: "parent", scale: [1.3,.8,2], children: [
      { id: "grid", position: [0,0,.1], scale: [-1,1,.75], children: [] },
    ] },
    { id: "mesh", geometry: "plane", material: "unlit", color: "#0000ff" },
  ] });
  const handles = [];
  for (const kind of ["Texture","Program","Buffer","VertexArray","Framebuffer"]) {
    const create = gl[`create${kind}`].bind(gl);
    gl[`create${kind}`] = () => {
      const handle = create();
      handles.push([kind, handle]);
      return handle;
    };
  }
  const renderer = new Renderer(canvas, scene, { passes: [pass] });
  const mesh = scene.nodes.get("mesh");
  // Front surface is at 2 * (.1 + .75 * 1.5 * .2) = .65, not the proxy face.
  for (const type of ["perspective", "orthographic"]) {
    scene.camera.type = type;
    mesh.visible = false;
    renderer.render();
    check(pixel()[0] === 255, `nested transform ${type}: ${pixel()} error=${gl.getError()} world=${scene.nodes.get("grid").world}`);
    mesh.visible = true;
    for (const [z, opacity, red, blue] of [[.64,1,255,0], [.66,1,0,255], [.66,.5,127,128], [.64,.5,255,0]]) {
      mesh.position[2] = z - mesh.geometry.positions[2]; mesh.opacity = opacity;
      renderer.render();
      const rgba = pixel();
      check(Math.abs(rgba[0]-red) <= 1 && Math.abs(rgba[2]-blue) <= 1, `depth ${type} ${z}/${opacity}: ${rgba}`);
    }
  }
  renderer.resize(165, 99);
  renderer.render();
  check(pixel(82,49)[0] === 255 && !gl.getError(), "resize");
  check(Object.isFrozen(pass.diagnostics) && Object.isFrozen(pass.diagnostics.atlas), "mutable counters");
  renderer.dispose();
  for (const [kind, handle] of handles) check(!gl[`is${kind}`](handle), `leaked ${kind}`);
}

async function run() {
  const sources = await prepareRaycast();
  rays(sources);
  composition(sources);
}
run().then(() => { result.dataset.status = "ok"; }, e => { result.dataset.status = e.stack || String(e); });
