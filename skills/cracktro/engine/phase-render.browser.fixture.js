import { Scene, Renderer } from "./cracktro3d.js";

const D = globalThis.CracktroDynamics, R = D.render;
const gpu = document.querySelector("#gpu"), svg = document.querySelector("svg");
const flat = document.querySelector("#flat").getContext("2d");
const output = document.querySelector("output");
const { width, height } = gpu;
const check = (valid, message) => { if (!valid) throw new Error(message); };

try {
  const context = gpu.getContext("webgl2", { preserveDrawingBuffer: true });
  const upload = context.texImage2D.bind(context);
  let texture, uploads = 0;
  context.texImage2D = (...args) => {
    texture = context.getParameter(context.TEXTURE_BINDING_2D);
    uploads++;
    upload(...args);
  };
  const sweep = await D.compute({ op: "sweep", model: "logisticMap",
    options: { parameter: "r", values: [2, 3, 4], steps: 20, keep: 6 } });
  const portrait = await D.compute({ op: "portrait", model: "harmonic",
    options: { size: 5, bounds: [[-1,1],[-1,1]] } });
  const density = { ...D.sweepGrid(sweep, { range: [0, 1], bins: 2 }), range: [0, 255/64] };
  for (const grid of [
    { width: 3, height: 2, values: [0, .22, .83, .15, .6, 1] },
    { width: 3, height: 2, values: [0, .22, .83, .15, .6, 1], contour: .5 },
    { width: 3, height: 2, values: [2, 1, 2, 0, 0, 1], palette: ["#663300", "#d38efc", "#fffde0"] },
    density,
  ]) {
    const reference = R.raster(grid);
    R.canvas(flat, [], { grid });
    const before = uploads;
    const { scene, options } = grid === density ?
      R.accumulation(sweep, { bins: 2, range: [0, 1], gain: 64, width, height }) : R.scene([], { grid, width, height });
    const renderer = new Renderer(gpu, new Scene(scene), options);
    try {
      renderer.render({ values: { "--progress": 1 } });
      renderer.render({ values: { "--progress": 0 } });
      const { gl } = renderer;
      check(uploads === before + 1 && gl.isTexture(texture), "expected one persistent texture");
      for (let i = 0; i < grid.values.length; i++) {
        const x = (i % grid.width) * 20 + 10, y = Math.floor(i / grid.width) * 20 + 10;
        const pixel = new Uint8Array(4);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const cpu = reference.subarray(4*i, 4*i+4);
        const canvas = flat.getImageData(x, height-1-y, 1, 1).data;
        check(pixel.every((v, j) => Math.abs(v - cpu[j]) <= 1) && canvas.every((v, j) => v === cpu[j]),
          `cell ${i}: GPU ${pixel}, CPU ${cpu}, Canvas ${canvas}`);
      }
      const particles = R.advection(portrait, [[.6,0]], { dt: .05, steps: 32 });
      const flow = new Renderer(gpu, new Scene(particles.scene), particles.options);
      try {
        for (const fraction of [1, .5, 0, .5]) {
          const frame = { values: { "--progress": fraction } };
          flow.render(frame);
          const [x,y] = particles.sample(frame)[0];
          const { gl } = flow, pixels = new Uint8Array(width*height*4);
          gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          let mass = 0, sx = 0, sy = 0;
          for (let i = 0; i < width*height; i++) {
            const weight = pixels[i*4+3];
            mass += weight;
            sx += (i%width + .5) * weight;
            sy += (Math.floor(i/width) + .5) * weight;
          }
          check(Math.abs(sx/mass - (x+1)*width/2) <= 1 && Math.abs(sy/mass - (y+1)*height/2) <= 1,
            `advection at ${fraction}: GPU ${sx/mass},${sy/mass}, CPU ${x},${y}`);
          check(gl.getError() === gl.NO_ERROR, "advection error");
        }
      } finally { flow.dispose(); }
      check(!context.isTexture(texture), "leaked velocity texture");
      check(gl.getError() === gl.NO_ERROR, "WebGL error");
    } finally { renderer.dispose(); }
    check(!context.isTexture(texture), "leaked grid texture");
  }
  const traces = [{ id: "a", kind: "continuous",
    samples: [{ t: 0, x: [-.5,0], y: [-.5,0] }, { t: 1, x: [.5,0], y: [.5,0] }] }];
  const config = { width, height, glyphs: [{ at: [0,0], delta: [0,1] }] };
  R.svg(svg, traces, config);
  check(svg.querySelector("circle[data-key='a']").getAttribute("cx") === "45", "SVG endpoint");
  R.svg(svg, traces, { ...config, progress: 0 });
  check(svg.querySelectorAll("circle").length === 1 && svg.querySelector("circle").getAttribute("cx") === "15",
    "SVG seek");
  const { scene, options } = R.scene(traces, config);
  const renderer = new Renderer(gpu, new Scene(scene), options);
  try {
    for (const progress of [1, 0]) {
      renderer.render({ values: { "--progress": progress } });
      const { gl } = renderer, pixel = new Uint8Array(4);
      gl.readPixels(progress ? 45 : 15, 20, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      check(pixel[0] === 255 && pixel[3] === 255, `instanced head ${pixel}`);
      gl.readPixels(30, 30, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      check(pixel[3] > 0, `instanced glyph ${pixel}`);
      check(gl.getError() === gl.NO_ERROR, "instance draw error");
    }
  } finally { renderer.dispose(); }
  output.textContent = "ok";
} catch (error) {
  output.textContent = error.stack ?? String(error);
}
