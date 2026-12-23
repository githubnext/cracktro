/* global CracktroDeck */
import { Renderer, Scene } from "../engine/cracktro3d.js";
import { dimensions, index, packBricks } from "../engine/voxel-bricks.js";
import { snapshotRouter } from "../engine/voxel-patches.js";
import { createVoxelPass, prepareRaycast, QUALITY } from "../engine/voxels.js";

const query = new URLSearchParams(location.search);
const work = query.get("work") ?? "city";
const backend = query.get("backend") ?? "bricks";
const quality = query.get("quality") ?? "high";
const size = { discrete: [160,8,160], dense: [128,128,128], checker: [128,128,128], dirty: [128,128,128],
  heightfield: [512,512,512], city: [256,96,256] }[work];
const dirty = work === "dirty" ? Math.ceil(.02 * 4096) : 0;
const revision = frame => Math.round((frame?.t ?? 0) * 60);
const palette = new Uint8Array(1024);
palette.set([118,199,226,0, 116,245,207,0, 253,160,102,0], 4);
const rgb = [null, [118/255,199/255,226/255], [116/255,245/255,207/255], [253/255,160/255,102/255]];

// The two backends receive exactly the same occupied cells, including hidden cells.
function visit(emit) {
  for (let z = 0; z < size[2]; z++) for (let x = 0; x < size[0]; x++) {
    if (work === "discrete") {
      if (!(x & 1) && !(z & 1)) emit(x, 4, z, 1);
    } else if (work === "heightfield") {
      emit(x, Math.round(256 + 32*Math.cos(x/41) + 22*Math.sin(z/33)), z, 1);
    } else if (work === "city") {
      if (x%16 >= 10 || z%16 >= 10) continue;
      const height = 8 + ((x>>4)*37 + (z>>4)*13) % 57;
      for (let y = 0; y < height; y++) emit(x, y, z, height > 60 ? 3 : y === height-1 ? 2 : 1);
    } else {
      for (let y = 0; y < size[1]; y++) {
        if (work === "dense") emit(x, y, z, 1);
        else if (((x+y+z) & 1) === 0) {
          // Encode the brick id into 12 occupied cells to defeat static deduplication.
          const bit = (x&7) + (y&7)*8 + (z&7)*64;
          const id = (x>>3) + (y>>3)*16 + (z>>3)*256;
          emit(x, y, z, bit < 24 ? 1 + ((id >> (bit>>1)) & 1) : 1);
        }
      }
    }
  }
}

async function prepare() {
  if (!Array.isArray(size) || !["instances","bricks"].includes(backend) || !Object.hasOwn(QUALITY, quality))
    throw Error("Unknown comparison");
  const inside = query.has("inside"), ortho = query.has("ortho");
  const cellSize = 4 / Math.max(...size);
  const group = { id: "field", bind: { "rotation.y": "--turn" }, children: [] };
  const scene = { objects: [group], camera: {
    type: ortho ? "orthographic" : "perspective", height: 7, position: inside ? [0,.04,.12] : [5,5,7],
  } };
  const options = { antialias: false };
  if (quality !== "high") options.maxRenderSize = QUALITY[quality];
  let cells = 0;
  if (backend === "instances") {
    visit(() => cells++);
    scene.materials = { cube: { cull: true, color: "#ffffff" } };
    const capacity = 1000000;
    for (let i = 0; i < cells; i += capacity)
      group.children.push({ id: `batch-${i}`, material: "cube", instances: Math.min(capacity, cells-i) });
    const offsets = [];
    function init(nodes) {
      offsets.length = 0;
      const position = [0,0,0], scale = [cellSize,cellSize,cellSize];
      let batch, i = 0;
      visit((x,y,z,m) => {
        if (i % capacity === 0) batch = nodes.get(`batch-${i}`);
        position[0] = (x+.5-size[0]/2)*cellSize;
        position[1] = (y+.5-size[1]/2)*cellSize;
        position[2] = (z+.5-size[2]/2)*cellSize;
        if (dirty && (x>>3) + (y>>3)*16 + (z>>3)*256 < dirty) offsets.push(batch.count*19 + 16);
        batch.instance(batch.count++, position, rgb[m], scale);
        i++;
      });
    }
    options.update = ({ nodes }, frame) => {
      const first = nodes.get("batch-0");
      if (!first.version) init(nodes);
      if (!dirty) return;
      const tint = rgb[2 + (revision(frame) & 1)];
      for (const offset of offsets) first.instances.set(tint, offset);
      first.version++;
    };
  } else {
    const layout = dimensions(size), source = new Map();
    visit((x,y,z,m) => {
      cells++;
      const key = index(x>>3, y>>3, z>>3, layout.pageSize);
      let brick = source.get(key);
      if (!brick) source.set(key, brick = new Uint8Array(512));
      brick[(x&7)+(y&7)*8+(z&7)*64] = m;
    });
    const packed = packBricks(layout, 3, (raw, x,y,z,i) => {
      const brick = source.get(i);
      if (!brick) return false;
      raw.set(brick);
    });
    const volume = { id: group.id, cellSize, palette, render: { quality }, maxPatches: dirty, maxMaterial: 3 };
    if (dirty) {
      const route = snapshotRouter([volume]);
      const overlays = [2,3].map(material => ({ revision: 0, bricks: Array.from({ length: dirty }, (_, i) => ({
        volume: group.id, coord: [i%16, i>>4, 0], data: source.get(i).map(v => v ? material : 0),
      })) }));
      options.update = (_, frame) => {
        const n = revision(frame), overlay = overlays[n&1];
        overlay.revision = n;
        route(overlay);
      };
    }
    options.passes = [createVoxelPass(volume, packed, await prepareRaycast())];
  }
  return { scene, options, cells };
}

async function fence(gl) {
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  try {
    let state;
    do {
      await new Promise(resolve => setTimeout(resolve, 1));
      state = gl.clientWaitSync(sync, 0, 0);
    } while (state === gl.TIMEOUT_EXPIRED);
    if (state === gl.WAIT_FAILED || gl.getError()) throw Error("GPU benchmark draw failed");
  } finally { gl.deleteSync(sync); }
}

async function measure({ scene, options, cells }) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(1920, QUALITY[quality]); canvas.height = canvas.width * 9 / 16;
  document.body.append(canvas);
  const renderer = new Renderer(canvas, new Scene(scene), options);
  const { gl } = renderer;
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    const samples = [], runs = Number(query.get("runs") ?? 5);
    if (!Number.isInteger(runs) || runs < 1 || runs > 100) throw Error("Expected 1..100 runs");
    for (let i = -1; i < runs; i++) {
      const start = performance.now();
      renderer.render({ t: (i+1)/60, values: { "--turn": i*.002 } });
      await fence(gl);
      if (i >= 0) samples.push(performance.now() - start);
    }
    samples.sort((a,b) => a-b);
    const stats = options.passes?.[0].diagnostics;
    return { work, backend, cells, gpu, quality, width: canvas.width, height: canvas.height, medianMs: +samples[runs>>1].toFixed(2),
      resident: stats?.resident, dirty: stats?.dirty, uploadedBytes: stats?.uploadedBytes };
  } finally { renderer.dispose(); }
}

async function main() {
  const model = await prepare();
  if (query.has("measure")) return measure(model);
  CracktroDeck.slide({
    id: work, loop: { bindings: { "--turn": ".06 * sin(t)" }, cycleMs: 6200 },
    build({ h }) {
      const el = h("section", { class: "slide" },
        h("h1", {}, `${work} / ${backend}`), h("p", {}, `${model.cells.toLocaleString("en-US")} occupied cells`));
      return { el, ...CracktroDeck.scene3D(el, model.scene, model.options) };
    },
  });
  CracktroDeck.create({ scheme: "dark", css: `
    .slide { color:#e3f3ff;background:#0a1727;font:32px system-ui;padding:70px }
    .slide h1 { font-size:44px;margin:0 } .slide p { color:#8ee5d2;margin:12px 0 }` });
}
const output = document.querySelector("output");
main().then(row => { if (row) output.dataset.row = JSON.stringify(row); }, error => {
  output.dataset.error = String(error.stack || error);
  throw error;
});
