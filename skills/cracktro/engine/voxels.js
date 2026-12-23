// One opaque, depth-writing proxy per geometry-free Cracktro3D node.
import { createProgram, prepareShader } from "./shader-program.js";
import { atlasLayout, atlasPixels, LIMITS } from "./voxel-bricks.js";

export const DEBUG_VIEWS = Object.freeze(["off", "material", "story", "macro", "page", "owner", "steps", "lod", "bounds"]);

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

function determinant(m) {
  return m[0]*(m[5]*m[10]-m[6]*m[9]) - m[4]*(m[1]*m[10]-m[2]*m[9]) + m[8]*(m[1]*m[6]-m[2]*m[5]);
}

function draw({ gl, camera, scene, width, height }, gpu, volume) {
  const { node, program, textures } = gpu;
  if (!node.shown || node.opacity <= 0) return;
  const det = determinant(node.world);
  if (!det || !Number.isFinite(det)) throw new RangeError(`${node.id}: singular voxel transform`);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(det > 0 ? gl.FRONT : gl.BACK);
  gl.useProgram(program.handle);
  const u = program.uniform;
  gl.uniformMatrix4fv(u("viewProjection"), false, camera.viewProjection);
  gl.uniformMatrix4fv(u("view"), false, camera.view);
  gl.uniformMatrix4fv(u("world"), false, node.world);
  gl.uniform4f(u("lens"), 1 / camera.projection[0], 1 / camera.projection[5], camera.near, +(camera.type === "orthographic"));
  gl.uniform2f(u("pixelScale"), 2 / width, 2 / height);
  gl.uniform3fv(u("light"), scene.light);
  gl.uniform1i(u("highlight"), volume.render.highlight ?? 0);
  gl.uniform1f(u("fog"), volume.render.fog ?? 0);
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

export function createVoxelPass(volume, packed, sources) {
  const contexts = new WeakMap();
  const { id, palette, cellSize, render } = volume;
  const { pageSize, macroSize, pages, macros, channels, uniform, mixed, resident } = packed;
  let diagnostics;
  return {
    get diagnostics() { return diagnostics; },
    setup(renderer) {
      const { gl, scene } = renderer;
      const node = scene.nodes.get(id);
      if (!node || node.geometry) throw new Error(`${id}: expected a voxel transform group`);
      const max3D = gl.getParameter(gl.MAX_3D_TEXTURE_SIZE);
      if (pageSize.some(n => n > max3D)) throw new RangeError(`${id}: page table exceeds MAX_3D_TEXTURE_SIZE`);
      const atlas = atlasLayout(packed, resident, gl.getParameter(gl.MAX_TEXTURE_SIZE));
      const program = createProgram(gl, sources, `${id} raycast`, "300 es");
      const gpu = { program, node, textures: [], atlas };
      contexts.set(renderer, gpu);
      gl.useProgram(program.handle);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      texture(gl, gpu, "pages", gl.R32UI, gl.RED_INTEGER, pageSize, pages);
      texture(gl, gpu, "macros", gl.R8UI, gl.RED_INTEGER, macroSize, macros);
      texture(gl, gpu, "palette", gl.RGBA8, gl.RGBA, [256, 1], palette);
      texture(gl, gpu, "atlas", channels === 1 ? gl.R8UI : gl.RG8UI, channels === 1 ? gl.RED_INTEGER : gl.RG_INTEGER,
        [atlas.width, atlas.height], atlasPixels(packed, atlas));
      if (gl.getError() !== gl.NO_ERROR) throw new Error(`${id}: voxel texture allocation failed`);
      const u = program.uniform;
      gl.uniform3fv(u("grid"), packed.size);
      gl.uniform1f(u("cellSize"), cellSize);
      gl.uniform1i(u("columns"), atlas.columns);
      gl.uniform1i(u("stepLimit"), render.stepLimit ?? LIMITS.steps);
      gl.uniform1i(u("debugView"), DEBUG_VIEWS.indexOf(render.debug ?? "off"));
      gl.uniform1i(u("ao"), !!render.ao);
      gl.uniform1i(u("shadows"), !!render.shadows);
      diagnostics = Object.freeze({ atlas, pageSize: Object.freeze([...pageSize]), virtual: pages.length, resident,
        empty: pages.length - uniform - mixed, uniform, mixed, deduplicated: mixed - resident,
        dirty: 0, uploadedBytes: atlas.totalBytes, generated: 0, limits: LIMITS });
    },
    before(renderer) { draw(renderer, contexts.get(renderer), volume); },
    dispose(renderer) {
      const gpu = contexts.get(renderer);
      if (!gpu) return;
      for (const { handle } of gpu.textures) renderer.gl.deleteTexture(handle);
      gpu.program.dispose();
      contexts.delete(renderer);
    },
  };
}
