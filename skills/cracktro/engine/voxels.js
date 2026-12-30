// One opaque, depth-writing proxy per geometry-free Cracktro3D node.
import { Scene } from "./cracktro3d.js";
import { checkVector, createProgram, finite, prepareShader, record } from "./shader-program.js";
import { atlasLayout, atlasPixels, count, dimensions, LIMITS } from "./voxel-bricks.js";
import { BrickPatches, snapshotRouter, uploadPatches } from "./voxel-patches.js";
import { AtlasWriter, prepareWriter, register, writerSpec } from "./voxel-writer.js";

export const DEBUG_VIEWS = Object.freeze(["off", "material", "story", "macro", "page", "owner", "steps", "lod", "bounds"]);
export const QUALITY = Object.freeze({ low: 320, medium: 1280, high: Infinity });
const defaults = { reveal: 1, dissolve: 0, clipX: 0, clipY: 0, clipZ: 0,
  sliceX: 1, sliceY: 1, sliceZ: 1, highlight: 0, emphasis: 0, fog: 0 };

function qualityTier(quality) {
  if (quality !== "auto") return quality;
  const memory = globalThis.navigator?.deviceMemory;
  return memory <= 2 ? "low" : memory <= 4 ? "medium" : "high";
}

export function prepareRaycast(signal) {
  return prepareShader({ shader: {
    vertex: new URL("./assets/voxels/raycast.vert", import.meta.url).href,
    fragment: new URL("./assets/voxels/raycast.frag", import.meta.url).href,
  } }, { signal, material: true });
}

function texture(gl, gpu, name, internal, format, size, data) {
  const unit = gpu.textures.length;
  const target = size.length === 3 ? gl.TEXTURE_3D : gl.TEXTURE_2D;
  const handle = gl.createTexture();
  if (!handle) throw new Error(`Cannot allocate voxel ${name}`);
  gpu.handles[name] = handle;
  gpu.textures.push({ handle, target });
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(target, handle);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const type = internal === gl.R32UI ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE;
  if (target === gl.TEXTURE_3D) gl.texImage3D(target, 0, internal, ...size, 0, format, type, data);
  else gl.texImage2D(target, 0, internal, ...size, 0, format, type, data);
  gl.uniform1i(gpu.program.uniform(name), unit);
  gl.bindTexture(target, null);
}

function mirrored({ id, world: m }) {
  const det = Math.fround(m[0]*(m[5]*m[10]-m[6]*m[9]) - m[4]*(m[1]*m[10]-m[2]*m[9]) + m[8]*(m[1]*m[6]-m[2]*m[5]));
  if (!det || !Number.isFinite(det)) throw new RangeError(`${id}: singular voxel transform`);
  return det < 0;
}

function reservedSlots({ maxPatches = 0, edit }) {
  return maxPatches * (edit ? 2 : 1);
}

function draw({ gl, camera, scene, width, height, frame }, gpu) {
  const { node, program, textures, controls, slots, lens, pixelScale } = gpu;
  if (!node.shown || node.opacity <= 0) return;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i], input = frame?.values?.[slot.name];
    if (input === undefined) controls[slot.key] = slot.base;
    else {
      if (!finite(input)) throw new TypeError(`${node.id}: invalid graph output ${slot.name}`);
      controls[slot.key] = slot.from + slot.scale * Math.max(0, Math.min(slot.max, input));
    }
  }
  gl.enable(gl.CULL_FACE);
  gl.cullFace(mirrored(node) ? gl.BACK : gl.FRONT);
  gl.useProgram(program.handle);
  const u = program.uniform;
  gl.uniformMatrix4fv(u("viewProjection"), false, camera.viewProjection);
  gl.uniformMatrix4fv(u("view"), false, camera.view);
  gl.uniformMatrix4fv(u("world"), false, node.world);
  lens[0] = 1 / camera.projection[0];
  lens[1] = 1 / camera.projection[5];
  lens[2] = camera.near;
  lens[3] = +(camera.type === "orthographic");
  pixelScale[0] = 2 / width;
  pixelScale[1] = 2 / height;
  gl.uniform4fv(u("lens"), lens);
  gl.uniform2fv(u("pixelScale"), pixelScale);
  gl.uniform3fv(u("light"), scene.light);
  gl.uniform3f(u("clipLow"), controls.clipX, controls.clipY, controls.clipZ);
  gl.uniform3f(u("clipHigh"), controls.sliceX, controls.sliceY, controls.sliceZ);
  gl.uniform1i(u("storyLimit"), Math.floor(255 * controls.reveal));
  gl.uniform1f(u("dissolve"), controls.dissolve);
  gl.uniform1i(u("highlight"), Math.round(controls.highlight));
  gl.uniform1i(u("emphasis"), Math.round(controls.emphasis));
  gl.uniform1f(u("fog"), controls.fog);
  gl.uniform1f(u("opacity"), node.opacity);
  for (let i = 0; i < textures.length; i++) {
    const { target, handle } = textures[i];
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindSampler(i, null);
    gl.bindTexture(target, handle);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 36);
  for (let i = 0; i < textures.length; i++) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(textures[i].target, null);
  }
}

export function createVoxelPass(volume, packed, sources, writers) {
  const contexts = new WeakMap();
  const { id, palette, cellSize, render } = volume;
  const tier = qualityTier(render.quality ?? "auto");
  const ao = tier !== "low" && !!render.ao, shadows = tier === "high" && !!render.shadows;
  const limits = Object.freeze({ ...LIMITS, steps: render.stepLimit ?? LIMITS.steps });
  const { pageSize, macroSize, pages, macros, channels, uniform, mixed, resident } = packed;
  let diagnostics;
  return {
    get diagnostics() { return diagnostics && Object.freeze({ ...diagnostics }); },
    setup(renderer) {
      const { gl, scene } = renderer;
      const node = scene.nodes.get(id);
      if (!node || node.geometry) throw new Error(`${id}: expected a voxel transform group`);
      const max3D = gl.getParameter(gl.MAX_3D_TEXTURE_SIZE);
      if (pageSize.some(n => n > max3D)) throw new RangeError(`${id}: page table exceeds MAX_3D_TEXTURE_SIZE`);
      const atlas = atlasLayout(packed, resident + reservedSlots(volume), gl.getParameter(gl.MAX_TEXTURE_SIZE), volume.edit ? 2 : 1);
      const program = createProgram(gl, sources, `${id} raycast`, "300 es");
      const gpu = { program, node, textures: [], handles: {}, atlas, controls: { ...defaults, ...render }, slots: volume.slots ?? [],
        lens: new Float32Array(4), pixelScale: new Float32Array(2) };
      contexts.set(renderer, gpu);
      if (volume.maxPatches) gpu.patches = new BrickPatches(packed, atlas, volume.maxPatches, volume.maxMaterial, !!volume.edit);
      gl.useProgram(program.handle);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      texture(gl, gpu, "pages", gl.R32UI, gl.RED_INTEGER, pageSize, pages);
      texture(gl, gpu, "macros", gl.R8UI, gl.RED_INTEGER, macroSize, macros);
      texture(gl, gpu, "palette", gl.RGBA8, gl.RGBA, [256, 1], palette);
      const format = channels === 1 ? gl.RED_INTEGER : gl.RG_INTEGER, internal = channels === 1 ? gl.R8UI : gl.RG8UI;
      const shape = [atlas.width, atlas.height];
      texture(gl, gpu, "atlas", internal, format, shape, volume.generator ? null : atlasPixels(packed, atlas));
      if (volume.edit) texture(gl, gpu, "alternate", internal, format, shape, null);
      else gl.uniform1i(program.uniform("alternate"), gpu.textures.length - 1);
      if (gl.getError() !== gl.NO_ERROR) throw new Error(`${id}: voxel texture allocation failed`);
      const u = program.uniform;
      gl.uniform3fv(u("grid"), packed.size);
      gl.uniform1f(u("cellSize"), cellSize);
      gl.uniform1i(u("columns"), atlas.columns);
      gl.uniform1i(u("stepLimit"), limits.steps);
      gl.uniform1i(u("debugView"), DEBUG_VIEWS.indexOf(render.debug ?? "off"));
      gl.uniform1i(u("ao"), ao);
      gl.uniform1i(u("shadows"), shadows);
      if (volume.generator || volume.edit) {
        gpu.writer = new AtlasWriter(gpu, volume);
        gpu.writer.setup(renderer, packed, writers);
      }
      diagnostics = gpu.stats = { atlas, pageSize: Object.freeze([...pageSize]), virtual: pages.length, resident,
        empty: pages.length - uniform - mixed, uniform, mixed, deduplicated: mixed - resident,
        dirty: 0, initialBytes: packed.tableBytes + (volume.generator ? resident * 32 : atlas.width * atlas.height * channels),
        uploadedBytes: 0, generated: volume.generator ? resident : 0, limits, tier, ao, shadows };
    },
    before(renderer) {
      const gpu = contexts.get(renderer);
      if (gpu.patches) uploadPatches(renderer, gpu, volume.batch);
      draw(renderer, gpu);
    },
    dispose(renderer) {
      const gpu = contexts.get(renderer);
      if (!gpu) return;
      gpu.writer?.dispose(renderer.gl);
      for (const { handle } of gpu.textures) renderer.gl.deleteTexture(handle);
      gpu.program.dispose();
      contexts.delete(renderer);
    },
  };
}

function materials(spec, id) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new TypeError(`${id}: expected a palette`);
  const roles = Object.keys(spec), palette = new Uint8Array(256 * 4);
  if (!roles.length || roles.length > 255) throw new RangeError(`${id}: expected 1..255 palette roles`);
  roles.forEach((role, i) => {
    const { color, emission = 0 } = record(spec[role], `${id}.${role}`, ["color", "emission"]);
    if (!/^[A-Za-z][\w-]*$/.test(role) || typeof color !== "string" || !/^#[\da-f]{6}$/i.test(color) ||
        !finite(emission) || emission < 0 || emission > 1) throw new TypeError(`${id}: invalid palette role ${role}`);
    const offset = 4 * (i+1);
    for (let j = 0; j < 3; j++) palette[offset+j] = parseInt(color.slice(1+j*2,3+j*2), 16);
    palette[offset+3] = Math.round(emission * 255);
  });
  return { palette, roles, maxMaterial: roles.length };
}

function sourceData(source, { size, channels }, roles, id) {
  const path = `${id}.source`;
  if (source?.type === "cells") {
    const { cells } = record(source, path, ["type", "cells"]);
    if (!Array.isArray(cells) || cells.length > 65536) throw new RangeError(`${path}: expected at most 65536 cells`);
    const data = new Uint16Array(cells.length * 5);
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      if (!Array.isArray(cell) || cell.length !== 3 + channels ||
          size.some((n,k) => !Number.isInteger(cell[k]) || cell[k] < 0 || cell[k] >= n))
        throw new RangeError(`${path}.cells[${i}]: invalid coordinates or channel count`);
      const m = typeof cell[3] === "string" ? roles.indexOf(cell[3])+1 : cell[3];
      const story = channels === 2 ? cell[4] : 0;
      if (!Number.isInteger(m) || m < 1 || m > roles.length || !Number.isInteger(story) || story < 0 || story > 255)
        throw new RangeError(`${path}.cells[${i}]: invalid material or story`);
      data.set([cell[0], cell[1], cell[2], m, story], i*5);
    }
    return { type: "cells", data };
  }
  if (source?.type === "dense") {
    const { data, size: shape, format } = record(source, path, ["type", "size", "format", "data"]);
    if (!Array.isArray(shape) || shape.length !== 3 || size.some((n,k) => n !== shape[k]) ||
        format !== (channels === 1 ? "R8UI" : "RG8UI") || !(data instanceof Uint8Array) ||
        data.length !== count(size) * channels || !(data.buffer instanceof ArrayBuffer) || data.byteLength !== data.buffer.byteLength)
      throw new RangeError(`${path}: expected matching dense size, format and transferable Uint8Array`);
    return { type: "dense", data };
  }
  if (source?.type === "asset") {
    record(source, path, ["type", "url"]);
    if (typeof source.url !== "string" || !globalThis.location) throw new TypeError(`${path}: expected same-origin .vox URL`);
    const url = new URL(source.url, document.baseURI);
    if (!/^https?:$/.test(url.protocol) || url.origin !== location.origin || !/\.vox$/i.test(url.pathname) ||
        url.username || url.password || size.some(n => n > 256))
      throw new TypeError(`${path}: expected same-origin .vox with dimensions up to 256`);
    return { type: "asset", url: url.href };
  }
  throw new TypeError(`${path}: unknown voxel source type`);
}

function volumeSpec(spec) {
  const { id, size, cellSize = 1, channels = ["material"], budget, parent, bind = {}, render = {}, decorative = false, maxPatches = 0 } =
    record(spec, "volume", ["id","size","cellSize","channels","budget","parent","bind","render","palette","source",
      "position","rotation","scale","visible","ambient","decorative","pivot","space","maxPatches","editable","edit"]);
  if (typeof id !== "string" || !/^[A-Za-z][\w-]*$/.test(id) || !finite(cellSize) || Math.fround(cellSize) <= 0)
    throw new TypeError("Expected a volume id and positive cellSize");
  if (!Array.isArray(channels) || channels[0] !== "material" ||
      !(channels.length === 1 || (channels.length === 2 && channels[1] === "story")))
    throw new TypeError(`${id}: expected material and optional story channels`);
  if (typeof decorative !== "boolean" || (decorative && channels.length !== 1) || (spec.ambient && !decorative))
    throw new TypeError(`${id}: only decorative non-semantic volumes accept ambient motion`);
  const layout = dimensions(size, channels.length, budget);
  if (!Number.isInteger(maxPatches) || maxPatches < 0 || maxPatches > count(layout.pageSize))
    throw new RangeError(`${id}: maxPatches exceeds volume`);
  if ((spec.editable !== undefined && typeof spec.editable !== "boolean") || (spec.edit && !spec.editable) ||
      (spec.editable && !maxPatches)) throw new TypeError(`${id}: GPU edits require editable and maxPatches`);
  const { palette, roles, maxMaterial } = materials(spec.palette, id);
  const generator = spec.source?.type === "generator" ? writerSpec(spec.source, layout, maxMaterial) : undefined;
  const edit = spec.editable ? writerSpec(spec.edit ?? { program: "replace" }, layout, maxMaterial, true) : undefined;
  const generated = generator ? generator.candidates?.length ?? count(layout.pageSize) : 0;
  layout.writerBytes = 32 * Math.max(generated, edit ? maxPatches : 0);
  const minimum = Math.max(1, generated + reservedSlots({ maxPatches, edit })) * 512 * channels.length * (edit ? 2 : 1);
  if (minimum + layout.writerBytes + layout.tableBytes > layout.budget)
    throw new RangeError(`${id}: generated bricks and maxPatches exceed budget`);
  const { style = "illustrative", quality = "auto", ao = false, shadows = false, debug = "off", stepLimit = LIMITS.steps } =
    record(render, `${id}.render`, ["style","quality","ao","shadows","debug","stepLimit", ...Object.keys(defaults)]);
  if (style !== "illustrative" || typeof quality !== "string" || (quality !== "auto" && !Object.hasOwn(QUALITY, quality)) ||
      !DEBUG_VIEWS.includes(debug) ||
      typeof ao !== "boolean" || typeof shadows !== "boolean" ||
      !Number.isInteger(stepLimit) || stepLimit < 1 || stepLimit > LIMITS.steps || (debug === "off" && stepLimit !== LIMITS.steps))
    throw new TypeError(`${id}: invalid voxel render settings`);
  if (!bind || typeof bind !== "object" || Array.isArray(bind)) throw new TypeError(`${id}: invalid bindings`);
  const node = { id, children: [], bind: {} }, slots = [];
  for (const [key, name] of Object.entries(bind)) {
    if (Object.hasOwn(defaults, key)) continue;
    if (!/^(?:(?:position|rotation|scale)\.[xyz]|visible|opacity)$/.test(key)) throw new TypeError(`${id}: invalid binding ${key}`);
    if (typeof name !== "string" || !/^--[\w-]+$/.test(name)) throw new TypeError(`${id}.${key}: expected --graph-output`);
    node.bind[key] = name;
  }
  for (const key of Object.keys(defaults)) {
    const base = render[key] ?? defaults[key];
    const max = key === "highlight" ? 255 : key === "emphasis" ? maxMaterial : 1;
    const valid = x => finite(x) && x >= 0 && x <= max && (!(key === "highlight" || key === "emphasis") || Number.isInteger(x));
    if (!valid(base)) throw new RangeError(`${id}: invalid ${key}`);
    if ((key === "reveal" || key === "highlight") && channels.length !== 2 && (key in render || key in bind))
      throw new TypeError(`${id}: ${key} requires a story channel`);
    if (!Object.hasOwn(bind, key)) continue;
    const path = `${id}.bind.${key}`;
    const binding = bind[key], ranged = typeof binding !== "string";
    const name = ranged ? record(binding, path, ["channel", "from", "to"]).channel : binding;
    if (typeof name !== "string" || !/^--[\w-]+$/.test(name)) throw new TypeError(`${path}: expected --graph-output`);
    if (ranged) {
      const { from, to } = binding;
      if (!valid(from) || !valid(to)) throw new RangeError(`${path}: invalid graph range`);
      slots.push({ key, name, base, from, scale: to - from, max: 1 });
    } else slots.push({ key, name, base, from: 0, scale: 1, max });
  }
  for (const key of ["position","rotation","scale","visible","ambient","pivot","space"])
    if (spec[key] !== undefined) node[key] = spec[key];
  if (!decorative) node.ambient = false;
  const source = generator ? { type: "generator", data: generator.candidates } : sourceData(spec.source, layout, roles, id);
  return { id, layout, cellSize, palette, maxMaterial, node, parent, decorative, slots, maxPatches,
    source, generator, edit, render: { ...render, quality: qualityTier(quality) } };
}

function packWorker({ id, layout, source, maxMaterial }, signal) {
  signal?.throwIfAborted();
  const worker = new Worker(new URL("./voxel-worker.js", import.meta.url), { type: "module", name: "CracktroVoxels" });
  let abort;
  return new Promise((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal?.addEventListener("abort", abort, { once: true });
    worker.onerror = event => reject(new Error(`${id}: ${event.message}`));
    worker.onmessageerror = () => reject(new Error(`${id}: invalid voxel worker response`));
    worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.result);
    worker.postMessage({ id, layout, source, maxMaterial }, source.data ? [source.data.buffer] : []);
  }).finally(() => {
    signal?.removeEventListener("abort", abort);
    worker.terminate();
  });
}

function deferredPass(volume, route) {
  let pass, transfer;
  return {
    get diagnostics() { return pass?.diagnostics; },
    async prepare(sources, signal) {
      if (pass) return;
      // A transferred buffer cannot be sent twice. Share its finite packing job
      // across a rapid leave/re-enter; only network sources need cancellation.
      const packed = await (volume.source.data ? transfer ??= packWorker(volume) : packWorker(volume, signal));
      signal?.throwIfAborted();
      const bytes = (packed.resident + reservedSlots(volume)) * 512 * packed.channels * (volume.edit ? 2 : 1);
      if (bytes + packed.tableBytes + packed.writerBytes > packed.budget)
        throw new RangeError(`${volume.id}: prepared bricks and patch reserve exceed budget`);
      const writers = {};
      for (const kind of ["generator","edit"]) if (volume[kind]) writers[kind] = await prepareWriter(volume[kind], signal);
      signal?.throwIfAborted();
      pass ??= createVoxelPass(volume, packed, sources, writers);
    },
    setup(ctx) {
      if (!pass) throw new Error(`${volume.id}: await prepare() before rendering`);
      pass.setup(ctx);
    },
    before(ctx, _frame, snapshot = ctx?.snapshot) {
      route?.(snapshot);
      if (!pass) throw new Error(`${volume.id}: await prepare() before rendering`);
      pass.before(ctx);
    },
    dispose(ctx) { pass?.dispose(ctx); },
  };
}

export function compile(spec, baseOptions = {}) {
  const { scene: base = {}, volumes } = record(spec, "voxel scene", ["scene","volumes"]);
  if (!Array.isArray(volumes) || !volumes.length) throw new TypeError("Expected voxel volumes");
  const inputs = volumes.map(volumeSpec);
  const parents = new Map(), buffers = new Set();
  function copy(item) {
    const node = { ...item };
    parents.set(item.id, node);
    if (item.children) node.children = item.children.map(copy);
    return node;
  }
  const scene = { ...base, objects: (base.objects ?? []).map(copy) };
  for (const { id, parent, node, source } of inputs) {
    if (source.data) {
      if (buffers.has(source.data.buffer)) throw new Error(`${id}: voxel source buffer already transferred by another volume`);
      buffers.add(source.data.buffer);
    }
    if (parent === undefined) scene.objects.push(node);
    else {
      const group = parents.get(parent);
      if (!group) throw new Error(`${id}: unknown voxel parent ${parent}`);
      if (!group.children && !group.geometry) group.geometry = "box";
      (group.children ??= []).push(node);
    }
  }
  const validated = new Scene(scene);
  validated.sample(1);
  for (const { id, decorative, layout, cellSize } of inputs) {
    const node = validated.nodes.get(id);
    mirrored(node);
    const m = node.world, [w,h,d] = layout.size;
    for (let i = 0; i < 3; i++) {
      const extent = Math.abs(m[i])*w + Math.abs(m[i+4])*h + Math.abs(m[i+8])*d;
      if (!finite(layout.size[i] * cellSize) || !finite(Math.abs(m[i+12]) + extent * cellSize / 2))
        throw new RangeError(`${id}: invalid voxel transform`);
    }
    if (!decorative) for (let p = node.parent; p; p = p.parent) {
      const ancestor = parents.get(p.id);
      if (ancestor.ambient) throw new Error(`${id}: ambient parent would move evidence`);
      ancestor.ambient = false;
    }
  }
  const route = inputs.some(v => v.maxPatches) ? snapshotRouter(inputs) : undefined;
  const passes = inputs.map(v => deferredPass(v, route));
  let sources;
  const { pass, passes: native, prepare: prepareBase, ...rest } = baseOptions;
  if (pass && native) throw new TypeError("Expected pass or passes, not both");
  // One shared color/depth target. Never downsample a higher tier's viewport.
  const maxSize = Math.max(...inputs.map(v => QUALITY[v.render.quality]));
  if (maxSize !== Infinity) rest.maxRenderSize = Math.min(rest.maxRenderSize ?? Infinity, maxSize);
  if (route) {
    rest.update = (scene, frame, snapshot) => {
      route(snapshot);
      baseOptions.update?.(scene, frame, snapshot);
    };
  }
  async function prepare({ signal } = {}) {
    signal?.throwIfAborted();
    if (prepareBase) await prepareBase({ signal });
    sources ??= await prepareRaycast(signal);
    for (const pass of passes) {
      signal?.throwIfAborted();
      await pass.prepare(sources, signal);
    }
  }
  const estimates = inputs.map(({ id, layout, maxPatches, edit, render }) => Object.freeze({
    id, tier: render.quality, virtual: count(layout.pageSize), tableBytes: layout.tableBytes, budget: layout.budget, maxPatches,
    writerBytes: layout.writerBytes, atlases: edit ? 2 : 1,
    maxMixed: Math.min(count(layout.pageSize), Math.floor((layout.budget - layout.tableBytes - layout.writerBytes) /
      (512 * layout.channels * (edit ? 2 : 1))) - reservedSlots({ maxPatches, edit })),
  }));
  return {
    scene, passes, prepare, estimates: Object.freeze(estimates),
    bindings: Object.fromEntries(volumes.map(({ id, bind }) => [id, { ...bind }])),
    options: { antialias: false, ...rest, prepare, passes: [...passes, ...(native ?? (pass ? [pass] : []))] },
    get diagnostics() { return Object.freeze(passes.map(p => p.diagnostics)); },
  };
}

const subjectCSS = `
  button.cr-voxel-subject {
    position: absolute; margin: 0; padding: 0; border: 0; border-radius: 45% / 28%;
    background: transparent; cursor: zoom-in; pointer-events: auto;
  }
  button.cr-voxel-subject:is(:hover, :focus-visible) {
    box-shadow: inset 0 0 32px #ffda7599, 0 0 24px 6px #ffc247aa;
  }
  button.cr-voxel-subject:focus-visible { outline: 4px solid white; outline-offset: -4px; }
  @media (forced-colors: active) { button.cr-voxel-subject { display: none; } }
`;

/**
 * @typedef {[number, number, number] | Float32Array} VoxelPoint
 * @typedef {{button: HTMLButtonElement, centre: VoxelPoint | (() => VoxelPoint),
 *   size: VoxelPoint, visible?: () => boolean}} VoxelSubject
 * @typedef {{canvas: HTMLCanvasElement, project(point: VoxelPoint): [number, number] | null}} SubjectContext
 */

/** @param {SubjectContext} ctx @param {VoxelSubject} subject */
function subjectBounds(ctx, { centre, size, visible }) {
  if (visible && !visible()) return null;
  const point = typeof centre === "function" ? centre() : centre;
  checkVector(point, 3, "voxel subject centre");
  const [x,y,z] = point, [w,h,d] = size;
  const { clientWidth: width, clientHeight: height } = ctx.canvas;
  let left = width, top = height, right = 0, bottom = 0;
  for (const dx of [-w/2,w/2]) for (const dy of [-h/2,h/2]) for (const dz of [-d/2,d/2]) {
    const p = ctx.project([x+dx, y+dy, z+dz]);
    if (!p) continue;
    left = Math.min(left, p[0]); right = Math.max(right, p[0]);
    top = Math.min(top, p[1]); bottom = Math.max(bottom, p[1]);
  }
  left = Math.max(0, left); right = Math.min(width, right);
  top = Math.max(0, top); bottom = Math.min(height, bottom);
  if (right <= left || bottom <= top) return null;
  // The displayed scene may be a CSS-scaled, lower-resolution canvas.
  return { left: `${100*left/width}%`, top: `${100*top/height}%`,
    width: `${100*(right-left)/width}%`, height: `${100*(bottom-top)/height}%` };
}

/**
 * Bind named buttons to world-space boxes in a native Cracktro3D pass.
 * @param {readonly VoxelSubject[]} targets
 */
export function subjects(targets) {
  if (!Array.isArray(targets)) throw new TypeError("Expected voxel subjects");
  const ids = new Set();
  for (const target of targets) {
    const { button, centre, size, visible } = record(target, "voxel subject", ["button","centre","size","visible"]);
    if (typeof HTMLButtonElement === "undefined" || !(button instanceof HTMLButtonElement) ||
        !button.id || ids.has(button.id) || button.type !== "button")
      throw new TypeError("Expected a unique voxel subject button with an id and type=button");
    ids.add(button.id);
    if (typeof centre !== "function") checkVector(centre, 3, "voxel subject centre");
    checkVector(size, 3, "voxel subject size");
    if (size.some(v => v <= 0)) throw new RangeError("Expected positive voxel subject size");
    if (visible !== undefined && typeof visible !== "function") throw new TypeError("Expected voxel subject visibility function");
  }
  function hide() {
    for (const { button } of targets) button.hidden = true;
  }
  hide();
  return {
    setup() {
      if (!document.getElementById("cr-voxel-subject-css"))
        document.head.append(Object.assign(document.createElement("style"), { id: "cr-voxel-subject-css", textContent: subjectCSS }));
      for (const { button } of targets) button.classList.add("cr-voxel-subject");
    },
    /** @param {SubjectContext} ctx */
    draw(ctx) {
      const bounds = targets.map(target => subjectBounds(ctx, target));
      targets.forEach(({ button }, i) => {
        if (bounds[i]) Object.assign(button.style, bounds[i]);
        button.toggleAttribute("hidden", !bounds[i]);
      });
    },
    dispose: hide,
  };
}

// Sample in local figure units, not elapsed frames: seeks and repeated graph samples agree.
export function bloodSpill(progress, seed, emit) {
  if (!finite(progress) || !finite(seed) || typeof emit !== "function")
    throw new TypeError("bloodSpill expects finite progress and seed and an emitter");
  if (progress <= 0 || progress >= 1) return;
  const fade = Math.min(1, (1 - progress) * 5);
  for (let i = 0; i < 10; i++) {
    const angle = seed * 2 * Math.PI + i * 2.4;
    const flight = .42 + (i * 7 % 10) * .038;
    const t = Math.min(1, progress / flight);
    const radius = (.18 + (i * 3 % 10) * .075) * t;
    const size = (.09 + i % 3 * .026) * fade;
    const landed = t === 1;
    const height = landed ? size * .28 : size;
    const width = landed ? size * 1.65 : size;
    const y = (1 - t) * (.6 + 8 * flight * flight * t) + height / 2;
    emit(Math.cos(angle) * radius, y, Math.sin(angle) * radius, width, height, landed);
  }
}

export { register };
export const CracktroVoxels = Object.freeze({ compile, register, subjects, bloodSpill });
if (typeof window !== "undefined") window.CracktroVoxels = CracktroVoxels;
