import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { compile, LIMITS } from "./cracktrocad.js";
import { Scene } from "./cracktro3d.js";
import { compileGraph } from "./shader-graph.js";

const near = (actual, expected, tolerance = 1e-6) => assert.ok(Math.abs(actual-expected) <= tolerance, `${actual} is not ${expected}`);
const mesh = (part, extra) => compile({ parts: [{ id: "p", ...part }], ...extra }).scene.geometries["cad:0"];
const volume = (part, extra) => compile({ parts: [{ id: "p", ...part }], ...extra }).measurements.parts.p.volume;

function assertClosed({ positions, normals }) {
  const edges = new Map(), key = i => positions.slice(i, i+3).map(x => Math.fround(x) || 0).join();
  for (let i = 0; i < positions.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(k => positions.slice(i+k, i+k+3));
    const u = b.map((x, k) => x-a[k]), v = c.map((x, k) => x-a[k]);
    const face = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    assert.ok(Math.hypot(...face) > 0, "degenerate triangle");
    for (const k of [0, 3, 6]) {
      const n = normals.slice(i+k, i+k+3);
      near(Math.hypot(...n), 1);
      assert.ok(n.reduce((sum, x, j) => sum + x*face[j], 0) > 0, "normal points inward");
      const edge = `${key(i+k)}>${key(i+(k+3)%9)}`;
      assert.ok(!edges.has(edge), "repeated edge");
      edges.set(edge, true);
    }
  }
  for (const edge of edges.keys()) assert.ok(edges.has(edge.split(">").reverse().join(">")), `open edge ${edge}`);
}

const polygon = (r, n) => n*r*r*Math.sin(2*Math.PI/n)/2;
const star = Array.from({ length: 24 }, (_, i) => {
  const r = i%2 ? 9 : 20, t = i*Math.PI/12;
  return [r*Math.cos(t), r*Math.sin(t)];
});
const shapes = {
  box: [{ shape: "box", size: [2, 3, 4] }, 24],
  "drilled box": [{ shape: "box", size: [40, 5, 30], holes: [{ at: [-10, 5], radius: 3 }, { at: [10, 5], radius: 3 },
    { at: [0, -8], size: [12, 4] }] }, 5*(1200 - 2*polygon(3, 48) - 48)],
  "rounded box": [{ shape: "box", size: [40, 5, 30], radius: 6 }, 5*(1200 - 4*36 + polygon(6, 48))],
  tube: [{ shape: "cylinder", radius: 5, bore: 2, height: 10 }, 10*(polygon(5, 48)-polygon(2, 48))],
  cylinder: [{ shape: "cylinder", radius: 5, height: 10 }, 10*polygon(5, 48)],
  cone: [{ shape: "cone", radius: 6, height: 9 }, 3*polygon(6, 48)],
  frustum: [{ shape: "cone", radius: 6, tip: 3, height: 9 }, 3*(polygon(6, 48)+polygon(3, 48)+polygon(1, 48)*18)],
  sphere: [{ shape: "sphere", radius: 5 }, 4/3*Math.PI*125, 8],
  "concave extrusion": [{ shape: "extrude", profile: [[0, 0], [30, 0], [30, 5], [5, 5], [5, 30], [0, 30], [0, 0]], depth: 4 }, 4*275],
  "star with bore": [{ shape: "extrude", profile: star, depth: 2, holes: [{ at: [0, 0], radius: 4 }] },
    2*(12*20*9*Math.sin(Math.PI/12) - polygon(4, 48))],
  washer: [{ shape: "revolve", profile: [[3, 0], [6, 0], [6, 1], [3, 1]] }, polygon(6, 48)-polygon(3, 48)],
  housing: [{ shape: "housing", size: [60, 20, 40], wall: 2 }, 60*20*40 - 56*18*36],
  "thick-corner housing": [{ shape: "housing", size: [60, 20, 40], wall: 3, floor: 1.5, radius: 2 },
    20*(2400 - 16 + polygon(2, 48)) - 18.5*54*34],
  "housing with ports": [{ shape: "housing", size: [60, 20, 40], wall: 2.1, floor: 3, radius: 5, cutouts: [
    { side: "front", at: [-8, 2], size: [12, 6], radius: 1 }, { side: "front", at: [10, 2], radius: 3 },
    { side: "back", at: [0, 0], size: [8, 4] }, { side: "left", at: [4, 0], radius: 2 }, { side: "right", at: [-4, 1], size: [6, 3] },
    { side: "bottom", at: [0, 0], size: [10, 8] }] },
    20*(2400 - 100 + polygon(5, 48)) - 17*(55.8*35.8 - 4*2.9**2 + polygon(2.9, 48))
      - 2.1*(72 - 4 + polygon(1, 48) + polygon(3, 48) + 32 + polygon(2, 48) + 18) - 3*80],
};
for (const [name, [part, expected, tolerance = 1e-6]] of Object.entries(shapes)) test(`${name} is a closed solid with the expected volume`, () => {
  assertClosed(mesh(part));
  near(volume(part), expected, tolerance);
});

test("gears are closed at every tooth count, with standard tip diameter", () => {
  for (const teeth of [6, 13, 24, 120]) {
    const part = { shape: "gear", teeth, module: 2, depth: 5, bore: 2 };
    assertClosed(mesh(part));
    const { positions } = mesh(part);
    let tip = 0;
    for (let i = 0; i < positions.length; i += 3) tip = Math.max(tip, Math.hypot(positions[i], positions[i+1]));
    near(tip, teeth+2);
  }
});

test("housing walls, floor and open top sit at the requested planes", () => {
  const { positions, normals } = mesh({ shape: "housing", size: [60, 20, 40], wall: 2, floor: 3 });
  const planes = new Set();
  for (let i = 0; i < positions.length; i += 3) [0, 1, 2].forEach(k => {
    if (Math.abs(normals[i+k]) === 1) planes.add(`${"xyz"[k]}${normals[i+k] > 0 ? "+" : "-"}${positions[i+k]}`);
  });
  assert.deepEqual([...planes].sort(), ["x+-28", "x+30", "x--30", "x-28", "y+-7", "y+10", "y--10", "z+-18", "z+20", "z--20", "z-18"].sort());
});

test("many random holes still triangulate exactly", () => {
  let seed = 7;
  const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
  for (let run = 0; run < 20; run++) {
    const holes = Array.from({ length: 20 }, (_, i) => ({ at: [(i%5)*20-40 + random()*6, Math.floor(i/5)*20-30 + random()*6],
      ...(random() < .5 ? { radius: 1+random()*5 } : { size: [2+random()*8, 2+random()*8] }) }));
    const part = { shape: "box", size: [120, 2, 100], holes };
    assertClosed(mesh(part, { segments: 24 }));
    near(volume(part, { segments: 24 }), 2*(12000 - holes.reduce((sum, h) => sum + (h.size ? h.size[0]*h.size[1] : polygon(h.radius, 24)), 0)), 1e-5);
  }
});

// ---------- rendered result ----------
function pose(result, values, aspect = 16/9) {
  const scene = new Scene(result.scene);
  result.options.passes[0].setup({ scene, drawList: [], width: aspect*900, height: 900 });
  const at = next => (scene.sample(aspect, { values: next }, undefined, result.options.update), scene);
  at(values);
  return { scene, at };
}
function project(scene, id, [x, y, z]) {
  const m = scene.nodes.get(id).world, v = scene.camera.viewProjection;
  const p = [0, 1, 2].map(i => m[i]*x + m[4+i]*y + m[8+i]*z + m[12+i]);
  const [cx, cy, cz, w] = [0, 1, 2, 3].map(i => v[i]*p[0] + v[4+i]*p[1] + v[8+i]*p[2] + v[12+i]);
  return [cx/w, cy/w, cz/w];
}
const cube = { id: "cube", shape: "box", size: [10, 10, 10] };
const span = (scene, id, a, b, aspect = 1) => {
  const p = project(scene, id, a), q = project(scene, id, b);
  return Math.hypot((p[0]-q[0])*aspect, p[1]-q[1]);
};

test("isometric foreshortens all axes equally; perspective shrinks far edges", () => {
  const iso = pose(compile({ parts: [cube] }), {}, 1).scene;
  const edges = [[5, -5, -5], [-5, 5, -5], [-5, -5, 5]].map(p => span(iso, "cube", [-5, -5, -5], p));
  near(edges[0], edges[1], 1e-5);
  near(edges[0], edges[2], 1e-5);
  near(span(iso, "cube", [-5, -5, 5], [5, -5, 5]), span(iso, "cube", [-5, -5, -5], [5, -5, -5]), 1e-5);
  const lens = pose(compile({ view: "perspective", parts: [cube] }), {}, 1).scene;
  assert.ok(span(lens, "cube", [-5, 5, 5], [5, 5, 5]) > 1.1*span(lens, "cube", [-5, 5, -5], [5, 5, -5]));
});

test("blueprint sheets are true-scale, third-angle and aligned", () => {
  const { scene } = pose(compile({ view: "blueprint", parts: [{ id: "slab", shape: "box", size: [40, 10, 20] }] }));
  const wide = 16/9, corner = [20, 5, 10];
  const front = project(scene, "slab", corner), top = project(scene, "top:slab", corner), right = project(scene, "right:slab", corner);
  near(front[0], top[0], 1e-6);
  near(front[1], right[1], 1e-6);
  assert.ok(top[1] > front[1] && right[0] > front[0]);
  const x = span(scene, "slab", [-20, 0, 0], [20, 0, 0], wide);
  near(span(scene, "slab", [0, -5, 0], [0, 5, 0], wide)/x, 10/40, 1e-5);
  near(span(scene, "top:slab", [0, 0, -10], [0, 0, 10], wide)/x, 20/40, 1e-5);
  near(span(scene, "right:slab", [0, 0, -10], [0, 0, 10], wide)/x, 20/40, 1e-5);
  near(span(scene, "slab", [0, 0, -10], [0, 0, 10], wide), 0, 1e-5);
});

const assembly = {
  parts: [{ id: "rig", rotation: [0, 30, 0], parts: [
    { id: "base", shape: "housing", size: [80, 24, 50], wall: 2, radius: 6 },
    { id: "lid", shape: "box", size: [80, 3, 50], radius: 6, position: [0, 13.5, 0], explode: [0, 40, 0] },
    { id: "arm", shape: "box", size: [6, 6, 60], position: [60, 0, 0], bind: { "rotation.y": { signal: "--turn", from: 0, to: 90 }, visible: "--show" } },
  ] }], explosion: "--open",
};

test("every view keeps the moving assembly in frame at any aspect", () => {
  const views = ["blueprint", "isometric", "perspective", { mode: "isometric", orbit: { signal: "--orbit", from: 0, to: 360 } },
    { mode: "perspective", fov: 80, orbit: { signal: "--orbit", from: 0, to: 360 } }];
  for (const view of views) for (const aspect of [.5, 1, 16/9]) for (const t of [0, .5, 1]) {
    const { scene } = pose(compile({ ...assembly, view }), { "--open": t, "--turn": t, "--orbit": t/3 }, aspect);
    for (const [id, [x, y, z]] of [["base", [40, 12, 25]], ["lid", [40, 1.5, 25]], ["arm", [3, 3, 30]]])
      for (let i = 0; i < 8; i++) {
        const p = project(scene, id, [i&1 ? x : -x, i&2 ? y : -y, i&4 ? z : -z]);
        assert.ok(Math.max(...p.map(Math.abs)) < 1, `${JSON.stringify(view)} ${id} leaves the frame at ${aspect}`);
      }
  }
});

test("the clipping planes contain a slim part that points at the camera", () => {
  const rod = { id: "p", shape: "box", size: [1, 1, 100] }, orbit = { signal: "--a", from: 0, to: 360 };
  const lens = { mode: "perspective", azimuth: 0, elevation: 0 };
  const cases = [
    ...[35, 80, 100].flatMap(fov => [1, 1.15].flatMap(fit => [{ ...lens, fov, fit }, { ...lens, fov, fit, orbit }])).map(view => [view, rod, 50]),
    [{ ...lens, fov: 80 }, { ...rod, size: [1, 1, 1], bind: { "position.z": { signal: "--a", from: 0, to: 100 } } }, .5],
    ["blueprint", rod, 50], [{ mode: "isometric", orbit }, rod, 50],
  ];
  for (const [view, part, z] of cases) {
    for (const aspect of [.5, 1, 16/9]) for (const t of [0, .1, .25, .5, 1]) {
      const { scene } = pose(compile({ view, parts: [part] }), { "--a": t }, aspect);
      const depths = [-z, z].flatMap(end => [-.5, .5].map(x => project(scene, "p", [x, x, end])[2]));
      assert.ok(Math.max(...depths.map(Math.abs)) < 1, `${JSON.stringify(view)} clips ${depths} at ${aspect}, ${t}`);
      assert.ok(scene.camera.near > scene.camera.far/2000, "near plane keeps depth precision");
    }
  }
});

test("turning and independently driven parts stay in frame between their end poses", () => {
  const turn = to => ({ signal: "--a", from: 0, to }), slide = signal => ({ signal, from: 0, to: 60 });
  const bar = { id: "p", shape: "box", size: [100, 10, 10] }, post = { id: "post", shape: "box", size: [4, 4, 4] };
  const joint = (name, child) => ({ id: name, position: [name === "j0" ? 0 : 30, 0, 0], bind: { "rotation.z": { signal: `--${name}`, from: -180, to: 180 } }, parts: [child] });
  const link = { id: "p", shape: "box", size: [30, 4, 4], position: [15, 0, 0] };
  const steps = Array.from({ length: 121 }, (_, i) => i/120), together = steps.map(t => ({ "--a": t }));
  const cases = {
    "two turns": [[{ ...bar, bind: { "rotation.z": turn(720) } }], [50, 5, 5], together],
    "ten turns": [[{ ...bar, bind: { "rotation.z": turn(3600) } }], [50, 5, 5], together],
    "two turns while sliding": [[{ ...bar, bind: { "rotation.z": turn(720), "position.x": { signal: "--a", from: 0, to: 80 } } }], [50, 5, 5], together],
    "diagonal arm": [[{ id: "hub", bind: { "rotation.z": turn(360) }, parts: [{ id: "p", shape: "box", size: [100, 4, 4], position: [35, 35, 0], rotation: [0, 0, 45] }] }], [50, 2, 2], together],
    "separate slides": [[post, { ...post, id: "p", bind: { "position.x": slide("--a"), "position.y": slide("--b") } }], [2, 2, 2],
      [0, 1].flatMap(a => [0, 1].map(b => ({ "--a": a, "--b": b })))],
    "cancelling slides": [[{ id: "lift", bind: { "position.y": { signal: "--a", from: 0, to: 100 } }, parts: [
      { id: "p", shape: "box", size: [10, 10, 10], bind: { "position.y": { signal: "--b", from: 0, to: -100 } } }] }], [5, 5, 5], [{ "--a": 1 }, { "--b": 1 }, { "--a": 1, "--b": 1 }]],
    "six joints": [[["j0", "j1", "j2", "j3", "j4", "j5"].reduceRight((child, name) => joint(name, child), link)], [15, 2, 2],
      steps.flatMap(t => [.5, t].map(rest => ({ "--j0": t, ...Object.fromEntries([1, 2, 3, 4, 5].map(i => [`--j${i}`, rest])) })))],
  };
  for (const [name, [parts, half, frames]] of Object.entries(cases)) for (const view of ["blueprint", "isometric", "perspective", { mode: "blueprint", fit: 1 }]) {
    const { scene, at } = pose(compile({ parts, view }), {});
    let widest = 0;
    for (const values of frames) {
      at(values);
      for (let i = 0; i < 8; i++) widest = Math.max(widest, ...project(scene, "p", half.map((x, k) => i >> k & 1 ? x : -x)).map(Math.abs));
    }
    assert.ok(widest < 1+1e-5, `${name} reaches ${widest} in ${JSON.stringify(view)}`);
  }
});

test("graph values pose the assembly absolutely, so seeking back leaves no residue", () => {
  const { scene, at } = pose(compile(assembly), {});
  const world = id => [...scene.nodes.get(id).world];
  const rest = world("lid"), arm = world("arm");
  near(rest[13], 13.5);
  at({ "--open": 1, "--turn": 1, "--show": 0 });
  near(world("lid")[13], 53.5, 1e-5);
  near(world("arm")[8], Math.sin(Math.PI*2/3), 1e-6);
  assert.equal(scene.nodes.get("arm").shown, false);
  at({ "--open": .5 });
  near(world("lid")[13], 33.5, 1e-5);
  at({});
  assert.deepEqual(world("lid"), rest);
  assert.deepEqual(world("arm"), arm);
  assert.throws(() => at({ "--open": NaN }), /non-finite graph output --open/);
});

test("blueprints outline a cylinder's sides unless it turns", () => {
  const pin = { id: "pin", shape: "cylinder", radius: 4, height: 10 };
  const lines = extra => {
    const placed = new Scene(compile({ view: { mode: "blueprint", sides: ["front"] }, parts: [{ ...pin, ...extra }] }).scene);
    return placed.nodes.get("pin/limb")?.geometry.positions;
  };
  assert.deepEqual(new Set(lines().filter((_, i) => i%3 === 0).map(Math.round)), new Set([4, -4]));
  assert.equal(lines({ rotation: [90, 0, 0] }), undefined);
  assert.equal(lines({ bind: { "rotation.x": "--turn" } }), undefined);
});

test("dimensions report measured geometry, not authored text", () => {
  const labels = view => compile({ view, parts: [{ id: "pin", shape: "cylinder", radius: 4, height: 25 }, { ...cube, position: [20, 0, 0] }],
    dimensions: [{ part: "pin", axis: "x" }, { part: "pin", axis: "y" }, { part: "cube", axis: "z" }] }).labels;
  assert.deepEqual(labels("isometric").map(l => l.text), ["Ø 8 mm", "25 mm", "10 mm"]);
  assert.deepEqual(labels("blueprint").map(l => l.node), ["pin", "pin", "top:cube"]);
  assert.throws(() => compile({ view: { mode: "blueprint", sides: ["front"] }, parts: [cube], dimensions: [{ part: "cube", axis: "z" }] }),
    /points at the camera/);
});

test("round parts report their true diameter at any segment count", () => {
  const round = [{ id: "a", shape: "cylinder", radius: 10, height: 6 }, { id: "b", shape: "cone", radius: 4, tip: 10, height: 6 },
    { id: "c", shape: "sphere", radius: 10 }, { id: "d", shape: "revolve", profile: [[4, -3], [10, 0], [4, 3]] }];
  for (const segments of [12, 13, 30, 48, 50, 127]) {
    const { labels, measurements } = compile({ segments, parts: round,
      dimensions: round.flatMap(({ id }) => ["x", "z"].map(axis => ({ part: id, axis }))) });
    assert.deepEqual(new Set(labels.map(l => l.text)), new Set(["Ø 20 mm"]), `${segments} segments`);
    for (const { size } of Object.values(measurements.parts)) assert.deepEqual([size[0], size[2]], [20, 20]);
  }
});

test("repeated parts share their blueprint outline per orientation", () => {
  const parts = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, shape: "sphere", radius: 5, position: [i*12, 0, 0], rotation: [0, i%2*45, 0] }));
  const { geometries } = compile({ parts, view: { mode: "blueprint", sides: ["front"] } }).scene;
  assert.equal(Object.keys(geometries).filter(name => name.includes(":limb:")).length, 2);
});

test("translucent shells draw after the parts inside them", () => {
  const { scene, options } = compile({ parts: [{ id: "shell", shape: "housing", size: [40, 20, 30], wall: 2, opacity: .3 }, cube],
    dimensions: [{ part: "shell", axis: "x" }] });
  const parsed = new Scene(scene), drawList = [...parsed.nodes.values()].filter(n => n.geometry).map(node => ({ node }));
  options.passes[0].setup({ scene: parsed, drawList, width: 16, height: 9 });
  assert.deepEqual(drawList.map(m => m.node.id), ["shell/edges", "cube", "shell", "shell/x0"]);
});

test("identical parts share one geometry", () => {
  const { scene } = compile({ parts: [cube, { ...cube, id: "other", position: [20, 0, 0] }] });
  assert.equal(Object.keys(scene.geometries).length, 1);
});

test("a finish skins the part through a Cracktro3D program without changing its geometry", () => {
  const part = { id: "p", shape: "box", size: [40, 6, 20], position: [5, 0, 0], color: "#224466" };
  const finish = { shader: "flow", face: "top", bind: { intensity: "--load" }, strength: "--glow" };
  const plain = compile({ parts: [part] }), { scene, options, measurements } = compile({ parts: [{ ...part, finish }, { ...part, id: "q", finish }] });
  assert.deepEqual(measurements.parts.p, plain.measurements.parts.p);
  assert.deepEqual(scene.geometries["cad:0"], plain.scene.geometries["cad:0"]);
  assert.equal(options.shaders.size, 1, "equal finishes share a program");
  const [[name, effect]] = options.shaders;
  assert.equal(effect.params.background, "#224466");
  assert.deepEqual(effect.bind, { intensity: "--load", cad_strength: "--glow" });
  assert.deepEqual(scene.materials[name], { program: name, blend: true });
  const compiled = compileGraph({ graph: effect.shader, params: effect.params }, true);
  assert.match(compiled.fragment, /pixel=/);
  const placed = new Scene(scene);
  options.update(placed, { values: { "--load": .5, "--glow": 1 } });
  placed.sample(1);
  const node = placed.nodes.get("p/finish"), m = node.world, { positions } = node.geometry, seen = [[], [], []];
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = positions.subarray(i, i+3);
    assert.ok(Math.abs(x) < .51 && Math.abs(y) < .51, "UV covers the face once");
    [0, 1, 2].forEach(k => seen[k].push(m[k]*x + m[4+k]*y + m[8+k]*z + m[12+k]));
    // From above, right is +X and up is -Z.
    near(m[2]*x + m[6]*y + m[10]*z, -20*y, 1e-4);
  }
  [[-15, 25], [-3, 3], [-10, 10]].forEach(([min, max], k) => {
    near(Math.min(...seen[k]), min, .2);
    near(Math.max(...seen[k]), max, .2);
  });
  assert.throws(() => options.update(placed, { values: { "--load": 2, "--glow": 1 } }), /flow\.intensity: expected 0 to 1/);
});

test("finishes accept typed graphs, keep authored programs and stay out of blueprints", () => {
  const part = { id: "p", shape: "cylinder", radius: 5, height: 4 };
  const graph = { nodes: { p: { op: "uv" }, d: { op: "distance", inputs: ["p", [.5, .5]] },
    ink: { op: "gradient", inputs: ["d", "#102030", "$tone"] }, out: { op: "opacity", inputs: ["ink", "d"] } }, output: "out" };
  const own = { shader: "pulse" }, spec = { parts: [{ ...part, finish: { shader: graph, params: { tone: "#54efd2" }, strength: .5 } }] };
  const { shaders } = compile(spec, { shaders: new Map([["mine", own]]) }).options;
  assert.equal(shaders.get("mine"), own);
  const { shader, params } = shaders.get("cad:finish:0");
  assert.doesNotThrow(() => compileGraph({ graph: shader, params }, true));
  assert.equal(params.cad_strength, .5);
  compile({ parts: [{ ...part, finish: { shader: "reveal" } }] });
  const sheet = compile({ ...spec, view: "blueprint" });
  assert.equal(sheet.options.shaders, undefined);
  assert.ok(!JSON.stringify(sheet.scene.objects).includes("/finish"));
});

test("a translucent part fades its finish, whether strength is fixed or a signal", () => {
  const plain = { nodes: { c: { op: "gradient", inputs: [0, "#102030", "#54efd2"] } }, output: "c" };
  const clear = { nodes: { ...plain.nodes, out: { op: "opacity", inputs: ["c", .5] } }, output: "out" };
  const alphas = (parts, glow) => {
    const { scene, options: { shaders } } = compile({ parts: parts.map((p, i) => ({ id: `p${i}`, shape: "box", size: [4, 4, 4], position: [i*9, 0, 0], ...p })) });
    return { programs: shaders.size, alpha: scene.objects.map(o => {
      const { shader: { nodes, output }, params, bind } = shaders.get(o.children.find(c => c.id.endsWith("/finish")).material);
      const read = x => typeof x === "number" ? x : x[0] === "$" ? (bind[x.slice(1)] ? glow : params[x.slice(1)]) : nodes[x].inputs.reduce((a, b) => a*read(b), 1);
      return read(nodes[output].inputs[1]);
    }) };
  };
  for (const [shader, own] of [[plain, 1], [clear, .5]]) for (const strength of [.8, "--glow"]) {
    const finish = { shader, strength }, { programs, alpha } = alphas([{ finish }, { finish, opacity: .05 }, { finish, opacity: .5 }, { finish }], .8);
    [.8, .04, .4, .8].forEach((x, i) => near(alpha[i], x*own));
    assert.equal(programs, 3, "only equal opacities share a program");
  }
});

test("a finish stays close to thin parts and walls, however large the assembly", () => {
  const finish = { shader: "pulse" }, far = { id: "far", shape: "box", size: [5, 5, 5], position: [900, 0, 0] };
  const lift = (part, ...others) => {
    const placed = new Scene(compile({ parts: [{ id: "p", finish, ...part }, ...others] }).scene);
    placed.sample(1);
    const { world: m, geometry: { positions } } = placed.nodes.get("p/finish");
    let top = -Infinity;
    for (let i = 0; i < positions.length; i += 3) top = Math.max(top, m[1]*positions[i] + m[5]*positions[i+1] + m[9]*positions[i+2] + m[13]);
    return top - part.size[1]/2;
  };
  const plate = { shape: "box", size: [100, .1, 50] }, housing = { shape: "housing", size: [100, 40, 60], wall: .1 };
  for (const part of [plate, housing]) {
    const alone = lift(part), beside = lift(part, far);
    assert.ok(alone > .003 && alone < .01, `${part.shape} lifted ${alone}`);
    assert.ok(beside > .003 && beside < .05, `${part.shape} lifted ${beside} beside a distant part`);
  }
  near(lift({ shape: "box", size: [100, 40, 60] }), .15, 1e-4);
});

test("annotations resolve to sheet nodes, with defaults that suit the paper", () => {
  const parts = [{ id: "a", shape: "box", size: [4, 4, 4] }, { id: "b", shape: "sphere", radius: 2, position: [9, 0, 0] }];
  const { annotations } = compile({ parts, view: "blueprint", annotations: [
    { kind: "callout", part: "a", text: "Block", side: "right" }, { kind: "measurement", part: "a", to: "b", progress: "--open" }] });
  assert.deepEqual(annotations.map(n => [n.node, n.to, n.color]), [["right:a", undefined, "#e8f3ff"], ["a", "b", "#e8f3ff"]]);
  assert.equal(compile({ parts, annotations: [{ kind: "circle", part: "a" }] }).annotations[0].corners.length, 8);
});

test("invalid finishes and annotations are rejected with their path", () => {
  const parts = finish => ({ parts: [{ id: "p", shape: "box", size: [4, 4, 4], finish }, { id: "g", parts: [] }] });
  const note = annotation => ({ ...parts(), annotations: [annotation] });
  for (const [spec, error] of [
    [parts({ shader: "surface" }), /p\.finish\.shader: surface moves vertices/],
    [parts({ shader: "plaid" }), /p\.finish: Unknown shader preset plaid/],
    [parts({ shader: { vertex: "./a.vert", fragment: "./a.frag" } }), /p\.finish\.shader: unknown field vertex/],
    [parts({ shader: { nodes: {}, output: "x", displacement: "x" } }), /unknown field displacement/],
    [parts({ shader: "flow", params: { density: 99 } }), /p\.finish: flow\.density: expected 1 to 32/],
    [parts({ shader: "flow", bind: { color: "--x" } }), /bind\.color: expected a float parameter/],
    [parts({ shader: "flow", bind: { intensity: "red" } }), /bind\.intensity: expected --graph-signal/],
    [parts({ shader: "flow", strength: 2 }), /p\.finish: strength/],
    [parts({ shader: "flow", face: "inside" }), /p\.finish\.face/],
    [{ parts: [{ id: "g", finish: { shader: "flow" }, parts: [{ id: "p", shape: "sphere", radius: 1 }] }] }, /finish need a shape/],
    [note({ kind: "underline", part: "p" }), /annotations\[0\]\.kind/],
    [note({ kind: "callout", part: "nope", text: "x" }), /annotations\[0\]\.part: expected a part id/],
    [note({ kind: "callout", part: "p" }), /a callout needs text/],
    [note({ kind: "arrow", part: "p" }), /annotations\[0\]\.to: expected a part id/],
    [note({ kind: "circle", part: "g" }), /circle needs a part with a shape/],
    [note({ kind: "circle", part: "p", at: [0, 0, 0] }), /unknown field at/],
    [note({ kind: "circle", part: "p", side: "top" }), /side: not shown in this view/],
    [note({ kind: "circle", part: "p", brush: "crayon" }), /brush: expected pencil/],
    [note({ kind: "circle", part: "p", progress: 2 }), /progress/],
  ]) assert.throws(() => compile(spec), error);
});

test("invalid input is rejected with its path", () => {
  const part = extra => ({ parts: [{ ...cube, ...extra }] }), one = extra => ({ parts: [{ id: "p", ...extra }] }), shell = extra => ({ parts: [{ id: "h", shape: "housing", size: [40, 20, 30], wall: 2, ...extra }] });
  for (const [spec, message] of [
    [null, /spec: expected/], [{}, /parts: expected an array/], [{ parts: [] }, /parts/], [{ parts: [cube], render() {} }, /spec\.render/],
    [{ parts: [cube], camera: {} }, /unknown field camera/], [{ parts: [cube, cube] }, /duplicate cube/],
    [part({ shape: "loft" }), /shape: expected box/], [part({ shape: "constructor" }), /shape: expected box/], [part({ scale: 2 }), /unknown field scale/],
    [part({ size: [1, NaN, 1] }), /size\[1\]/], [part({ size: [1, 0, 1] }), /size\[1\]/], [part({ size: [1, 1, Infinity] }), /size\[2\]/], [part({ size: [1, 1, 1e9] }), /size\[2\]/],
    [part({ position: [0, 0] }), /position/], [part({ radius: 5 }), /half the shorter/], [part({ color: "red" }), /#rrggbb/], [part({ id: "a b" }), /id: expected/],
    [part({ size: new Float32Array(3) }), /size/], [part({ holes: [{ at: [5, 0], radius: 2 }] }), /holes\[0\]: must stay inside/],
    [part({ holes: [{ at: [0, 0], radius: 2 }, { at: [1, 0], radius: 2 }] }), /holes\[1\]: overlaps/], [part({ holes: [{ at: [0, 0] }] }), /holes\[0\]\.radius/],
    [part({ bind: { opacity: "--x" } }), /unknown field opacity/], [part({ bind: { explosion: "--x" } }), /needs explode/], [part({ bind: { visible: "x" } }), /--graph-signal/],
    [one({ shape: "extrude", depth: 1, profile: [[0, 0], [5, 5], [5, 0], [0, 5]] }), /simple polygon/],
    [one({ shape: "revolve", profile: [[-1, 0], [5, 0], [5, 5]] }), /profile\[0\]\[0\]/],
    [one({ shape: "gear", teeth: 9.5, module: 1, depth: 1 }), /teeth/],
    [shell({ wall: 15 }), /no cavity/], [shell({ cutouts: [{ side: "top", at: [0, 0], radius: 1 }] }), /side/],
    [shell({ cutouts: [{ side: "front", at: [0, -8], radius: 3 }] }), /cutouts\(front\)\[0\]: must stay inside/],
    [{ parts: [cube], view: "xray" }, /view: expected/], [{ parts: [cube], view: { mode: "blueprint", orbit: "--o" } }, /unknown field orbit/],
    [{ parts: [cube], view: { mode: "isometric", azimuth: 30 } }, /isometric needs/], [{ parts: [cube], view: { mode: "blueprint", sides: ["top", "front"] } }, /starting with front/],
    [{ parts: [cube], explosion: 1 }, /no part has explode/], [{ parts: [cube], segments: 1000 }, /segments/], [{ parts: [{ id: "g", parts: [] }] }, /at least one shape/],
    [{ parts: Array.from({ length: LIMITS.parts+1 }, (_, i) => ({ ...cube, id: `p${i}` })) }, /parts: expected/],
    [{ segments: 128, parts: Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, shape: "sphere", radius: i+1 })) }, /vertices/],
    [{ parts: [cube], dimensions: [{ part: "nope", axis: "x" }] }, /dimensions\[0\]\.part/],
  ]) assert.throws(() => compile(spec), error => error.message.startsWith("CracktroCAD: ") && message.test(error.message), `${JSON.stringify(spec)?.slice(0, 120)}`);
  const cycle = { ...cube };
  cycle.parts = [cycle];
  assert.throws(() => compile({ parts: [cycle] }), /nested/);
});

test("the guide example compiles and opens", async () => {
  const [, source] = (await readFile(new URL("../cracktrocad.md", import.meta.url), "utf8")).match(/```js\n(CracktroDeck\.slide[\s\S]*?)```/);
  let module;
  runInNewContext(source, { CracktroDeck: { slide: value => { module = value; } } });
  const { scene } = pose(compile(module.build({ h: () => ({}) }).graph.scene3D.cad), { "--open": 1 });
  near(scene.nodes.get("lid").world[13], 74.5, 1e-5);
});
