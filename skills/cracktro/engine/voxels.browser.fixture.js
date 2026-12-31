import { Renderer, Scene, slide } from "./cracktro3d.js";
import { count, dimensions, index, packDense } from "./voxel-bricks.js";
import { compile, createVoxelPass, prepareRaycast, register, subjects } from "./voxels.js";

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

function diagonal(sources) {
  // At the end of an empty page the ray crosses X=16 and Z=15 together.
  // Cell (15,4,15) touches only the corner, not the interior of the ray.
  const size = [18,8,16], data = new Uint8Array(count(size));
  for (const y of [3,4]) {
    data[index(15,y,15,size)] = 1;
    data[index(15,y,14,size)] = 2;
  }
  const expected = reference(data, size, [19,4,18], [-1,0,-1]);
  const pass = createVoxelPass({ id: "grid", palette, cellSize: 1, render: { debug: "material" } },
    packDense(dimensions(size), 2, data), sources);
  const scene = new Scene({ camera: { position: [10,0,10], type: "orthographic" }, objects: [{ id: "grid", children: [] }] });
  const renderer = new Renderer(canvas, scene, { passes: [pass] });
  renderer.render();
  check(expected === 2 && pixel()[0] === expected, `corner after page skip: ${pixel()} instead of ${expected}`);
  renderer.dispose();
}

function composition(sources) {
  const size = [9,9,9], data = new Uint8Array(count(size) * 2);
  data.set([1,37], index(4,4,5,size)*2);
  const pass = createVoxelPass({ id: "grid", palette, cellSize: .2, render: { quality: "high", ao: true, shadows: true } },
    packDense(dimensions(size, 2), 2, data), sources);
  const scene = new Scene({ camera: { position: [0,0,4] }, objects: [
    { id: "parent", scale: [1.3,.8,2], children: [
      { id: "grid", position: [0,0,.1], scale: [-1,1,.75], children: [] },
    ] },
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
  const mesh = scene.add({ id: "mesh", geometry: "plane", material: "unlit", color: "#0000ff" });
  renderer.prepare();
  renderer.prepare();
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
  check(pass.diagnostics.ao && pass.diagnostics.shadows, "high tier did not honor the lighting request");
  renderer.dispose();
  for (const [kind, handle] of handles) check(!gl[`is${kind}`](handle), `leaked ${kind}`);
}

const event = (el, name) => new Promise(resolve => el.addEventListener(name, resolve, { once: true }));

async function workerSources() {
  const data = new Uint8Array(8 * 8 * 8);
  data.fill(1);
  const base = { size: [8,8,8], cellSize: .2, palette: { line: { color: "#41ffee" } },
    render: { quality: "low", ao: true, shadows: true } };
  const spec = { scene: { camera: { type: "orthographic", position: [0,0,5], height: 4 } }, volumes: [
    { ...base, id: "box", position: [-1,0,0], source: { type: "dense", size: base.size, data, format: "R8UI" } },
    { ...base, id: "dot", position: [1,0,0], source: { type: "cells", cells: [[4,4,4,"line"]] } },
    { ...base, id: "joint", size: [5,7,6], source: { type: "asset", url: "../joint.vox" } },
  ] };
  const stage = document.createElement("div");
  stage.style.cssText = "position:fixed;inset:0 auto auto 0;width:240px;height:240px";
  const host = document.createElement("div");
  host.style.cssText = "position:relative;width:120px;height:120px;transform:scale(2);transform-origin:0 0";
  const button = Object.assign(document.createElement("button"), { type: "button", id: "box-image", ariaLabel: "View box" });
  stage.append(host, button);
  document.body.append(stage);
  let shown = true, centre = [-1,0,0], pan = 0;
  const pass = subjects([{ button, centre: () => centre, size: [1.6,1.6,1.6], visible: () => shown }]);
  const compiled = compile(spec, { pass, update({ camera }) { camera.position[0] = camera.target[0] = pan; } });
  const view = slide(host, compiled.scene, compiled.options);
  const pending = view.enter();
  check(!host.querySelector("canvas") && button.hidden, "partially prepared volume on entry");
  await pending;
  check(data.byteLength === 0, "dense buffer was not transferred");
  view.tick(0);
  check(compiled.diagnostics[0].uniform === 1 && compiled.diagnostics[1].mixed === 1, "worker classification");
  const image = host.querySelector("canvas"), context = image.getContext("webgl2");
  const before = image.toDataURL(), rgba = new Uint8Array(4);
  for (const [x,y] of [[30,63],[93,63],[60,60]]) {
    context.readPixels(x,y,1,1,context.RGBA,context.UNSIGNED_BYTE,rgba);
    check(rgba[1] > 100 && rgba[3] === 255, `missing prepared pixels at ${x}`);
  }
  const box = button.getBoundingClientRect();
  check(box.left === 12 && box.top === 72 && box.width === 96 && box.height === 96, "scaled subject missed the box");
  check(document.elementFromPoint(120,120) !== button && getComputedStyle(button).boxShadow === "none", "idle subject leaked");
  const clicks = [];
  button.addEventListener("click", () => {
    if (getComputedStyle(button).boxShadow !== "none")
      clicks.push(button.matches(":hover") ? "hover" : button.matches(":focus-visible") ? "focus" : "neither");
  });
  result.dataset.input = "subject";
  await event(document, "keyup");
  delete result.dataset.input;
  check(clicks.join() === "hover,focus", `expected glowing mouse and keyboard activations, got ${clicks}`);
  pan = -1;
  view.tick(0, {});
  check(button.getBoundingClientRect().left === 72, "subject did not follow camera pan");
  pan = 0;
  for (centre of [[4,0,0], [0,0,8]]) {
    view.tick(0, {});
    check(button.hidden, "subject outside the camera is still clickable");
  }
  centre = [-1,0,0];
  shown = false;
  view.tick(0, {});
  check(button.hidden, "unrevealed subject is still clickable");
  shown = true;
  view.tick(0, {});
  check(!button.hidden, "revealed subject missing");
  const ext = context.getExtension("WEBGL_lose_context");
  const lost = event(image, "webglcontextlost");
  ext.loseContext();
  await lost;
  check(!host.hasAttribute("data-rendered") && button.hidden, "lost context did not expose HTML");
  const restored = event(image, "webglcontextrestored");
  await new Promise(resolve => setTimeout(resolve, 0));
  ext.restoreContext();
  await restored;
  check(image.toDataURL() === before && !button.hidden, "restore changed prepared bricks or subject");
  host.style.width = "1024px";
  view.tick(0, {});
  const stats = compiled.diagnostics[0];
  check(image.width === compiled.options.maxRenderSize && image.height === Math.round(image.width * 120 / 1024) &&
    stats.tier === "low" && !stats.ao && !stats.shadows, "tier or shared viewport changed on restore/resize");
  host.style.width = "120px";
  view.leave();
  check(button.hidden, "subject survived slide leave");
  await view.enter(); view.still();
  check(host.querySelector("canvas").toDataURL() === before && !button.hidden, "revisit changed transferred source or subject");
  view.leave();
  const bad = compile({ volumes: [{ ...base, id: "bad", source: { type: "dense", size: base.size,
    format: "R8UI", data: new Uint8Array(512).fill(2) } }] });
  let failure;
  try { await slide(host, bad.scene, bad.options).enter(); } catch (error) { failure = error.message; }
  check(failure?.includes("palette") && !host.querySelector("canvas"), "invalid data allocated the renderer");
  let rejected;
  try { compile({ volumes: [{ ...base, id: "bad", source: { type: "asset", url: "https://other.invalid/model.vox" } }] }); }
  catch (error) { rejected = error.message; }
  check(rejected?.includes("same-origin"), "cross-origin model accepted");
  stage.remove();
}

async function predicatesAndPatches() {
  const compiled = compile({ scene: { camera: { type: "orthographic", height: 8, position: [0,0,5] } }, volumes: [{
    id: "field", size: [32,8,8], cellSize: .2, maxPatches: 4, channels: ["material","story"],
    palette: { base: { color: "#ff0000", emission: 1 }, risk: { color: "#00ff00", emission: 1 } },
    source: { type: "cells", cells: [[4,4,4,1,45],[12,4,4,1,45]] },
    bind: { reveal: "--build", sliceZ: "--slice", clipZ: "--cut", dissolve: "--fade", opacity: "--opacity",
      sliceX: { channel: "--section", from: 1, to: 0 },
      highlight: "--risk", emphasis: "--focus", fog: "--fog" },
  }] });
  await compiled.prepare();
  canvas.width = canvas.height = 121;
  let customUpdates = 0;
  const renderer = new Renderer(canvas, new Scene(compiled.scene), {
    ...compiled.options,
    update() { customUpdates++; },
  });
  let uploads = 0, rows = 0, proxies = 0;
  for (const name of ["texSubImage2D","texSubImage3D","drawArrays"]) {
    const call = gl[name].bind(gl);
    gl[name] = (...args) => {
      if (name === "drawArrays") proxies++;
      else { uploads++; if (name === "texSubImage2D") rows++; }
      return call(...args);
    };
  }
  const data = new Uint8Array(1024);
  data.set([1,45], (4+4*8+4*64)*2);
  data.set([2,220], (4+4*8+5*64)*2);
  const snapshot = { revision: 17, bricks: [0,2,3].map(x => ({ volume: "field", coord: [x,0,0], data })) };
  const sample = (values, next = snapshot) => {
    const n = proxies;
    renderer.render({ values }, next);
    check(proxies === n + +(values["--opacity"] !== 0) && !gl.getError(), "expected one proxy per visible volume");
    return pixel(26,62).join();
  };
  const base = sample({}, null);
  check(base === "255,0,0,255", `missing base ${base}`);
  const risk = sample({});
  check(risk === "0,255,0,255" && pixel(50,62)[0] === 255 && pixel(98,62)[1] === 255, `bad COW upload ${risk}`);
  check(rows === 2 && compiled.diagnostics[0].dirty === 3, "adjacent tiles not batched");
  const updated = uploads;
  check(sample({ "--build": .5 }) === base && sample({ "--slice": .625 }) === base, "reveal or slicing");
  check(sample({ "--section": .75 }) === risk && pixel(98,62)[3] === 0 && sample({ "--section": .95 }) === "0,0,0,0",
    "reversed section range");
  check(sample({ "--cut": .8 }) === "0,0,0,0" && sample({ "--opacity": 0 }) === "0,0,0,0", "clipping or opacity");
  check(sample({ "--risk": 220 }) !== risk && sample({ "--focus": 1 }) !== risk && sample({ "--fog": .1 }) !== risk,
    "highlight, palette or fog");
  const dissolved = sample({ "--fade": .55 });
  check(sample({ "--fade": 1 }) === "0,0,0,0" && sample({ "--fade": .55 }) === dissolved, "unstable dissolve");
  check(sample({}, { ...snapshot }) === risk && uploads === updated && !compiled.diagnostics[0].uploadedBytes,
    "unchanged revision uploaded data");
  check(sample({}, { revision: 18, bricks: [] }) === base && sample({}) === risk, "snapshot Back");
  check(customUpdates > 0, "caller options.update did not run alongside voxel patch routing");
  renderer.dispose();
}

async function deckChecks(forced) {
  const iframe = document.createElement("iframe");
  iframe.width = "960"; iframe.height = "540";
  iframe.src = "../voxels/examples/";
  const loaded = event(iframe, "load");
  document.body.append(iframe);
  await loaded;
  const win = iframe.contentWindow, deck = win.CracktroDeck.deck(), doc = win.document;
  const settle = () => deck.whenSettled({ timeout: 10000 });
  await settle();
  const host = doc.querySelector(".active .model");
  check(deck.motionState().reduced && doc.querySelector(".active h1").textContent.includes("Four piers."), "missing HTML conclusion");
  if (forced) {
    check(!host.hasAttribute("data-rendered") && host.querySelector("p").offsetHeight > 0, "forced colors hid HTML fallback");
    return;
  }
  const image = () => host.querySelector("canvas").toDataURL();
  check(host.hasAttribute("data-rendered") && host.querySelector("canvas").getAttribute("aria-hidden") === "true", "missing model");
  const piers = image();
  check(deck.step(1), "could not build");
  await settle();
  const built = image();
  check(piers !== built && host.getAttribute("aria-label").includes("arches"), "reduced step did not build");
  deck.step(-1); await settle();
  check(image() === piers, "Back did not restore the first layer");
  deck.go(0, { restart: true }); await settle();
  check(image() === piers && doc.querySelectorAll(".study canvas").length === 1, "revisit left stale state");
  const shot = await deck.capture("supports", { width: 480, height: 270 });
  check(shot.final === "still" && shot.image, "no still capture");
  const img = new Image(); img.src = shot.image; await img.decode();
  const stamp = document.createElement("canvas");
  stamp.width = 480; stamp.height = 270;
  const ctx = stamp.getContext("2d");
  ctx.drawImage(img,0,0);
  const bytes = ctx.getImageData(200,0,280,240).data;
  let mint = 0;
  for (let i = 0; i < bytes.length; i += 4) if (bytes[i] < 170 && bytes[i+1] > 180 && bytes[i+2] > 150) mint++;
  check(mint > 100, `capture did not include the completed deck (${mint})`);
}

async function writers() {
  const source = { type: "generator", program: "city", seed: 42, params: { pitch: 8, width: 8, height: 1, risk: 1 },
    bricks: [[0,0,0],[1,0,0]] };
  const city = { id: "city", size: [24,1,8], cellSize: .12, palette: {
    base: { color: "#ff0000" }, roof: { color: "#00ff00" }, high: { color: "#0000ff" },
  }, source, render: { debug: "material" }, editable: true, maxPatches: 3 };
  const scene = { camera: { type: "orthographic", position: [0,0,5], height: 3.6 } };
  const compiled = compile({ scene, volumes: [city] });
  await compiled.prepare();
  const handles = [], draws = [], words = [];
  for (const kind of ["Texture","Program","Buffer","VertexArray","Framebuffer"]) {
    const create = gl[`create${kind}`].bind(gl);
    gl[`create${kind}`] = () => {
      const handle = create();
      handles.push([kind, handle]);
      return handle;
    };
  }
  const instanced = gl.drawArraysInstanced.bind(gl), upload = gl.texSubImage3D.bind(gl);
  let failAt = -1;
  gl.drawArraysInstanced = (...args) => {
    draws.push(args[3]);
    if (draws.length === failAt) gl.useProgram(null);
    instanced(...args);
  };
  gl.texSubImage3D = (...args) => {
    if (args[9] === gl.UNSIGNED_INT) words.push(args[10][args[11]]);
    upload(...args);
  };
  const make = model => new Renderer(canvas, new Scene(model.scene), model.options);
  const renderer = make(compiled);
  const sample = snapshot => {
    renderer.render({}, snapshot);
    check(!gl.getError(), "GL error during writer composition");
    return [pixel(28)[0],pixel(60)[0],pixel(92)[0]].join();
  };
  check(sample() === "2,2,0" && draws.join() === "2", `generator job count or pixels ${draws}`);
  const edit = (x, to) => ({ volume: "city", coord: [x,0,0], edit: { from: 2, to } });
  const a = { revision: 1, bricks: [edit(0,3)] };
  const b = { revision: 2, bricks: [edit(0,1),edit(1,3)] };
  check(sample(a) === "3,2,0" && (words.at(-1) & 0x40000000), "first edit did not publish owner B");
  check(sample({ ...a }) === "3,2,0" && draws.join() === "2,1" && !compiled.diagnostics[0].uploadedBytes, "duplicate generation");
  check(sample(b) === "1,3,0" && draws.join() === "2,1,1,1" && !(words.at(-2) & 0x40000000) &&
    (words.at(-1) & 0x40000000), "simultaneous opposite owners");
  check(sample(a) === "3,2,0", "writer did not rewind to absolute snapshot");
  const previous = words.length;
  failAt = draws.length + 2;
  let failed;
  try { sample(b); } catch (error) { failed = error.message; }
  check(failed?.includes("ownership") && words.length === previous && !gl.getParameter(gl.FRAMEBUFFER_BINDING),
    "failed writer published pages or leaked framebuffer");
  check(sample(a) === "3,2,0", "partial update corrupted a live slot");
  check(sample(b) === "1,3,0", "failed revision could not retry");
  renderer.dispose();
  const restored = make(compiled);
  restored.render({}, b);
  check(pixel(28)[0] === 1 && pixel(60)[0] === 3, "regeneration did not reproduce the snapshot");
  restored.dispose();
  const shared = compile({ scene, volumes: [{ ...city, size: [16,1,8], maxPatches: 1,
    source: { type: "cells", cells: [[4,0,4,2],[12,0,4,2]] } }] });
  await shared.prepare();
  const fork = make(shared);
  check(shared.diagnostics[0].deduplicated === 1, "editable static checkpoint did not share the tile");
  fork.render({}, a);
  check(pixel(46)[0] === 3 && pixel(78)[0] === 2, "editing one page changed a shared tile");
  fork.dispose();
  for (const [kind, handle] of handles) check(!gl[`is${kind}`](handle), `writer leaked ${kind}`);

  register("slice", new URL("./voxels.browser.fixture.glsl", import.meta.url), { z: 3 });
  const custom = compile({ scene, volumes: [{ ...city, editable: false, maxPatches: 0,
    source: { type: "generator", program: "slice", seed: 137, params: { z: 5 } },
    channels: ["material","story"], render: { debug: "story" } }] });
  await custom.prepare();
  const standalone = make(custom);
  standalone.render();
  check(pixel()[0] === 137 && !gl.getError(), "registered RG8UI shader");
  standalone.dispose();
}

async function run() {
  if (location.search === "?forced") return deckChecks(true);
  const sources = await prepareRaycast();
  rays(sources);
  diagonal(sources);
  composition(sources);
  await workerSources();
  await predicatesAndPatches();
  await writers();
  await deckChecks(false);
}
run().then(() => { result.dataset.status = "ok"; }, e => { result.dataset.status = e.stack || String(e); });
