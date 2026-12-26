// Absolute projections of sampled dynamics; the animation graph owns time.
(() => {
  "use strict";
  const D = globalThis.CracktroDynamics ??= {};
  const limits = {
    low:    { traces: 512,  glyphs: 1024,  samples: 16384,  side: 512,  pixels: 960 },
    medium: { traces: 2048, glyphs: 4096,  samples: 65536,  side: 1024, pixels: 1440 },
    high:   { traces: 4096, glyphs: 16384, samples: 262144, side: 2048, pixels: 1920 },
  };
  function check(valid, message) {
    if (!valid) throw new RangeError(`CracktroDynamics.render: ${message}`);
  }
  function budget(quality = "medium") {
    check(Object.hasOwn(limits, quality), "expected low, medium or high quality");
    return limits[quality];
  }
  function finite(value) {
    check(Number.isFinite(value), "expected finite coordinates and values");
    return value;
  }
  const unit = value => Math.min(1, Math.max(0, finite(value)));
  const positive = value => Number.isSafeInteger(value) && value > 0;
  function color(value) {
    check(typeof value === "string" && /^#[\da-f]{6}$/i.test(value), "expected #rrggbb");
    return value;
  }
  const rgb = value => color(value).slice(1).match(/../g).map(x => parseInt(x, 16));
  const symbols = {
    observed: [[-1,-1],[1,1],[0,0],[-1,1],[1,-1]],
    stochastic: [[0,-1],[1,0],[0,1],[-1,0],[0,-1]],
    stable: [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],
    unstable: [[0,1],[1,-1],[-1,-1],[0,1]],
    unresolved: [[-1,0],[1,0],[0,0],[0,-1],[0,1]],
  };
  const evidence = trace => trace.kind === "observed" ? "observed" : trace.stochastic ? "stochastic" : trace.kind;
  const symbol = (shape, [x,y,z], r) => symbols[shape].map(([a,b]) => [x+a*r, y+b*r, z]);
  const segments = points => points.slice(1).map((point, i) => [points[i], point]);
  function palette({ family, ink, accent, field }) {
    const families = globalThis.CracktroArt?.registry.families;
    check(family === undefined || (families && Object.hasOwn(families, family)),
      "expected a registered CracktroArt family; load art-direction first");
    const tokens = family && families[family];
    return { ink: color(ink ?? tokens?.ink ?? "#69d8ff"), accent: color(accent ?? tokens?.accent ?? "#ffbf61"),
      field: color(field ?? tokens?.muted ?? "#7993ac") };
  }

  function scale(domain, from, to) {
    check(Array.isArray(domain) && domain.length === 2 && finite(domain[0]) < finite(domain[1]) &&
      Number.isFinite(domain[1] - domain[0]), "expected increasing finite bounds");
    if (globalThis.CracktroPlot) return globalThis.CracktroPlot.linear(domain, [from, to]).position;
    const [lo, hi] = domain;
    return value => finite(from + (finite(value) - lo) / (hi - lo) * (to - from));
  }

  function layout(traces, options, spatial) {
    const { width = 640, height = 360, bounds = [[-1, 1], [-1, 1]], glyphs = [] } = options;
    const cap = budget(options.quality);
    const colors = palette(options);
    const history = options.history ?? cap.samples;
    check(positive(width) && positive(height) && positive(history), "expected positive integer width, height and history");
    check(Array.isArray(bounds) && [2, 3].includes(bounds.length), "expected two or three bounds");
    check(Array.isArray(traces) && traces.length <= cap.traces, `expected at most ${cap.traces} traces`);
    check(Array.isArray(glyphs) && glyphs.length <= cap.glyphs, `expected at most ${cap.glyphs} glyphs`);
    const ids = new Set();
    const counts = { continuous: 0, discrete: 0, stochastic: 0, observed: 0 };
    let total = 0;
    for (const trace of traces) {
      const { id, kind, samples } = trace;
      check(typeof id === "string" && id && !ids.has(id), "expected unique, nonempty trace ids");
      ids.add(id);
      check(["continuous", "discrete", "observed"].includes(kind) && Array.isArray(samples) && samples.length,
        `${id}: expected a sampled trace`);
      const n = Math.min(samples.length, history);
      total += n;
      const style = evidence(trace);
      counts[style] += style === "continuous" ? n - 1 : n;
    }
    check(total <= cap.samples, `reduce history or ensemble size (budget ${cap.samples})`);
    const aspect = spatial ? width / height : 1;
    const x = scale(bounds[0], spatial ? -aspect : 0, spatial ? aspect : width);
    const y = scale(bounds[1], spatial ? -1 : height, spatial ? 1 : 0);
    const z = bounds[2] && scale(bounds[2], -1, 1);
    const project = (p, t) => p.length === 1 && !z ? [x(t), y(p[0]), 0] : [x(p[0]), y(p[1]), z ? z(p[2]) : 0];
    const length = finite(options.glyphScale ?? 1);
    check(length > 0, "expected positive glyphScale");
    const arrows = glyphs.map(({ at, delta }) => {
      check(at.length >= bounds.length && delta.length >= bounds.length, "missing glyph coordinate");
      return { from: project(at), to: project(bounds.map((_, i) => finite(at[i]) + length*finite(delta[i]))) };
    });
    const { nullclines = [], equilibria = [] } = options;
    check(Array.isArray(nullclines) && nullclines.length <= 2 && Array.isArray(equilibria) &&
      equilibria.length <= cap.glyphs, "expected two nullcline families and bounded equilibria");
    const guides = nullclines.map((family, i) => {
      check(Array.isArray(family) && (total += family.length) <= cap.samples, "reduce contour resolution");
      return { id: `nullcline-${i}`, color: i ? "#cb9eff" : "#89e3aa", segments: family.map(([a,b]) =>
        [project(a), project(b)]) };
    });
    equilibria.forEach(({ x, type }, i) => {
      const shape = type === "saddle" ? "observed" : type.split(" ")[0];
      const points = symbol(Object.hasOwn(symbols, shape) ? shape : "unresolved", project(x), spatial ? .026 : 6);
      guides.push({ id: `equilibrium-${i}`, type, color: colors.accent, segments: segments(points) });
    });
    return { width, height, aspect, history, counts, project, arrows, guides, ...colors };
  }

  function windowAt(trace, fraction, history, index) {
    const { samples } = trace;
    if (index !== undefined) {
      check(Number.isInteger(index) && index >= 0 && index < samples.length, "invalid aligned sample index");
      return { start: Math.max(0, index + 1 - history), end: index + 1 };
    }
    const time = finite(samples[0].t) + fraction * (finite(samples.at(-1).t) - samples[0].t);
    const roundoff = 4 * Number.EPSILON * (time - samples[0].t);
    let end = 1, hi = samples.length;
    while (end < hi) {
      const mid = (end + hi) >> 1;
      const delta = finite(samples[mid].t) - time;
      if (fraction === 1 || delta <= 0 || (delta <= roundoff && time > samples[mid - 1].t)) end = mid + 1;
      else hi = mid;
    }
    return { start: Math.max(0, end - history), end };
  }

  function geometry(traces, options = {}) {
    const { project, history, counts, aspect, ...plot } = layout(traces, options, false);
    const fraction = unit(options.progress ?? 1);
    const paths = [];
    for (const trace of traces) {
      const { start, end } = windowAt(trace, fraction, history, options.sampleIndex);
      let points;
      for (let i = start; i < end; i++) {
        const { y, t, event } = trace.samples[i];
        if (i === start || (trace.kind === "continuous" && event?.state)) {
          points = [];
          paths.push({ id: trace.id, kind: trace.kind, style: evidence(trace), start: i, points });
        }
        points.push(project(y, t));
      }
    }
    return { ...plot, paths };
  }

  // Arrowhead and shaft share a local +X basis in all three renderers.
  const arrow = [0,0,0, 1,0,0, .72,.16,0, 1,0,0, .72,-.16,0, 1,0,0];
  function paint(plot, polyline, dot, guide) {
    for (const { from: [x,y], to: [u,v] } of plot.arrows) {
      const dx = u-x, dy = v-y;
      const vertex = i => [x+dx*arrow[i]-dy*arrow[i+1], y+dy*arrow[i]+dx*arrow[i+1]];
      if (dx || dy) polyline([vertex(0), vertex(3), vertex(6), vertex(9), vertex(12)], plot.field, 1.5);
    }
    for (const item of plot.guides) guide(item);
    for (let i = 0; i < plot.paths.length; i++) {
      const { id, style, points } = plot.paths[i];
      if (style === "continuous") polyline(points, plot.ink, 2, id);
      else if (style !== "discrete") for (const point of points) polyline(symbol(style, point, 3), plot.ink, 1.5, id);
      else for (const point of points) dot(point, plot.ink, 2, id);
      if (plot.paths[i+1]?.id !== id) dot(points.at(-1), plot.accent, 4, id);
    }
  }

  function svg(root, traces, options = {}) {
    const box = root.viewBox?.baseVal;
    const plot = geometry(traces, { width: box?.width || 640, height: box?.height || 360, ...options });
    const fragment = root.ownerDocument.createDocumentFragment();
    function mark(tag, key, attrs) {
      const node = root.ownerDocument.createElementNS("http://www.w3.org/2000/svg", tag);
      if (key) node.setAttribute("data-key", key);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      fragment.append(node);
    }
    if (options.grid) {
      const { width, height } = options.grid;
      check(width * height <= 4096, "use Canvas or scene for more than 4096 SVG cells");
      const pixels = raster(options.grid, options.quality);
      const w = plot.width / width, h = plot.height / height;
      for (let i = 0; i < width * height; i++) mark("rect", null, {
        x: i % width * w, y: (height - 1 - Math.floor(i / width)) * h, width: w, height: h,
        fill: `rgb(${pixels.subarray(4*i, 4*i+3).join(",")})`,
      });
    }
    paint(plot, (points, stroke, width, key) => mark("path", key, {
      d: points.map(([x,y], i) => `${i ? "L" : "M"}${x} ${y}`).join(""),
      fill: "none", stroke, "stroke-width": width,
    }), ([cx,cy], fill, r, key) => mark("circle", key, { cx, cy, fill, r }),
    ({ id, segments, color, type }) => mark("path", id, {
      d: segments.map(([[x,y],[u,v]]) => `M${x} ${y}L${u} ${v}`).join(""),
      fill: "none", stroke: color, "stroke-width": type ? 2.5 : 1.5, ...(type && { "data-type": type }),
    }));
    root.setAttribute("viewBox", `0 0 ${plot.width} ${plot.height}`);
    root.replaceChildren(fragment);
    return plot;
  }

  const layers = new WeakMap();
  function canvas(ctx, traces, options = {}) {
    const plot = geometry(traces, { width: ctx.canvas.width, height: ctx.canvas.height, ...options });
    ctx.save();
    try {
      ctx.clearRect(0, 0, plot.width, plot.height);
      if (options.grid) {
        const { width, height } = options.grid;
        const cached = layers.get(options.grid);
        let layer = cached?.layer;
        if (!layer || cached.quality !== options.quality) {
          const pixels = raster(options.grid, options.quality);
          layer = ctx.canvas.ownerDocument?.createElement("canvas") ?? new OffscreenCanvas(width, height);
          layer.width = width;
          layer.height = height;
          layer.getContext("2d").putImageData(new ImageData(pixels, width, height), 0, 0);
          layers.set(options.grid, { quality: options.quality, layer });
        }
        ctx.imageSmoothingEnabled = false;
        ctx.scale(1, -1);
        ctx.drawImage(layer, 0, -plot.height, plot.width, plot.height);
        ctx.scale(1, -1);
      }
      paint(plot, (points, stroke, width) => {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
        ctx.stroke();
      }, ([x,y], fill, r) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2*Math.PI);
        ctx.fill();
      }, ({ segments, color, type }) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = type ? 2.5 : 1.5;
        ctx.beginPath();
        for (const [[x,y],[u,v]] of segments) { ctx.moveTo(x,y); ctx.lineTo(u,v); }
        ctx.stroke();
      });
    } finally { ctx.restore(); }
    return plot;
  }

  function pack({ width, height, values, range = [0, 1], palette, colors = ["#0d2039", "#76f6cb"], contour }, quality) {
    const { side } = budget(quality);
    check(positive(width) && positive(height) && width <= side && height <= side && values.length === width*height,
      `expected a complete row-major grid, at most ${side} × ${side}`);
    check(palette ? Array.isArray(palette) && palette.length > 0 && palette.length <= 16 :
      Array.isArray(colors) && colors.length === 2, "expected 1–16 class colors or two gradient endpoints");
    const ramp = (palette ?? colors).map(rgb);
    const normalize = palette ? null : scale(range, 0, 1);
    const bytes = new Uint8Array(values.length);
    for (let i = 0; i < bytes.length; i++) {
      const v = values[i];
      if (palette) check(Number.isInteger(v) && v >= 0 && v < ramp.length, "unknown grid class");
      bytes[i] = palette ? v : Math.round(unit(normalize(v))*255);
    }
    check(contour === undefined || (!palette && contour >= range[0] && contour <= range[1]), "contour needs a scalar level in range");
    return { width, height, bytes, ramp, classes: !!palette, level: contour === undefined ? -1 : Math.ceil(normalize(contour)*255) };
  }

  // CPU reference, row zero at the bottom, matching readPixels.
  function raster(grid, quality) {
    const { bytes, ramp, classes, width, level } = pack(grid, quality);
    const rgba = new Uint8ClampedArray(bytes.length * 4);
    for (let i = 0; i < bytes.length; i++) {
      const value = bytes[i];
      const edge = level >= 0 && (i % width && (bytes[i-1] >= level) !== (value >= level) ||
        i >= width && (bytes[i-width] >= level) !== (value >= level));
      for (let j = 0; j < 3; j++) rgba[4*i+j] = edge ? 255 : classes ? ramp[value][j] :
        Math.round(ramp[0][j] + (ramp[1][j] - ramp[0][j]) * value / 255);
      rgba[4*i+3] = 255;
    }
    return rgba;
  }

  function texturePass(upload, before) {
    const textures = new WeakMap();
    return {
      setup(ctx) {
        const { gl } = ctx, texture = gl.createTexture();
        check(texture, "cannot allocate field texture");
        textures.set(ctx, texture);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        upload(ctx, texture);
      },
      before(ctx, frame) {
        ctx.gl.bindTexture(ctx.gl.TEXTURE_2D, textures.get(ctx));
        ctx.gl.disable(ctx.gl.DEPTH_TEST);
        ctx.gl.depthMask(false);
        before(ctx, frame);
      },
      dispose(ctx) {
        const texture = textures.get(ctx);
        if (texture) ctx.gl.deleteTexture(texture);
        textures.delete(ctx);
      },
    };
  }

  // Cracktro3D compiles the program and owns the plane; the pass owns one R8 texture per renderer.
  function gridLayer(scene, options, grid, aspect) {
    const program = "phase-grid";
    scene.materials[program] = { program };
    scene.objects.push({ id: program, geometry: "plane", material: program, visible: false });
    options.programs = new Map([[program, {
      vertex: `#version 300 es
        layout(location=0) in vec3 position;
        uniform mat4 viewProjection;
        uniform float aspect;
        out vec2 uv;
        void main() {
          uv = position.xy + .5;
          gl_Position = viewProjection * vec4(2. * position.xy * vec2(aspect, 1.), 0., 1.);
        }`,
      fragment: `#version 300 es
        precision highp float;
        uniform highp sampler2D cells;
        uniform vec3 ramp[16];
        uniform bool classes;
        uniform float level;
        in vec2 uv;
        out vec4 pixel;
        void main() {
          float value = texture(cells, uv).r;
          vec3 rgb = classes ? ramp[int(round(value * 255.))] : mix(ramp[0], ramp[1], value);
          if (level >= 0.) {
            vec2 stepUV = 1. / vec2(textureSize(cells, 0));
            bool above = round(value * 255.) >= level;
            if (above != (round(texture(cells, uv - vec2(stepUV.x, 0.)).r * 255.) >= level) ||
                above != (round(texture(cells, uv - vec2(0., stepUV.y)).r * 255.) >= level)) rgb = vec3(1.);
          }
          pixel = vec4(rgb, 1.);
        }`,
    }]]);
    const colors = new Float32Array(grid.ramp.flat().map(value => value/255));
    options.passes = [texturePass(
      (ctx, texture) => {
        const { gl } = ctx;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, grid.width, grid.height, 0, gl.RED, gl.UNSIGNED_BYTE, grid.bytes);
        if (grid.hits) accumulate(ctx, texture, grid);
      },
      ctx => {
        const { gl } = ctx;
        const node = ctx.scene.nodes.get(program);
        const { vao, program: shader } = ctx.meshes.get(node);
        gl.bindVertexArray(vao);
        gl.useProgram(shader.handle);
        gl.uniformMatrix4fv(shader.uniform("viewProjection"), false, ctx.camera.viewProjection);
        gl.uniform1f(shader.uniform("aspect"), aspect);
        gl.uniform3fv(shader.uniform("ramp"), colors);
        gl.uniform1i(shader.uniform("classes"), grid.classes);
        gl.uniform1f(shader.uniform("level"), grid.level ?? -1);
        gl.uniform1i(shader.uniform("cells"), 0);
        gl.drawElements(gl.TRIANGLES, node.geometry.count, gl.UNSIGNED_INT, 0);
      },
    )];
  }

  // Accumulate once into the grid pass's own R8 target, never read it back for analysis.
  function accumulate(ctx, texture, { width, height, gain }) {
    const { gl } = ctx, target = gl.createFramebuffer();
    check(target, "cannot allocate sweep framebuffer");
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      check(gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, "incomplete sweep target");
      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.DITHER);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const { vao, program, node } = ctx.meshes.get(ctx.scene.nodes.get("phase-hits"));
      gl.useProgram(program.handle);
      gl.bindVertexArray(vao);
      gl.uniform1f(program.uniform("gain"), gain / 255);
      gl.drawArrays(gl.POINTS, 0, node.geometry.count);
    } finally { gl.deleteFramebuffer(target); }
  }

  function accumulation(sweep, { bins = 128, range, gain = 8, quality, width = 1, height = 1 } = {}) {
    const cap = budget(quality), columns = sweep.width;
    check(positive(columns) && columns <= cap.side && positive(bins) && bins <= cap.side, "reduce sweep dimensions");
    check(positive(gain) && gain <= 255, "expected integer gain in 1..255");
    check(sweep.rows.reduce((n, row) => n + row.response.length, 0) <= cap.samples, "reduce retained sweep samples");
    const positions = [];
    const outside = D.numeric.sweepHits(sweep, { bins, range }, (x,y) =>
      positions.push((2*x+1)/columns-1, (2*y+1)/bins-1, 0));
    const compiled = scene([], { width, height, quality });
    const { scene: spec, options } = compiled;
    const hits = positions.length > 0;
    gridLayer(spec, options, { width: columns, height: bins, hits, gain, bytes: null,
      ramp: ["#0d2039", "#76f6cb"].map(rgb) }, width / height);
    if (hits) {
      const id = "phase-hits";
      spec.geometries[id] = { mode: "points", positions };
      spec.materials[id] = { program: id };
      spec.objects.push({ id, geometry: id, material: id, visible: false });
      options.programs.set(id, {
        vertex: `#version 300 es
          layout(location=0) in vec3 position;
          void main() { gl_Position = vec4(position, 1.); gl_PointSize = 1.; }`,
        fragment: `#version 300 es
          precision highp float;
          uniform float gain;
          out vec4 pixel;
          void main() { pixel = vec4(gain); }`,
      });
    }
    return { ...compiled, outside };
  }

  // Recompute a short, absolute-time midpoint trajectory from each seed on seek.
  // The texture contains raw velocities, not normalized direction glyphs.
  function advection({ flow }, seeds, { dt, steps = 32, quality, ink = "#69d8ff" } = {}) {
    check(flow && positive(flow.size) && flow.size >= 2 && flow.size <= 256 &&
      flow.vectors.length === flow.size ** 2, "expected a continuous planar portrait");
    const { bounds, size, vectors } = flow;
    check(positive(steps) && steps <= 128 && finite(dt) > 0, "expected 1..128 steps and positive dt");
    check(positive(seeds.length) && seeds.length <= budget(quality).glyphs, "reduce particle count");
    const scales = bounds.map(domain => scale(domain, 0, 1));
    const span = bounds.map(([lo, hi]) => hi - lo);
    const field = new Float32Array(size * size * 2);
    vectors.forEach((v, i) => span.forEach((d, j) => {
      field[2*i+j] = finite(v[j]) * dt / d;
      finite(field[2*i+j]);
    }));
    const starts = seeds.map(p => scales.map((toUnit, j) => {
      const u = toUnit(p[j]);
      check(u >= 0 && u <= 1, "seed outside field");
      return u;
    }));
    const count = frame => Math.floor(unit(frame?.values?.["--progress"] ?? 1) * steps);
    const inside = p => p.every(u => u >= 0 && u <= 1);
    function velocity(p) {
      const [x,y] = p.map(u => u * (size - 1));
      const a = Math.min(Math.floor(x), size-2), b = Math.min(Math.floor(y), size-2);
      return [0,1].map(j => {
        const row = k => {
          const i = 2*(size*k+a)+j;
          return field[i] + (x-a)*(field[i+2]-field[i]);
        };
        return row(b) + (y-b)*(row(b+1)-row(b));
      });
    }
    function sample(frame) {
      const n = count(frame);
      return starts.map(p => {
        for (let i = 0; i < n; i++) {
          const mid = velocity(p).map((v,j) => p[j] + v/2);
          if (!inside(mid)) return null;
          p = velocity(mid).map((v,j) => p[j] + v);
          if (!inside(p)) return null;
        }
        return p.map((u,j) => bounds[j][0] + u*span[j]);
      });
    }
    const compiled = scene([], { quality }), id = "phase-particles";
    const { scene: spec, options } = compiled;
    spec.geometries[id] = { mode: "points", positions: starts.flatMap(([x,y]) => [x,y,0]) };
    spec.materials[id] = { program: id };
    spec.objects.push({ id, geometry: id, material: id, visible: false });
    options.programs = new Map([[id, {
      vertex: `#version 300 es
        layout(location=0) in vec3 position;
        uniform highp sampler2D field;
        uniform int steps;
        bool inside(vec2 p) { return all(greaterThanEqual(p, vec2(0.))) && all(lessThanEqual(p, vec2(1.))); }
        vec2 velocity(vec2 p) {
          ivec2 last = textureSize(field, 0) - 1;
          vec2 xy = p * vec2(last);
          ivec2 a = min(ivec2(xy), last - 1);
          vec2 f = xy - vec2(a);
          return mix(mix(texelFetch(field, a, 0).rg, texelFetch(field, a+ivec2(1,0), 0).rg, f.x),
                     mix(texelFetch(field, a+ivec2(0,1), 0).rg, texelFetch(field, a+ivec2(1), 0).rg, f.x), f.y);
        }
        void main() {
          vec2 p = position.xy;
          gl_Position = vec4(2., 2., 0., 1.);
          gl_PointSize = 4.;
          for (int i = 0; i < steps; i++) {
            vec2 mid = p + .5 * velocity(p);
            if (!inside(mid)) return;
            p += velocity(mid);
            if (!inside(p)) return;
          }
          gl_Position = vec4(2.*p - 1., 0., 1.);
        }`,
      fragment: `#version 300 es
        precision highp float;
        uniform vec3 ink;
        out vec4 pixel;
        void main() { pixel = vec4(ink, 1.); }`,
    }]]);
    const tint = rgb(ink).map(c => c/255);
    options.passes = [texturePass(({ gl }) => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, size, size, 0, gl.RG, gl.FLOAT, field);
    }, (ctx, frame) => {
      const { gl } = ctx, { vao, program } = ctx.meshes.get(ctx.scene.nodes.get(id));
      gl.useProgram(program.handle);
      gl.bindVertexArray(vao);
      gl.uniform1i(program.uniform("field"), 0);
      gl.uniform1i(program.uniform("steps"), count(frame));
      gl.uniform3fv(program.uniform("ink"), tint);
      gl.drawArrays(gl.POINTS, 0, starts.length);
    })];
    return { ...compiled, sample };
  }

  function scene(traces, config = {}) {
    const load = typeof traces === "function" ? traces : null;
    const settings = { width: 1, height: 1, ...config };
    const { aspect, project, history, counts, arrows, guides, field, ink, accent } =
      layout(load ? [] : traces, settings, true);
    const depth = config.bounds?.length === 3;
    const camera = { type: "orthographic", position: depth ? [3,2,5] : [0,0,5], height: depth ? 3.5 : 2 };
    const objects = [], geometries = {};
    const spec = { camera, objects, geometries, materials: {
      head: { program: "unlit", pointSize: 8, depth: false },
      sample: { program: "unlit", pointSize: 4 },
    } };
    function batch(id, mode, size, material) {
      if (!size) return;
      geometries[id] = { mode, positions: new Float32Array(size * 3) };
      objects.push({ id, geometry: id, material, color: ink });
    }
    function trajectories(counts) {
      batch("phase-trails", "lines", counts.continuous * 2, "unlit");
      batch("phase-samples", "points", counts.discrete, "sample");
      for (const style of ["observed", "stochastic"]) {
        const id = `phase-${style}`;
        if (counts[style]) {
          geometries[id] = { mode: "lines", positions: segments(symbol(style, [0,0,0], .012)).flat(2) };
          objects.push({ id, geometry: id, instances: counts[style], color: ink });
        }
      }
    }
    if (!load) trajectories(counts);
    for (const { id: key, segments, color, type } of guides) {
      if (!segments.length) continue;
      const id = type ? "phase-equilibria" : `phase-${key}`;
      if (!geometries[id]) {
        geometries[id] = { mode: "lines", positions: [] };
        objects.push({ id, geometry: id, color });
      }
      for (const [a,b] of segments) geometries[id].positions.push(...a, ...b);
    }
    if (arrows.length) {
      geometries["phase-arrow"] = { mode: "lines", positions: arrow.slice() };
      objects.push({ id: "phase-vectors", geometry: "phase-arrow", color: field, instances: arrows.length });
    }
    function addHeads() {
      if (traces.length) objects.push({ id: "phase-heads", geometry: "points", material: "head",
        color: accent, instances: traces.length });
    }
    if (!load) addHeads();
    const progress = unit(config.progress ?? 1);
    const channel = config.channel ?? "--progress";
    check(typeof channel === "string" && /^--[\w-]+$/.test(channel), "expected --graph-output channel");
    const sampled = new WeakMap();
    function update({ nodes, camera }, frame) {
      const signals = frame?.values;
      const fraction = unit(signals?.[channel] ?? progress);
      const visible = Math.min(history, signals?.["--history"] ?? history);
      check(positive(visible), "expected positive integer --history");
      if (depth) {
        const angle = unit(signals?.["--cameraProjection"] ?? 1);
        camera.position.set([3*angle, 2*angle, 5]);
        camera.height = 2 + 1.5*angle;
      }
      const vectors = nodes.get("phase-vectors"), heads = nodes.get("phase-heads");
      if (vectors) vectors.opacity = unit(signals?.["--fieldVisibility"] ?? 1);
      const last = sampled.get(nodes);
      const index = channel === "--progress" ? signals?.["--sampleIndex"] ?? config.sampleIndex : undefined;
      if (last?.fraction === fraction && last.visible === visible && last.index === index) return;
      if (vectors && !vectors.version) {
        for (const { from, to } of arrows) {
          const [x,y,z] = to.map((v, i) => v - from[i]);
          const length = Math.hypot(x,y,z);
          if (length) vectors.instance(vectors.count++, from, undefined, [length,length,length],
            [0, -Math.atan2(z, Math.hypot(x,y)), Math.atan2(y,x)]);
        }
      }
      if (!heads) return;
      const trail = nodes.get("phase-trails")?.geometry, samples = nodes.get("phase-samples")?.geometry;
      if (trail) trail.count = 0;
      if (samples) samples.count = 0;
      for (const key of ["phase-observed", "phase-stochastic"]) {
        if (nodes.has(key)) nodes.get(key).count = 0;
      }
      heads.count = 0;
      for (const trace of traces) {
        const { start, end } = windowAt(trace, fraction, visible, index);
        const style = evidence(trace), markers = nodes.get(`phase-${style}`);
        let previous;
        for (let i = start; i < end; i++) {
          const { y, t, event } = trace.samples[i];
          const point = project(y, t);
          if (markers) markers.instance(markers.count++, point);
          else if (style === "discrete") samples.positions.set(point, 3*samples.count++);
          else if (previous && !event?.state) {
            trail.positions.set(previous, 3*trail.count++);
            trail.positions.set(point, 3*trail.count++);
          }
          previous = point;
        }
        heads.instance(heads.count++, previous);
      }
      if (trail) trail.version++;
      if (samples) samples.version++;
      sampled.set(nodes, { fraction, visible, index });
    }
    const options = { update, maxRenderSize: budget(config.quality).pixels };
    if (load) options.prepare = async ({ signal }) => {
      if (traces !== load) return;
      const next = await load({ signal });
      if (signal.aborted || traces !== load) return;
      const { counts } = layout(next, settings, true);
      traces = next;
      trajectories(counts);
      addHeads();
    };
    if (config.grid) gridLayer(spec, options, pack(config.grid, config.quality), aspect);
    return { scene: spec, options };
  }

  // Coordinates at the native source, spatial hold and native answer. Correspondence
  // is by mark key, never by a nearest point or by the order of two arrays.
  const routes = {
    "simulation-phase":           [["u","v"], ["x","y","t"], ["x","y"]],
    "time-state":                 [["t","x"], ["x","y","t"], ["x","y"]],
    "population-density":         [["x","y"], ["cx","cy","density"], ["cx","cy"]],
    "field-motion":               [["x0","y0"], ["tipX","tipY","t"], ["x","y"]],
    "contour-potential":          [["x","y"], ["x","y","potential"], ["x","y","potential"]],
    "trajectory-ensemble":        [["x0","y0"], ["x","y","run"], ["x","y"]],
    "phase-bifurcation":          [["x","y"], ["x","y","parameter"], ["parameter","x"]],
    "sweep-regime":               [["parameter","response"], ["parameter","other","response"], ["parameter","other"]],
    "attractor-projection":       [["x","y","z"], ["x","y","z"], ["x","y"]],
    "perturbation-displacement":  [["u","v"], ["dx","dy","magnitude"], ["dx","dy"]],
  };
  function transition(kind, rows, config = {}) {
    check(Object.hasOwn(routes, kind), "unknown transition");
    const cap = budget(config.quality);
    check(Array.isArray(rows) && rows.length && rows.length <= cap.glyphs, `expected 1–${cap.glyphs} marks`);
    if (kind === "contour-potential") check(config.model?.kind === "continuous" &&
      typeof config.model.potential === "function", "a declared model potential is required");
    const axes = routes[kind];
    const colors = palette(config);
    const axis = name => ({ x0: "x", y0: "y", cx: "x", cy: "y", tipX: "x", tipY: "y" })[name] ?? name;
    const extents = new Map(), ids = new Set(), sources = new Map(), targets = new Map();
    function register(index, key, point) {
      check(typeof key === "string" && key.trim(), "missing correspondence key");
      const prior = index.get(key);
      check(!prior || point.every((n, i) => prior[i] === n), `inconsistent coordinates for ${key}`);
      index.set(key, point);
    }
    const marks = rows.map(row => {
      const { key, label } = row;
      check(typeof key === "string" && key.trim() && !ids.has(key), "expected unique mark keys");
      ids.add(key);
      const sourceKey = kind === "trajectory-ensemble" ? row.sourceKey : key;
      const targetKey = kind === "population-density" ? row.targetKey : key;
      if (kind === "sweep-regime") check(typeof label === "string" && label.trim() && row.color,
        "regime needs a label and color");
      if (kind === "population-density") check(finite(row.density) >= 0, "expected nonnegative density");
      const values = { ...row };
      if (kind === "field-motion") {
        values.tipX = finite(row.x0) + finite(row.dx);
        values.tipY = finite(row.y0) + finite(row.dy);
      } else if (kind === "perturbation-displacement") {
        values.dx = finite(row.x) - finite(row.x0);
        values.dy = finite(row.y) - finite(row.y0);
        values.magnitude = Math.hypot(values.dx, values.dy);
      }
      const [source, spatial, target] = axes.map(names => names.map(name => {
        const value = finite(values[name]), id = axis(name);
        const [lo, hi] = extents.get(id) ?? [Infinity, -Infinity];
        extents.set(id, [Math.min(lo, value), Math.max(hi, value)]);
        return value;
      }));
      register(sources, sourceKey, source);
      register(targets, targetKey, kind === "population-density" ? spatial : target);
      return { key, sourceKey, targetKey, label, color: color(row.color ?? colors.ink), source, spatial, target };
    });
    const scales = new Map();
    for (const [name, [lo, hi]] of extents) {
      const domain = config.domains?.[name] ?? (lo === hi ? undefined : [lo, hi]);
      scales.set(name, domain ? scale(domain, -.72, .72) : () => 0);
    }
    // Fixed oblique projection: the camera never moves during a change of encoding.
    function project(point, stage) {
      const [x,y,z = 0] = point.map((v, i) => scales.get(axis(axes[stage][i]))(v));
      return [x + .28*z, y + .22*z, z];
    }
    const poses = marks.map(mark => [project(mark.source, 0), project(mark.spatial, 1), project(mark.target, 2)]);
    const tints = marks.map(mark => rgb(mark.color).map(n => n / 255));
    const density = kind === "population-density" && marks.map(({ spatial }) =>
      unit((scales.get("density")(spatial[2]) + .72) / 1.44));
    const muted = rgb(colors.field).map(n => n/255), ink = rgb(colors.ink).map(n => n/255);
    const channel = config.channel ?? "--progress";
    const compiled = scene([], config);
    const { objects, geometries } = compiled.scene;
    objects.push({ id: "phase-keys", geometry: "points", material: "head", instances: rows.length, color: "#ffffff" });
    const edges = [];
    if (config.columns !== undefined) {
      const n = config.columns;
      check(kind === "contour-potential" && positive(n) && n >= 2 && rows.length >= 2*n && rows.length % n === 0,
        "expected a rectangular potential grid");
      for (let i = 0; i < rows.length; i++) {
        if (i % n) edges.push(i-1, i);
        if (i >= n) edges.push(i-n, i);
      }
      geometries["phase-surface"] = { mode: "lines", positions: new Float32Array(3*edges.length) };
      objects.unshift({ id: "phase-surface", geometry: "phase-surface", color: colors.field });
    }
    const progressAt = frame => unit(frame?.values?.[channel] ?? config.progress ?? 0);
    const endpoint = progress => progress === 0 ? "source" : progress === 1 ? "target" : "spatial";
    function sample(frame) {
      const progress = progressAt(frame);
      const segment = progress < .5 ? 0 : 1;
      const u = unit((progress - .6*segment) / .4);
      const points = poses.map(p => p[segment].map((v, j) => v*(1-u) + p[segment+1][j]*u));
      return { progress, endpoint: endpoint(progress), points };
    }
    compiled.options.update = ({ nodes }, frame) => {
      const { progress, points } = sample(frame);
      const instances = nodes.get("phase-keys");
      instances.count = points.length;
      const reveal = unit((progress - .6) / .4);
      points.forEach((point, i) => {
        const tint = density ? tints[i].map((v, j) =>
          v*(1-reveal) + reveal*(muted[j]*(1-density[i]) + ink[j]*density[i])) : tints[i];
        instances.instance(i, point, tint);
      });
      if (edges.length) {
        const surface = nodes.get("phase-surface").geometry;
        edges.forEach((index, i) => surface.positions.set(points[index], 3*i));
        surface.version++;
      }
    };
    function bind(host, graph) {
      check(!graph.scene3D, "compose one spatial layer per graph");
      return { ...graph, scene3D: { ...compiled.scene, host, options: compiled.options },
        render(frame) {
          host.dataset.endpoint = endpoint(progressAt(frame));
          graph.render?.(frame);
        } };
    }
    return { ...compiled, marks, sample, bind };
  }

  D.render = { geometry, svg, canvas, raster, scene, transition, accumulation, advection };
})();
