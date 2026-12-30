import { createProgram, finite, record, shaderSource } from "./shader-program.js";
import { count, index } from "./voxel-bricks.js";

const asset = file => new URL(`./assets/voxels/${file}`, import.meta.url).href;
const registry = new Map([
  ["city", { url: asset("city.glsl"), defaults: { pitch: 16, width: 10, height: 0, risk: .85 } }],
  ["replace", { url: asset("replace.glsl"), defaults: { from: 1, to: 1, story: -1 } }],
]);

// Only a reviewed module can register a URL object. Scene data selects a name.
export function register(name, url, defaults = {}) {
  if (typeof name !== "string" || !/^[A-Za-z][\w-]*$/.test(name) || registry.has(name))
    throw new TypeError("Invalid or duplicate voxel program name");
  if (!(url instanceof URL) || !/^https?:$/.test(url.protocol) || url.origin !== globalThis.location?.origin ||
      !url.pathname.endsWith(".glsl") || url.search || url.hash || url.username || url.password)
    throw new TypeError("Register a reviewed same-origin .glsl file URL");
  const values = Object.values(record(defaults, name));
  if (values.length > 4 || !values.every(finite)) throw new TypeError("Expected up to four finite voxel parameter defaults");
  registry.set(name, { url: url.href, defaults: { ...defaults } });
}

function parameters(program, overrides, out, offset) {
  const { keys, values, name, maxMaterial, layout } = program;
  if (overrides !== undefined) {
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides) || ArrayBuffer.isView(overrides))
      throw new TypeError(`${name}: expected voxel parameters`);
    for (const key in overrides) if (!keys.includes(key) || !finite(overrides[key]))
      throw new TypeError(`${name}: unknown or non-finite parameter ${key}`);
  }
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = overrides && Object.hasOwn(overrides,key) ? overrides[key] : values[i];
    if ((name === "city" || name === "replace") &&
        (key === "risk" ? value < 0 || value > 1 : !Number.isInteger(value)))
      throw new RangeError(`${name}: invalid parameter ${key}`);
    out[offset+i] = value;
  }
  const x = out[offset], y = out[offset+1], z = out[offset+2];
  if (name === "city" && (maxMaterial < 3 || x < 1 || x > 1024 || y < 1 || y > x || z < 1 || z > layout.size[1]))
    throw new RangeError("city requires three palette roles and valid pitch, width, height and risk");
  if (name === "replace" && (x < 0 || x > maxMaterial || y < 0 || y > maxMaterial ||
      z < -1 || z > 255 || (z >= 0 && layout.channels !== 2)))
    throw new RangeError("Invalid replacement material or story");
}

export function writerSpec(spec, layout, maxMaterial, edit = false) {
  const { program: name, seed = edit ? 0 : undefined, params, bricks } = record(spec, "voxel program",
    edit ? ["program","seed","params"] : ["type","program","seed","params","bricks"]);
  const entry = registry.get(name);
  if (!entry || name === (edit ? "city" : "replace")) throw new TypeError("Expected a registered voxel program");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError("Expected a uint32 voxel seed");
  const keys = Object.keys(entry.defaults), values = new Float32Array(4);
  values.set(Object.values(entry.defaults));
  if (name === "city") values[2] = layout.size[1];
  const program = { name, url: entry.url, seed, keys, values, layout, maxMaterial, edit };
  parameters(program, params, values, 0);
  if (bricks !== undefined) {
    if (!Array.isArray(bricks) || bricks.length > count(layout.pageSize)) throw new TypeError("Expected generator brick coordinates");
    program.candidates = new Uint32Array(bricks.length);
    const seen = new Set();
    for (let i = 0; i < bricks.length; i++) {
      const coord = bricks[i];
      if (!Array.isArray(coord) || coord.length !== 3 ||
          layout.pageSize.some((n,k) => !Number.isInteger(coord[k]) || coord[k] < 0 || coord[k] >= n))
        throw new RangeError("Invalid generator brick coordinate");
      const key = index(...coord, layout.pageSize);
      if (seen.has(key)) throw new RangeError("Duplicate generator brick coordinate");
      seen.add(key);
      program.candidates[i] = key;
    }
  }
  return program;
}

export async function prepareWriter(program, signal) {
  const [vertex, template, body] = await Promise.all([
    shaderSource(asset("write.vert"), signal), shaderSource(asset("write.frag"), signal), shaderSource(program.url, signal),
  ]);
  const fragment = template.replace("// REGISTERED_VOXEL_AT", () => body);
  return { vertex, fragment };
}

class Jobs {
  constructor(capacity) {
    this.data = new Uint32Array(capacity * 8);
    this.floats = new Float32Array(this.data.buffer);
    this.count = 0;
  }
  add(key, slot, checkpoint, program, overrides) {
    const i = this.count * 8;
    if (i >= this.data.length) throw new RangeError("Voxel writer capacity exceeded");
    this.data[i] = key;
    this.data[i+1] = slot;
    this.data[i+2] = checkpoint;
    this.data[i+3] = program.seed;
    parameters(program, overrides, this.floats, i+4);
    this.count++;
  }
}

// An edit samples the immutable checkpoint in the opposite texture. Splitting
// destinations by owner avoids a framebuffer/sampler feedback loop in WebGL2.
export class AtlasWriter {
  constructor(gpu, volume) {
    this.gpu = gpu;
    this.volume = volume;
    this.targets = [];
    this.programs = [];
    if (volume.edit) this.jobs = [new Jobs(volume.maxPatches), new Jobs(volume.maxPatches)];
  }
  setup(renderer, packed, shaders) {
    const { gl } = renderer;
    const { atlas, handles } = this.gpu;
    const { generator, edit, layout } = this.volume;
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    if (!this.vao || !this.buffer) throw new Error("Cannot allocate voxel writer buffers");
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, layout.writerBytes, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_INT, 32, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(1, 1);
    for (const texture of edit ? [handles.atlas, handles.alternate] : [handles.atlas]) {
      const fbo = gl.createFramebuffer();
      if (!fbo) throw new Error("Cannot allocate voxel framebuffer");
      this.targets.push(fbo);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw new Error("Incomplete voxel framebuffer");
    }
    for (const kind of ["generator","edit"]) {
      if (!this.volume[kind]) continue;
      const program = createProgram(gl, shaders[kind], `voxel ${this.volume[kind].name}`, "300 es");
      this.programs.push(program);
      this[kind] = program;
      gl.useProgram(program.handle);
      const u = program.uniform;
      gl.uniform3iv(u("pageSize"), packed.pageSize);
      gl.uniform3iv(u("gridSize"), packed.size);
      gl.uniform2i(u("atlasSize"), atlas.width, atlas.height);
      gl.uniform1i(u("columns"), atlas.columns);
      gl.uniform1i(u("sourceAtlas"), 0);
      if (kind === "generator" && u("sourceAtlas")) throw new Error("Only editable programs may sample existing voxels");
    }
    if (generator && packed.resident) {
      const list = new Jobs(packed.resident);
      for (let i = 0; i < packed.resident; i++) list.add(packed.keys[i], i, 0, generator);
      this.submit(gl, 0, this.generator, list);
    }
    if (edit) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[0]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, handles.alternate);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0,0, 0,0, atlas.width,atlas.height);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Voxel checkpoint generation failed");
    renderer.reset();
  }
  submit(gl, owner, program, jobs) {
    const { atlas, handles } = this.gpu;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[owner]);
    gl.viewport(0,0,atlas.width,atlas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    gl.useProgram(program.handle);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, jobs.data, 0, jobs.count * 8);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, owner ? handles.atlas : handles.alternate ?? null);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, jobs.count);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  run(renderer) {
    const { gl } = renderer;
    for (let owner = 0; owner < 2; owner++) {
      const jobs = this.jobs[owner];
      if (jobs.count) this.submit(gl, owner, this.edit, jobs);
    }
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("Voxel update failed before ownership change");
    renderer.reset();
  }
  dispose(gl) {
    for (const program of this.programs) program.dispose();
    for (const fbo of this.targets) gl.deleteFramebuffer(fbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.buffer) gl.deleteBuffer(this.buffer);
  }
}
