// Cracktro3D: scene data in, one sampled frame out. See cracktro3d.md.
import { createProgram, materialUniforms, prepareShader } from "./shader-program.js";

const Cracktro3D = (() => {
  const fail = message => { throw new Error(`Cracktro3D: ${message}`); };
  const zero = [0, 0, 0], one = [1, 1, 1];
  const matrix = () => new Float32Array(16);
  const finite = x => Number.isFinite(x) && Number.isFinite(Math.fround(x));
  function numbers(a, length) {
    if (!(Array.isArray(a) || ArrayBuffer.isView(a)) || !a.length || (length && a.length !== length)) return false;
    for (let i = 0; i < a.length; i++) if (!finite(a[i])) return false;
    return true;
  }
  function vector(value, path) {
    if (!numbers(value, 3)) fail(`${path}: expected three finite numbers`);
    return new Float32Array(value);
  }
  function color(value, path) {
    if (typeof value !== "string") return vector(value, path);
    if (!/^#[0-9a-f]{6}$/i.test(value)) fail(`${path}: expected #rrggbb`);
    return new Float32Array(value.slice(1).match(/../g).map(x => parseInt(x, 16) / 255));
  }
  function record(value, path, fields) {
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(`${path}: expected an object`);
    if (fields) for (const key of Object.keys(value))
      if (!fields.includes(key)) fail(`${path}: unknown field ${key}`);
    return value;
  }

  // Column-major, column vectors. Local transform is T Rz Ry Rx S.
  function compose(out, position, rotation, scale, i = 0) {
    composeTRS(out, position[0], position[1], position[2], rotation[0], rotation[1], rotation[2], scale[0], scale[1], scale[2], i);
  }
  function composeTRS(out, x, y, z, a, b, c, sx, sy, sz, i) {
    const u = Math.cos(a), v = Math.sin(a), p = Math.cos(b), q = Math.sin(b), r = Math.cos(c), s = Math.sin(c);
    out[i] = r*p*sx; out[i+1] = s*p*sx; out[i+2] = -q*sx; out[i+3] = 0;
    out[i+4] = (r*q*v-s*u)*sy; out[i+5] = (s*q*v+r*u)*sy; out[i+6] = p*v*sy; out[i+7] = 0;
    out[i+8] = (r*q*u+s*v)*sz; out[i+9] = (s*q*u-r*v)*sz; out[i+10] = p*u*sz; out[i+11] = 0;
    out[i+12] = x; out[i+13] = y; out[i+14] = z; out[i+15] = 1;
  }
  function multiply(out, a, b) {
    for (let i = 0; i < 16; i += 4) {
      const x = b[i], y = b[i+1], z = b[i+2], w = b[i+3];
      for (let j = 0; j < 4; j++) out[i+j] = a[j]*x + a[j+4]*y + a[j+8]*z + a[j+12]*w;
    }
  }
  // Pivot is always in object coordinates. World space changes the basis
  // of the offset, not the point it rotates about.
  function applyPose(n, pose, delta, base) {
    const { x, y, z, rx, ry, rz, scale } = pose;
    const p = n.pivot ?? zero;
    base.set(n.world);
    composeTRS(delta, x, y, z, rx, ry, rz, scale, scale, scale, 0);
    for (let i = 0; i < 3; i++) {
      const pivot = n.space === "world"
        ? base[i]*p[0] + base[4+i]*p[1] + base[8+i]*p[2] + base[12+i] : p[i];
      delta[12+i] += pivot;
      for (let j = 0; j < 3; j++) delta[12+j] -= delta[4*i+j]*pivot;
    }
    if (n.space === "world") multiply(n.world, delta, base);
    else multiply(n.world, base, delta);
  }
  function cameraMatrices(camera, aspect) {
    const { position: eye, target, view, projection: p, near, far, height, fov } = camera;
    let x = eye[0]-target[0], y = eye[1]-target[1], z = eye[2]-target[2];
    const length = Math.sqrt(x*x + y*y + z*z);
    if (!length) fail("camera.position and target must differ");
    x /= length; y /= length; z /= length;
    const horizontal = Math.sqrt(x*x + z*z);
    const a = horizontal ? z/horizontal : 1, b = horizontal ? -x/horizontal : 0;
    view[0] = a; view[4] = 0; view[8] = b;
    view[1] = y*b; view[5] = z*a-x*b; view[9] = -y*a;
    view[2] = x; view[6] = y; view[10] = z;
    for (let j = 0; j < 3; j++) view[12+j] = -view[j]*eye[0]-view[j+4]*eye[1]-view[j+8]*eye[2];
    view[15] = 1;
    const ortho = camera.type === "orthographic";
    p[5] = ortho ? 2/height : 1/Math.tan(fov*Math.PI/360);
    p[0] = p[5]/aspect;
    p[10] = (ortho ? 2 : far+near)/(near-far);
    p[11] = ortho ? 0 : -1;
    p[14] = (ortho ? far+near : 2*far*near)/(near-far);
    p[15] = ortho ? 1 : 0;
    multiply(camera.viewProjection, p, view);
  }

  const shapes = ["box", "plane", "sphere", "cylinder", "lines", "points"];
  function primitive(name) {
    const positions = [], normals = [], indices = [];
    function vertex(x, y, z, a, b, c) {
      positions.push(x, y, z);
      normals.push(a, b, c);
    }
    if (name === "box" || name === "plane") {
      for (const axis of name === "plane" ? [2] : [0, 1, 2]) {
        for (const sign of name === "plane" ? [1] : [-1, 1]) {
          const k = positions.length/3;
          for (const [u, v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            const xyz = [], n = [0,0,0];
            xyz[axis] = sign/2; n[axis] = sign;
            xyz[(axis+1)%3] = sign*u/2; xyz[(axis+2)%3] = v/2;
            vertex(...xyz, ...n);
          }
          indices.push(k,k+1,k+2, k,k+2,k+3);
        }
      }
    } else if (name === "sphere" || name === "cylinder") {
      const sides = 32, sphere = name === "sphere", rows = sphere ? 16 : 1;
      for (let j = 0; j <= rows; j++) {
        const angle = Math.PI*(j/rows-.5), radius = sphere ? Math.cos(angle) : 1;
        for (let i = 0; i < sides; i++) {
          const t = i*2*Math.PI/sides, x = radius*Math.cos(t), y = Math.sin(angle), z = radius*Math.sin(t);
          vertex(x/2,y/2,z/2, x,sphere ? y : 0,z);
          const k = j*sides+i, l = j*sides+(i+1)%sides;
          if (j) indices.push(k-sides,k,l, k-sides,l,l-sides);
        }
      }
      if (!sphere) for (const sign of [-1,1]) {
        const k = positions.length/3;
        vertex(0,sign/2,0, 0,sign,0);
        for (let i = 0; i <= sides; i++) {
          const t = -sign*i*2*Math.PI/sides;
          vertex(Math.cos(t)/2,sign/2,Math.sin(t)/2, 0,sign,0);
          if (i) indices.push(k,k+i,k+i+1);
        }
      }
    } else return { mode: name, positions: name === "lines" ? [-.5,0,0,.5,0,0] : zero };
    return { positions, normals, indices };
  }
  function geometry(spec, path) {
    record(spec, path, ["positions", "normals", "indices", "mode"]);
    const { positions, normals, indices, mode = "triangles" } = spec;
    if (!numbers(positions) || positions.length%3) fail(`${path}.positions: expected finite xyz triples`);
    if (normals !== undefined && (!numbers(normals) || normals.length !== positions.length))
      fail(`${path}.normals: need one finite normal per vertex`);
    if (indices !== undefined && (!numbers(indices) || !indices.every(i => Number.isInteger(i) && i >= 0 && i < positions.length/3)))
      fail(`${path}.indices: expected in-range vertex indices`);
    const count = indices ? indices.length : positions.length/3;
    if (!["points", "lines", "triangles"].includes(mode) || count % (mode === "lines" ? 2 : mode === "points" ? 1 : 3))
      fail(`${path}: expected complete triangles, lines (pairs) or points`);
    return { mode, count, positions: new Float32Array(positions), normals: normals && new Float32Array(normals),
      indices: indices && new Uint32Array(indices), version: 0 };
  }

  function illustration(spec, path) {
    record(spec, path, ["brush", "hatch", "density", "mode", "hidden", "silhouette", "crease", "angle", "paper", "stroke"]);
    const { brush = "graphite", hatch = "hatch", density = 20, mode = 1, hidden = 0,
      silhouette = 3, crease = 1.2, angle = 35 } = spec;
    if (!["graphite", "ink"].includes(brush) || !["none", "hatch", "crosshatch"].includes(hatch) ||
        ![density, mode, hidden, silhouette, crease, angle].every(finite) || density <= 0 ||
        mode < 0 || mode > 2 || hidden < 0 || hidden > 1 || silhouette < 0 || crease < 0 || angle < 0 || angle > 180)
      fail(`${path}: invalid illustration settings`);
    return { brush, hatch, density, mode, hidden, silhouette, crease, angle,
      paper: color(spec.paper ?? "#faf8f0", `${path}.paper`), stroke: color(spec.stroke ?? "#202730", `${path}.stroke`) };
  }
  const materialFields = ["program", "color", "opacity", "pointSize", "uniforms", "depth", "blend", "cull", "illustration"];
  function material(spec, path) {
    record(spec, path, materialFields);
    const { program = "lit", opacity = 1, pointSize = 5, uniforms = {}, depth = true, blend = false, cull = false } = spec;
    if (typeof program !== "string" || !program || !finite(opacity) || !finite(pointSize) ||
        ![depth, blend, cull].every(x => typeof x === "boolean")) fail(`${path}: invalid material settings`);
    for (const [name, value] of Object.entries(record(uniforms, `${path}.uniforms`)))
      if (materialUniforms.includes(name) || !/^[A-Za-z_]\w*$/.test(name) || !finite(value))
        fail(`${path}.uniforms.${name}: expected a non-reserved float uniform`);
    const mat = { program, color: color(spec.color ?? "#8ccfff", path), opacity, pointSize, uniforms: { ...uniforms }, depth, blend, cull };
    if (spec.illustration !== undefined) {
      if (!["lit", "unlit"].includes(program) || Object.keys(uniforms).length || !depth || blend || opacity !== 1)
        fail(`${path}: illustration needs an opaque built-in material with depth and no custom uniforms`);
      mat.illustration = illustration(spec.illustration, `${path}.illustration`);
    }
    return mat;
  }
  function bind(slots, target, bindings = {}, camera = false) {
    const id = camera ? "camera" : target.id;
    for (const [path, name] of Object.entries(record(bindings, `${id}.bind`))) {
      const [field, component] = path.split(".");
      let object = target, key = field;
      if ((camera ? ["position", "target"] : ["position", "rotation", "scale", "color"]).includes(field)) {
        object = target[field];
        key = (field === "color" ? "rgb" : "xyz").indexOf(component);
        if (component?.length !== 1 || key < 0 || path !== `${field}.${component}`) fail(`${id}: invalid binding ${path}`);
      } else if (!camera && field === "uniforms" && component && Object.hasOwn(target.uniforms, component) && path === `uniforms.${component}`) {
        object = target.uniforms; key = component;
      } else if (!camera && target.illustration && ["illustration.mode", "illustration.hidden"].includes(path)) {
        object = target.illustration; key = component;
      } else if (!camera && target.explode && path === "explosion") {
        key = "explosion";
      } else if (camera || !["visible", "opacity", "pointSize"].includes(path)) fail(`${id}: invalid binding ${path}`);
      if (typeof name !== "string" || !/^--[\w-]+$/.test(name)) fail(`${id}.${path}: expected --graph-output`);
      slots.push({ object, key, name, base: object[key] });
    }
  }
  class Scene {
    constructor(spec = {}) {
      record(spec, "scene", ["camera", "light", "geometries", "materials", "objects", "ambient"]);
      this.nodes = new Map();
      this.order = [];
      this.geometries = new Map();
      this.materials = new Map([["lit", material({}, "lit")], ["unlit", material({ program: "unlit" }, "unlit")]]);
      this.slots = [];
      this.light = vector(spec.light ?? [.4, .85, .55], "light");
      if (!Math.hypot(...this.light)) fail("light: expected nonzero direction");
      const c = record(spec.camera ?? {}, "camera", ["type", "position", "target", "fov", "near", "far", "height", "bind"]);
      const { type = "perspective", fov = 42, near = .05, far = 200, height = 8 } = c;
      if (!["perspective", "orthographic"].includes(type) || ![fov, near, far, height].every(finite) ||
          fov <= 0 || fov >= 180 || near <= 0 || far <= near || height <= 0) fail("camera: invalid projection or clipping range");
      this.camera = { type, fov, near, far, height, position: vector(c.position ?? [4,3,6], "camera.position"),
        target: vector(c.target ?? zero, "camera.target"), projection: matrix(), view: matrix(), viewProjection: matrix() };
      bind(this.slots, this.camera, c.bind, true);
      for (const [name, data] of Object.entries(record(spec.geometries ?? {}, "geometries"))) {
        if (shapes.includes(name)) fail(`reserved geometry ${name}`);
        this.geometries.set(name, geometry(data, name));
      }
      for (const [name, data] of Object.entries(record(spec.materials ?? {}, "materials"))) {
        if (this.materials.has(name)) fail(`reserved material ${name}`);
        this.materials.set(name, material(data, name));
      }
      if (spec.objects !== undefined && !Array.isArray(spec.objects)) fail("objects: expected an array");
      for (const item of spec.objects ?? []) this.add(item);
    }
    add(item, parentId) {
      record(item, "object", ["id", "children", "geometry", "material", "color", "instances", "visible", "bind", "position", "rotation", "scale",
        "ambient", "pivot", "space", "icon", "state", "billboard", "explode"]);
      const { id, children = [], icon, state, billboard = true, instances = 0, visible = true } = item;
      const { geometry: shape = icon !== undefined ? "plane" : item.children ? undefined : "box" } = item;
      if (typeof id !== "string" || !id) fail("object needs a string id");
      if (this.nodes.has(id)) fail(`duplicate id ${id}`);
      if (!Array.isArray(children) || typeof visible !== "boolean") fail(`${id}: expected children array and boolean visible`);
      if (icon !== undefined) {
        if (typeof icon !== "string" || !icon.trim() || shape !== "plane" || typeof billboard !== "boolean" ||
            (state !== undefined && typeof state !== "string")) fail(`${id}: invalid icon plane`);
      } else if (item.billboard !== undefined || state !== undefined) fail(`${id}: billboard and state require an icon`);
      const parent = this.nodes.get(parentId);
      if (parentId !== undefined && !parent) fail(`${id}: unknown parent ${parentId}`);
      if (shapes.includes(shape) && !this.geometries.has(shape)) this.geometries.set(shape, geometry(primitive(shape), shape));
      const g = this.geometries.get(shape);
      if (shape !== undefined && !g) fail(`${id}: unknown geometry ${shape}`);
      const mat = this.materials.get(item.material ?? (g?.normals && !icon ? "lit" : "unlit"));
      if (!mat) fail(`${id}: unknown material ${item.material}`);
      if (icon && (mat.program !== "unlit" || Object.keys(mat.uniforms).length)) fail(`${id}: icons require an unlit material without custom uniforms`);
      if (!Number.isSafeInteger(instances) || instances < 0 || instances > 1000000 || (instances && !g))
        fail(`${id}: invalid instance capacity`);
      const node = { id, parent, geometry: g, material: mat, visible: +visible, world: matrix(),
        ambient: item.ambient !== false,
        position: vector(item.position ?? zero, `${id}.position`), rotation: vector(item.rotation ?? zero, `${id}.rotation`),
        scale: vector(item.scale ?? one, `${id}.scale`), color: color(item.color ?? (icon && !item.material ? one : mat.color), `${id}.color`),
        opacity: mat.opacity, pointSize: mat.pointSize, uniforms: { ...mat.uniforms } };
      if (icon) Object.assign(node, { icon, state, billboard });
      if (mat.illustration) {
        if (icon || g?.mode !== "triangles") fail(`${id}: illustration requires triangle geometry`);
        node.illustration = { ...mat.illustration };
      }
      if (item.explode !== undefined) {
        node.explode = vector(item.explode, `${id}.explode`);
        node.explosion = 0;
      }
      if (item.pivot !== undefined) node.pivot = vector(item.pivot, `${id}.pivot`);
      if (item.space !== undefined) {
        if (!["local", "world"].includes(item.space)) fail(`${id}.space: expected local or world`);
        node.space = item.space;
      }
      if (instances) {
        node.instances = new Float32Array(instances*19);
        node.count = 0;
        node.version = 0;
        node.instance = (index, position, rgb = one, scale = one, rotation = zero) => {
          if (!Number.isInteger(index) || index < 0 || index >= instances) fail(`${id}: instance outside capacity`);
          if (!numbers(position, 3) || !numbers(rgb, 3) || !numbers(scale, 3) || !numbers(rotation, 3))
            fail(`${id}: instance ${index} needs finite position, RGB, scale and rotation triples`);
          compose(node.instances, position, rotation, scale, index*19);
          node.instances.set(rgb, index*19+16);
          node.version++;
        };
      }
      bind(this.slots, node, item.bind);
      this.nodes.set(id, node);
      this.order.push(node);
      for (const child of children) this.add(child, id);
      return node;
    }
    sample(aspect, frame, snapshot, update) {
      for (let i = 0; i < this.slots.length; i++) {
        const slot = this.slots[i];
        const value = frame?.values?.[slot.name] ?? slot.base;
        if (!finite(value)) fail(`non-finite graph output ${slot.name}`);
        slot.object[slot.key] = value;
      }
      update?.(this, frame, snapshot);
      for (let i = 0; i < this.order.length; i++) {
        const n = this.order[i];
        if (!n.instances) continue;
        const capacity = n.instances.length / 19;
        if (!Number.isSafeInteger(n.count) || n.count < 0 || n.count > capacity)
          fail(`${n.id}: count ${n.count} outside instance capacity ${capacity}`);
      }
      cameraMatrices(this.camera, aspect);
      for (let i = 0; i < this.order.length; i++) {
        const n = this.order[i];
        compose(n.world, n.position, n.rotation, n.scale);
        if (n.explode) for (let j = 0; j < 3; j++) n.world[12+j] += n.explosion * n.explode[j];
        if (n.parent) multiply(n.world, n.parent.world, n.world);
        n.shown = n.visible > 0 && (!n.parent || n.parent.shown);
        if (frame?.ambient && n.shown) {
          const pose = n.ambient ? frame.ambient[n.id] : undefined;
          if (pose?.strength) applyPose(n, pose, this.delta ??= matrix(), this.base ??= matrix());
          n.intensity = (n.parent?.intensity ?? 1) * (pose?.intensity ?? 1);
        }
      }
    }
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in mat4 instance;
    layout(location=6) in vec3 tint;
    uniform mat4 viewProjection, world;
    uniform bool instanced, lit;
    uniform vec3 light, color;
    uniform float pointSize;
    out vec3 rgb;
    void main() {
      mat4 model = instanced ? world * instance : world;
      gl_Position = viewProjection * model * vec4(position, 1.);
      gl_PointSize = pointSize;
      rgb = color * (instanced ? tint : vec3(1.));
      if (lit) {
        vec3 n = normalize(transpose(inverse(mat3(model))) * normal);
        rgb *= .38 + .62 * max(0., dot(n, normalize(light)));
      }
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 rgb;
    uniform float opacity;
    out vec4 pixel;
    void main() { pixel = vec4(rgb, opacity); }`;

  // Expand only illustrated triangles. Each corner carries the face plane and its
  // three neighbours; camera motion changes facing, never the topology buffer.
  const drawingStride = 22;
  function drawingVertices(g) {
    const data = new Float32Array(g.count * drawingStride), edges = new Map();
    const keys = [];
    for (let i = 0; i < g.positions.length; i += 3) {
      // Weld split normals and the trigonometric seams of the built-in primitives.
      keys.push(Array.from(g.positions.subarray(i, i + 3), x => Math.abs(x) < 1e-12 ? 0 : x).join(","));
    }
    for (let i = 0; i < g.count; i += 3) {
      const ids = [i,i+1,i+2].map(j => g.indices ? g.indices[j] : j);
      const [a,b,c] = ids.map(j => g.positions.subarray(3*j, 3*j+3));
      const u = b.map((x,j) => x-a[j]), v = c.map((x,j) => x-a[j]);
      const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      const length = Math.hypot(...normal);
      if (!length || new Set(ids.map(j => keys[j])).size < 3) continue;
      const plane = normal.map(x => x / length);
      plane.push(-a[0]*plane[0]-a[1]*plane[1]-a[2]*plane[2]);
      for (let j = 0; j < 3; j++) {
        const at = (i+j)*drawingStride, p = 3*ids[j];
        data.set(g.positions.subarray(p,p+3), at);
        data.set(g.normals ? g.normals.subarray(p,p+3) : plane, at+3);
        data.set(plane, at+6);
        const x = keys[ids[(j+1)%3]], y = keys[ids[(j+2)%3]];
        const key = x < y ? `${x}/${y}` : `${y}/${x}`;
        const offset = i*drawingStride + 10 + 4*j, other = edges.get(key);
        if (!other) edges.set(key, { offset, plane });
        else for (let k = 0; k < 3*drawingStride; k += drawingStride) {
          data.set(plane, other.offset+k);
          data.set(other.plane, offset+k);
        }
      }
    }
    return data;
  }

  const drawingProgram = {
    vertex: `#version 300 es
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in mat4 instance;
      layout(location=6) in vec3 tint;
      layout(location=7) in vec4 face;
      layout(location=8) in mat3x4 adjacent;
      uniform mat4 viewProjection, world;
      uniform bool instanced, lit;
      uniform vec4 eye;
      uniform vec3 color, light, widths;
      out vec3 rgb, local, bary;
      out float tone;
      flat out vec3 lines;
      void main() {
        mat4 model = instanced ? world * instance : world;
        mat4 inv = inverse(model);
        vec4 viewer = inv * eye;
        bool front = dot(viewer, face) > 0.;
        for (int i = 0; i < 3; i++) {
          vec4 other = adjacent[i];
          bool contour = other.xyz == vec3(0.) || front != (dot(viewer, other) > 0.);
          bool fold = dot(face.xyz, other.xyz) < widths.z;
          lines[i] = contour ? widths.x : fold ? widths.y : 0.;
        }
        bary = vec3(0.);
        bary[gl_VertexID % 3] = 1.;
        local = position;
        tone = .38 + .62 * max(0., dot(normalize(transpose(mat3(inv))*normal), normalize(light)));
        rgb = color * (instanced ? tint : vec3(1.)) * (lit ? tone : 1.);
        gl_Position = viewProjection * model * vec4(position, 1.);
      }`,
    fragment: `#version 300 es
      precision highp float;
      in vec3 rgb, local, bary;
      in float tone;
      flat in vec3 lines;
      uniform vec3 paper, stroke;
      uniform float opacity, mode, hidden, density;
      uniform int hatch;
      uniform bool graphite, occluded;
      out vec4 pixel;
      float stripe(float phase) {
        float d = max(.001, fwidth(phase));
        return (1. - smoothstep(.025, .025+d, abs(fract(phase)-.5))) * (1.-smoothstep(.2,.6,d));
      }
      void main() {
        float sketch = clamp(mode,0.,1.), shade = clamp(mode-1.,0.,1.);
        vec3 width = mix(max(lines, vec3(.7)), lines, sketch);
        vec3 dist = bary / max(fwidth(bary), vec3(.000001));
        vec3 edge = smoothstep(vec3(-.5), vec3(.5), width-dist) * sign(width);
        float mark = max(edge.x,max(edge.y,edge.z));
        vec3 p = local*density;
        float first = dot(p, vec3(.71,.84,.53));
        float second = dot(p, vec3(-.64,.78,-.82));
        float fill = hatch > 0 ? stripe(first)*(.95-.75*tone) : 0.;
        if (hatch > 1) fill = max(fill, stripe(second)*(.9-.8*tone));
        float grain = graphite ? .66 + .31*fract(dot(floor(p*11.),vec3(.37,.61,.89))) : 1.;
        if (occluded) {
          float dash = step(.42, fract(dot(p, vec3(.94,.86,.76))));
          pixel = vec4(stroke, hidden*mark*grain*dash*(1.-shade));
        } else {
          vec3 base = mix(paper, rgb, sketch*.23);
          pixel = vec4(mix(mix(base,stroke,grain*max(mark,sketch*fill)),rgb,shade),opacity);
        }
      }`,
  };

  function drawStyle(gl, u, style, occluded) {
    gl.uniform3f(u("widths"), style.silhouette, style.crease, Math.cos(style.angle*Math.PI/180));
    gl.uniform3fv(u("paper"), style.paper);
    gl.uniform3fv(u("stroke"), style.stroke);
    gl.uniform1f(u("density"), style.density);
    gl.uniform1f(u("mode"), style.mode);
    gl.uniform1i(u("graphite"), style.brush === "graphite");
    gl.uniform1i(u("hatch"), style.hatch === "none" ? 0 : style.hatch === "hatch" ? 1 : 2);
    gl.uniform1i(u("occluded"), occluded);
    gl.uniform1f(u("hidden"), style.hidden);
  }

  const iconProgram = {
    vertex: `#version 300 es
      layout(location=0) in vec3 position;
      layout(location=2) in mat4 instance;
      layout(location=6) in vec3 tint;
      uniform mat4 viewProjection, world, view;
      uniform bool instanced, billboard;
      uniform vec3 color;
      out vec3 rgb;
      out vec2 uv;
      void main() {
        mat4 model = instanced ? world * instance : world;
        vec2 size = vec2(length(model[0].xyz), length(model[1].xyz));
        vec3 offset = billboard ? transpose(mat3(view)) * vec3(position.xy * size, 0.)
                                : mat3(model) * vec3(position.xy, 0.);
        gl_Position = viewProjection * (model[3] + vec4(offset, 0.));
        uv = vec2(.5 + position.x, .5 - position.y);
        rgb = color * (instanced ? tint : vec3(1.));
      }`,
    fragment: `#version 300 es
      precision highp float;
      in vec3 rgb;
      in vec2 uv;
      uniform sampler2D glyph;
      uniform float opacity;
      out vec4 pixel;
      void main() { pixel = vec4(rgb, opacity) * texture(glyph, uv); }`,
  };

  class Renderer {
    constructor(canvas, scene, options = {}) {
      this.canvas = canvas;
      this.scene = scene;
      this.camera = scene.camera;
      this.options = options;
      this.programs = new Map();
      this.buffers = new Map();
      this.drawings = new Map();
      this.meshes = new Map();
      this.iconTextures = new Map();
      this.drawList = [];
      this.cleanup = [];
      this.pass = options.pass;
      this.passes = [];
      const passes = options.passes ?? (options.pass ? [options.pass] : []);
      if (!Array.isArray(passes) || (options.passes && options.pass)) fail("provide passes as an array or one pass");
      for (const pass of passes) {
        record(pass, "pass");
        for (const key of ["setup", "before", "after", "draw", "dispose"])
          if (pass[key] !== undefined && typeof pass[key] !== "function") fail(`pass.${key}: expected a function`);
      }
      this.gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true,
        antialias: options.antialias ?? true });
      if (!this.gl) fail("WebGL2 unavailable");
      this.drawBuffers = [this.gl.BACK];
      try {
        this.resize(canvas.width, canvas.height);
        this.prepare();
        for (const pass of passes) {
          this.passes.push(pass); // Even a partially initialized pass owns its resources.
          this.invoke(pass, "setup");
        }
      } catch (error) {
        try { this.dispose(); }
        catch (cleanup) { throw new AggregateError([error, cleanup], `Cracktro3D setup failed: ${error.message}`, { cause: error }); }
        throw error;
      }
    }
    invoke(pass, key) {
      const callback = pass[key];
      if (!callback) return;
      this.reset();
      try {
        if (key === "setup" || key === "dispose") callback.call(pass, this);
        else callback.call(pass, this, this.frame, this.snapshot);
      } finally { this.reset(); }
    }
    resize(width, height) {
      if (![width, height].every(x => finite(x) && x > 0)) fail("expected positive viewport dimensions");
      this.width = this.canvas.width = Math.max(1, Math.round(width));
      this.height = this.canvas.height = Math.max(1, Math.round(height));
    }
    iconTexture({ icon, state }) {
      const key = JSON.stringify([icon, state]);
      if (this.iconTextures.has(key)) return this.iconTextures.get(key);
      const icons = globalThis.CracktroDeck?.icons;
      if (!icons?.draw) fail(`${icon}: load CracktroDeck.icons before preparing icon planes`);
      const canvas = this.canvas.ownerDocument.createElement("canvas");
      canvas.width = canvas.height = 256;
      icons.draw(canvas.getContext("2d"), icon, 0, 0, canvas.width, { color: "#ffffff", state, mode: "spatial" });
      const gl = this.gl;
      const texture = gl.createTexture() || fail(`${icon}: cannot allocate texture`);
      this.cleanup.push(() => gl.deleteTexture(texture));
      this.reset();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.iconTextures.set(key, texture);
      return texture;
    }
    prepare() {
      if (this.disposed) fail("renderer disposed");
      const gl = this.gl;
      const buffer = (data, target = gl.ARRAY_BUFFER) => {
        const handle = gl.createBuffer() || fail("cannot allocate buffer");
        this.cleanup.push(() => gl.deleteBuffer(handle));
        gl.bindBuffer(target, handle);
        gl.bufferData(target, data, target === gl.ARRAY_BUFFER ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        return handle;
      };
      function attribute(handle, location, size, stride = 0, offset = 0, divisor = 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, handle);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
        if (divisor) gl.vertexAttribDivisor(location, divisor);
      }
      for (const n of this.scene.order) {
        const g = n.geometry;
        if (!g || this.meshes.has(n)) continue;
        const special = n.icon ? iconProgram : n.illustration ? drawingProgram : null;
        const name = special ?? n.material.program;
        const builtin = name === "lit" || name === "unlit";
        if (!this.programs.has(name)) {
          const sources = special ?? (builtin ? { vertex, fragment } : this.options.programs?.get(name));
          if (typeof sources?.vertex !== "string" || typeof sources.fragment !== "string")
            fail(`${n.id}: unknown program ${name} or missing vertex/fragment source`);
          const shader = createProgram(gl, sources, n.icon ? "icon" : n.illustration ? "illustration" : name, "300 es");
          shader.floats = new Set();
          shader.apply = sources.apply;
          this.cleanup.push(shader.dispose);
          this.programs.set(name, shader);
          if (builtin) this.programs.set(name === "lit" ? "unlit" : "lit", shader);
        }
        const texture = n.icon && this.iconTexture(n);
        const vao = gl.createVertexArray() || fail("cannot allocate vertex array");
        this.cleanup.push(() => gl.deleteVertexArray(vao));
        gl.bindVertexArray(vao);
        let b;
        if (n.illustration) {
          if (!this.drawings.has(g)) this.drawings.set(g, { positions: buffer(drawingVertices(g)), version: g.version });
          b = this.drawings.get(g);
          const stride = drawingStride*4;
          attribute(b.positions, 0, 3, stride);
          attribute(b.positions, 1, 3, stride, 12);
          for (let i = 0; i < 4; i++) attribute(b.positions, 7+i, 4, stride, 24+16*i);
        } else {
          if (!this.buffers.has(g)) this.buffers.set(g, {
            positions: buffer(g.positions), normals: g.normals && buffer(g.normals),
            indices: g.indices && buffer(g.indices, gl.ELEMENT_ARRAY_BUFFER), version: g.version,
          });
          b = this.buffers.get(g);
          attribute(b.positions, 0, 3);
          if (b.normals) attribute(b.normals, 1, 3);
          if (b.indices) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.indices);
        }
        const mesh = { node: n, vao, buffers: b, program: this.programs.get(name), mode: gl[g.mode.toUpperCase()] };
        if (texture) mesh.texture = texture;
        for (const key of Object.keys(n.uniforms)) mesh.program.floats.add(key);
        if (n.instances) {
          mesh.instances = buffer(n.instances.byteLength);
          for (let i = 0; i < 4; i++) attribute(mesh.instances, i+2, 4, 76, i*16, 1);
          attribute(mesh.instances, 6, 3, 76, 64, 1);
        }
        this.meshes.set(n, mesh);
        this.drawList.push(mesh);
      }
      gl.bindVertexArray(null);
    }
    // Set all state used by the framework, not a synchronous getParameter snapshot.
    reset() {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.drawBuffers(this.drawBuffers);
      gl.readBuffer(gl.BACK);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_IMAGES, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindSampler(0, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindTexture(gl.TEXTURE_3D, null);
      gl.useProgram(null);
      gl.viewport(0, 0, this.width, this.height);
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.RASTERIZER_DISCARD);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SAMPLE_COVERAGE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.DITHER); gl.lineWidth(1);
      gl.frontFace(gl.CCW); gl.cullFace(gl.BACK);
      gl.depthFunc(gl.LESS); gl.depthRange(0, 1); gl.depthMask(true);
      gl.colorMask(true, true, true, true);
      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    render(frame, snapshot) {
      if (this.disposed) fail("renderer disposed");
      const { gl, scene, options } = this;
      this.frame = frame;
      this.snapshot = snapshot;
      scene.sample(this.width/this.height, frame, snapshot, options.update);
      this.reset();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (let i = 0; i < this.passes.length; i++) this.invoke(this.passes[i], "before");
      let showHidden = false;
      for (let i = 0; i < this.drawList.length; i++) {
        const mesh = this.drawList[i], n = mesh.node;
        if (!n.shown || n.opacity <= 0 || (n.instances && n.count === 0)) continue;
        const { geometry: g, material: m } = n;
        const { vao, buffers: b, program: shader, mode } = mesh;
        gl.bindVertexArray(vao);
        if (b.version !== g.version) {
          gl.bindBuffer(gl.ARRAY_BUFFER, b.positions);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, n.illustration ? drawingVertices(g) : g.positions);
          if (b.normals) {
            gl.bindBuffer(gl.ARRAY_BUFFER, b.normals);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.normals);
          }
          b.version = g.version;
        }
        if (n.instances && (mesh.version !== n.version || mesh.count < n.count)) {
          gl.bindBuffer(gl.ARRAY_BUFFER, mesh.instances);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, n.instances, 0, n.count*19);
          mesh.version = n.version;
          mesh.count = n.count;
        }
        const blend = !!mesh.texture || m.blend || n.opacity < 1;
        if (m.depth) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
        if (m.cull) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
        if (blend) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
        gl.depthMask(!blend);
        gl.useProgram(shader.handle);
        const u = shader.uniform;
        gl.uniformMatrix4fv(u("viewProjection"), false, this.camera.viewProjection);
        gl.uniformMatrix4fv(u("world"), false, n.world);
        gl.uniform1i(u("instanced"), !!n.instances);
        if (mesh.texture) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, mesh.texture);
          gl.uniform1i(u("glyph"), 0);
          gl.uniform1i(u("billboard"), n.billboard);
          gl.uniformMatrix4fv(u("view"), false, this.camera.view);
        }
        if (n.illustration) {
          const { position: p, target: t, type } = this.camera, style = n.illustration;
          if (type === "orthographic") gl.uniform4f(u("eye"), p[0]-t[0], p[1]-t[1], p[2]-t[2], 0);
          else gl.uniform4f(u("eye"), p[0], p[1], p[2], 1);
          drawStyle(gl, u, style, false);
          showHidden ||= !blend && style.hidden > 0 && style.mode < 2;
        }
        gl.uniform1i(u("lit"), m.program === "lit" && !!(b.normals || n.illustration));
        gl.uniform3fv(u("light"), scene.light);
        if (frame?.ambient && n.intensity !== 1) {
          const rgb = this.tint ??= new Float32Array(3);
          for (let i = 0; i < 3; i++) rgb[i] = Math.min(1, Math.max(0, n.color[i] * n.intensity));
          gl.uniform3fv(u("color"), rgb);
        } else gl.uniform3fv(u("color"), n.color);
        gl.uniform1f(u("opacity"), n.opacity);
        gl.uniform1f(u("pointSize"), n.pointSize);
        // Uniforms persist on a shared program, even across draws and seeks.
        for (const key of shader.floats) shader.set(key, Object.hasOwn(n.uniforms, key) ? n.uniforms[key] : 0, true);
        shader.apply?.(shader, frame, this.width, this.height, options.adapt?.(snapshot, n, frame));
        if (b.indices) gl.drawElementsInstanced(mode, g.count, gl.UNSIGNED_INT, 0, n.count ?? 1);
        else gl.drawArraysInstanced(mode, 0, g.count, n.count ?? 1);
      }
      // Only after every opaque surface has written depth can we see which
      // strokes are behind another part. This pass never changes that depth.
      if (showHidden) {
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.GREATER); gl.depthMask(false);
        gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE);
        for (const mesh of this.drawList) {
          const { node: n, program, vao } = mesh, style = n.illustration;
          if (!style || !n.shown || n.opacity < 1 || style.hidden <= 0 || style.mode >= 2) continue;
          gl.bindVertexArray(vao);
          gl.useProgram(program.handle);
          const u = program.uniform;
          gl.uniformMatrix4fv(u("world"), false, n.world);
          gl.uniform1i(u("instanced"), !!n.instances);
          drawStyle(gl, u, style, true);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, n.geometry.count, n.count ?? 1);
        }
        this.reset();
      }
      for (let i = 0; i < this.passes.length; i++) {
        const pass = this.passes[i];
        this.invoke(pass, pass.after ? "after" : "draw");
      }
    }
    project([x,y,z]) {
      const m = this.camera.viewProjection;
      const w = m[3]*x+m[7]*y+m[11]*z+m[15], depth = m[2]*x+m[6]*y+m[10]*z+m[14];
      if (w <= 0 || Math.abs(depth) > w) return null;
      return [(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w)*this.canvas.clientWidth/2,
        (1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*this.canvas.clientHeight/2];
    }
    anchor(id, [x,y,z] = zero) {
      const n = this.scene.nodes.get(id);
      if (!n?.shown || n.opacity <= 0) return null;
      const m = n.world;
      return this.project([m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]]);
    }
    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      const errors = [];
      while (this.passes.length) {
        try { this.invoke(this.passes.pop(), "dispose"); }
        catch (error) { errors.push(error); }
      }
      this.gl.bindVertexArray(null);
      this.gl.useProgram(null);
      for (const release of this.cleanup.reverse()) release();
      this.cleanup.length = this.drawList.length = 0;
      this.programs.clear(); this.buffers.clear(); this.drawings.clear(); this.meshes.clear();
      this.iconTextures.clear();
      if (errors.length === 1) throw errors[0];
      if (errors.length) throw new AggregateError(errors, "Cracktro3D pass disposal failed");
    }
  }

  function slide(host, spec, options = {}) {
    const forced = window.matchMedia("(forced-colors: active)");
    if (options.maxRenderSize !== undefined && (!Number.isSafeInteger(options.maxRenderSize) || options.maxRenderSize < 1))
      fail("expected a positive maxRenderSize");
    const maxSize = Math.min(options.maxRenderSize ?? Infinity, options.shaders ? 1920 : Infinity);
    let canvas, renderer, observer, frame, snapshot, dirty, sampled, isolation, controller, programs;
    function scaleToFit() {
      return Math.min(1, maxSize / Math.max(host.clientWidth, host.clientHeight));
    }
    function release() {
      host.removeAttribute("data-rendered");
      const previous = renderer;
      renderer = undefined;
      previous?.dispose();
    }
    function draw(time, sample) {
      if (!canvas) return;
      sampled = true;
      const changed = sample !== frame;
      frame = sample;
      if (!renderer) return;
      try {
        const next = options.snapshot?.(frame);
        if (!dirty && !changed && next === snapshot) return;
        snapshot = next;
        canvas.hidden = forced.matches;
        if (forced.matches) {
          host.removeAttribute("data-rendered");
          dirty = false;
          return;
        }
        const scale = scaleToFit();
        const width = Math.round(host.clientWidth * scale), height = Math.round(host.clientHeight * scale);
        if (!width || !height) return;
        if (renderer.width !== width || renderer.height !== height) renderer.resize(width, height);
        renderer.render(frame, snapshot);
      } catch (error) {
        release();
        canvas.hidden = true;
        console.error("Cracktro3D: draw failed; using slide fallback", error);
        return;
      }
      if (!host.hasAttribute("data-rendered")) host.setAttribute("data-rendered", "");
      dirty = false;
    }
    function refresh() { dirty = true; }
    function lost(event) { event.preventDefault(); release(); }
    function restore() {
      try {
        const scale = scaleToFit();
        canvas.width = Math.round(host.clientWidth * scale) || 1;
        canvas.height = Math.round(host.clientHeight * scale) || 1;
        canvas.hidden = false;
        renderer = new Renderer(canvas, new Scene(spec), { ...options, programs });
        refresh();
        if (sampled) draw(0, frame);
      } catch (error) {
        release();
        console.warn("Cracktro3D: using slide fallback", error);
      }
    }
    function leave() {
      controller?.abort();
      controller = programs = undefined;
      observer?.disconnect();
      forced.removeEventListener("change", refresh);
      window.removeEventListener("cracktro:scheme", refresh);
      if (!canvas) return;
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
      const gl = canvas.getContext("webgl2");
      try { release(); }
      finally {
        canvas.remove();
        host.style.isolation = isolation;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        canvas = frame = snapshot = observer = undefined;
      }
    }
    return {
      async enter() {
        leave();
        programs = new Map(options.programs);
        if (options.prepare || options.shaders) {
          const { signal } = controller = new AbortController();
          try {
            if (options.prepare) {
              await options.prepare({ signal });
              if (signal.aborted) return;
            }
            for (const [name, effect] of options.shaders ?? []) {
              if (programs.has(name) || name === "lit" || name === "unlit") fail(`duplicate program ${name}`);
              const sources = await prepareShader(effect, { signal, material: true, debug: options.debug });
              if (signal.aborted) return;
              programs.set(name, sources);
            }
          } catch (error) {
            if (!signal.aborted) throw error;
            return;
          }
        }
        canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        isolation = host.style.isolation;
        host.style.isolation = "isolate";
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1";
        host.prepend(canvas);
        canvas.addEventListener("webglcontextlost", lost);
        canvas.addEventListener("webglcontextrestored", restore);
        forced.addEventListener("change", refresh);
        window.addEventListener("cracktro:scheme", refresh);
        observer = new ResizeObserver(refresh);
        observer.observe(host);
        // The animation worker may not have delivered this visit's first frame yet.
        sampled = false;
        restore();
      },
      tick: draw,
      still() { refresh(); draw(0, frame); },
      leave,
    };
  }
  return { Scene, Renderer, slide };
})();
export const { Scene, Renderer, slide } = Cracktro3D;
if (typeof window !== "undefined") window.Cracktro3D = Cracktro3D;
