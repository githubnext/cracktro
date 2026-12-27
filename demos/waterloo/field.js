// Waterloo's relief maps share a depth buffer with articulated troops, weather and the sky.
window.WaterlooField = (() => {
  "use strict";

  const fail = message => { throw new TypeError(`Waterloo: ${message}`); };
  const rgb = hex => /^#[\da-f]{6}$/i.test(hex) ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) : fail(`expected #rrggbb, got ${hex}`);
  const palette = colors => Object.fromEntries(Object.entries(colors).map(([name, hex]) => [name, rgb(hex)]));

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const hash = (x, y = 0) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  const C = palette({ white: "#f1ece0", steel: "#c3cbd6", smoke: "#cfd0d6", grass: "#6f9a42", soil: "#6b4a2e", soilDark: "#553822" });

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in mat4 instance;
    layout(location=6) in vec3 tint;
    uniform mat4 viewProjection, world;
    uniform bool instanced;
    uniform float sky;
    uniform vec3 color;
    out vec3 vRgb, vNormal, vLocal;
    out float vDepth;
    void main() {
      mat4 model = instanced ? world * instance : world;
      vec4 p = model * vec4(position, 1.);
      gl_Position = viewProjection * p;
      // The ray caster has already written depth, even for the high overhead shot.
      if (sky > .5) gl_Position.z = .999999 * gl_Position.w;
      vRgb = color * (instanced ? tint : vec3(1.));
      vNormal = transpose(inverse(mat3(model))) * normal;
      vLocal = position;
      vDepth = gl_Position.w;
    }`;
  const cloudNoise = `
    float hash(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = smoothstep(0., 1., fract(p));
      return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                 mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 vRgb, vNormal, vLocal;
    in float vDepth;
    uniform vec3 light;
    uniform float opacity, sky, glow;
    uniform float sunR, sunG, sunB, ambR, ambG, ambB, topR, topG, topB, lowR, lowG, lowB, fogNear, fogFar;
    uniform float discX, discY, discZ, discSize;
    uniform float haze, wind;
    out vec4 pixel;
    ${cloudNoise}
    void main() {
      vec3 low = vec3(lowR, lowG, lowB), c;
      if (sky > .5) {
        vec3 d = normalize(vLocal);
        float h = clamp(d.y * 2.4 + .04, 0., 1.);
        c = mix(low, vec3(topR, topG, topB), h);
        vec3 s = normalize(vec3(discX, discY, discZ));
        float off = acos(clamp(dot(d, s), -1., 1.));
        float stripe = (d.y - s.y) / max(discSize, .001);
        bool gap = stripe < .1 && fract(stripe * 5.) < .34;
        if (discSize > 0. && off < discSize && !gap) c = mix(vec3(1., .36, .16), vec3(1., .86, .4), clamp(stripe * .5 + .5, 0., 1.));
        if (haze > 0.) {
          vec2 p = d.xz * 5. / (.55 + max(d.y, 0.)) + vec2(wind, .17 * wind);
          float billow = .65 * noise(p) + .25 * noise(p * 2.3) + .1 * noise(p * 5.);
          c = mix(c, vec3(.15, .08, .12), haze * smoothstep(.28, .85, billow) * .78);
        }
      } else {
        float d = max(0., dot(normalize(vNormal), normalize(light)));
        c = vRgb * mix(vec3(ambR, ambG, ambB) + vec3(sunR, sunG, sunB) * step(.08, d) * (.35 + .65 * d), vec3(1.), glow);
        c = mix(c, low, clamp((vDepth - fogNear) / (fogFar - fogNear), 0., .92) * (1. - glow));
      }
      pixel = vec4(c, opacity);
    }`;
  const smokeVertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=2) in mat4 instance;
    layout(location=6) in vec3 tint;
    uniform mat4 viewProjection;
    out vec2 uv, seed;
    out vec4 cloud;
    void main() {
      // Offset in the camera plane so even overhead shots see a full plume.
      mat4 rows = transpose(viewProjection);
      gl_Position = viewProjection * instance[3];
      gl_Position.xy += position.xy * vec2(instance[0].x, instance[1].y)
        * vec2(length(rows[0].xyz), length(rows[1].xyz));
      uv = position.xy * 2.;
      // Anchor turbulence in the field; other shots can expire and renumber instances.
      seed = instance[3].xy * .55 + instance[3].z * vec2(.31, -.43);
      cloud = vec4(tint, instance[2].z);
    }`;
  const smokeFragment = `#version 300 es
    precision highp float;
    in vec2 uv, seed;
    in vec4 cloud;
    uniform float opacity, sunR, sunG, sunB, ambR, ambG, ambB;
    out vec4 pixel;
    ${cloudNoise}
    void main() {
      vec2 p = uv * 2.5 + seed;
      float billow = .65 * noise(p) + .25 * noise(p * 2.1) + .1 * noise(p * 4.3);
      float density = 1. - smoothstep(.06, 1., length(uv) + .55 * (.5 - billow));
      density *= 1. - smoothstep(.8, 1., length(uv));
      vec3 light = vec3(ambR, ambG, ambB) + vec3(sunR, sunG, sunB) * (.55 + .18 * uv.y + .25 * billow);
      pixel = vec4(cloud.rgb * light, opacity * cloud.a * density);
    }`;
  const programs = new Map([["field", { vertex, fragment }], ["smoke", { vertex: smokeVertex, fragment: smokeFragment }]]);

  // sun and amb tint the boxes, top and low paint the sky, low is also the fog colour, dir points at the sun.
  const lights = {
    rain: { sun: [.2, .24, .38], amb: [.36, .4, .58], top: [.05, .07, .15], low: [.16, .2, .33], fog: [22, 78], dir: [.3, .9, .4] },
    dawn: { sun: [.5, .48, .46], amb: [.5, .52, .6], top: [.42, .48, .6], low: [.74, .74, .76], fog: [30, 110], dir: [.6, .6, .5] },
    noon: { sun: [.68, .64, .54], amb: [.46, .5, .58], top: [.3, .5, .84], low: [.76, .86, .94], fog: [70, 210], dir: [.45, .85, .5] },
    evening: { sun: [.8, .58, .3], amb: [.44, .4, .48], top: [.38, .4, .62], low: [.98, .76, .46], fog: [66, 200], dir: [-.75, .5, .4] },
    dusk: { sun: [.92, .42, .2], amb: [.36, .28, .42], top: [.2, .13, .32], low: [.94, .4, .2], fog: [60, 190], dir: [-.85, .32, .3] },
    night: { sun: [.22, .28, .48], amb: [.2, .22, .38], top: [.02, .03, .09], low: [.08, .1, .2], fog: [26, 90], dir: [-.4, .8, .3] },
    void: { sun: [.4, .42, .5], amb: [.5, .5, .6], top: [.03, .03, .06], low: [.03, .03, .06], fog: [900, 1000], dir: [.4, .8, .6] },
  };
  const preset = light => typeof light !== "string" ? light : Object.hasOwn(lights, light) ? lights[light] :
    fail(`unknown light ${light}; choose from ${Object.keys(lights).join(", ")}`);
  /** Blend two lights, by name or value, so the hour can change inside a step. */
  function blendLight(a, b, t) {
    a = preset(a); b = preset(b); t = clamp(t);
    return { ...Object.fromEntries(["sun", "amb", "top", "low", "dir"].map(key => [key, mix3(a[key], b[key], t)])),
      fog: [mix(a.fog[0], b.fog[0], t), mix(a.fog[1], b.fog[1], t)], haze: mix(a.haze ?? 0, b.haze ?? 0, t) };
  }

  // Approximate local hours in June. Powder thickens after the opening guns;
  // the red afternoon is smoke-filtered daylight, not an early sunset.
  const battleDay = [
    [0, lights.rain], [3, lights.rain], [4, lights.dawn],
    [8, { ...blendLight("dawn", "noon", .35), dir: [.8, .6, .1] }],
    [11.5, { ...lights.noon, dir: [.16, .89, .45] }],
    [13, { ...lights.noon, dir: [-.24, .86, .43], haze: .4, top: [.44, .41, .51], low: [.96, .65, .44], fog: [40, 145] }],
    [16, { sun: [.83, .48, .29], amb: [.49, .43, .48], dir: [-.8, .59, .1], haze: .95,
      top: [.47, .18, .21], low: [1, .37, .16], fog: [22, 100] }],
    [18.5, { sun: [.84, .4, .22], amb: [.45, .36, .42], dir: [-.92, .23, -.34], haze: 1,
      top: [.32, .1, .18], low: [.95, .26, .11], fog: [18, 90] }],
    [20, { ...lights.dusk, dir: [-.8, .03, -.58], haze: .8, low: [.82, .23, .13], fog: [24, 110] }],
    [21.5, lights.night], [22, lights.rain], [24, lights.rain],
  ];
  function battleLight(hour) {
    for (let i = 1; i < battleDay.length; i++) {
      const [end, to] = battleDay[i], [start, from] = battleDay[i - 1];
      if (hour <= end && hour >= start) return blendLight(from, to, span(hour, start, end));
    }
    fail(`invalid battlefield hour ${hour}`);
  }

  const font = {
    A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110", C: "01111100001000010000100001000001111",
    D: "11110100011000110001100011000111110", E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
    G: "01111100001000010011100011000101111", H: "10001100011000111111100011000110001", I: "11111001000010000100001000010011111",
    J: "00111000100001000010000101001001100", K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
    M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", O: "01110100011000110001100011000101110",
    P: "11110100011000111110100001000010000", Q: "01110100011000110001101011001001101", R: "11110100011000111110101001001010001",
    S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100", U: "10001100011000110001100011000101110",
    V: "10001100011000110001100010101000100", W: "10001100011000110101101011101110001", X: "10001100010101000100010101000110001",
    Y: "10001100010101000100001000010000100", Z: "11111000010001000100010001000011111",
    0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100010001000100011111",
    3: "11110000010000101110000010000111110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110",
    6: "00110010001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110",
    9: "01110100011000101111000010001001100",
    " ": "00000000000000000000000000000000000", ".": "00000000000000000000000000110001100", ",": "00000000000000000000001100010001000",
    "!": "00100001000010000100001000000000100", "?": "01110100010000100010001000000000100", "-": "00000000000000011111000000000000000",
    ":": "00000011000110000000011000110000000", "'": "00100001000100000000000000000000000", "/": "00001000010001000100010001000010000",
    "+": "00000001000010011111001000010000000", "%": "11001110010001000100010001001110011",
  };
  const box = "11111100011000110001100011000111111";
  /** Seven rows of five "0" or "1" cells. A character outside the font draws a hollow box. */
  const glyph = letter => { const key = letter.toUpperCase(); return (Object.hasOwn(font, key) ? font[key] : box).match(/.{5}/g); };

  /**
   * Paints tinted boxes into one instanced node, so a layer of thousands stays one draw call.
   * Extend it with your own figures: a method is a chain of `box()` calls around the point set by `at()`.
   */
  class Brush {
    constructor(node, smoke) {
      this.smoke = smoke;
      this.node = node; this.data = node.instances; this.max = node.instances.length / 19;
      this.begin();
    }
    /** Start repainting the layer. */
    begin() { this.n = 0; return this.at(0, 0, 0); }
    /** Show what was painted since `begin()`. */
    end() {
      this.node.count = this.n; this.node.version++;
    }
    /** Place the next boxes: ground point, heading in radians (0 faces +z), size and forward tilt. */
    at(x, y, z, yaw = 0, scale = 1, tilt = 0) {
      this.x = x; this.y = y; this.z = z; this.k = scale; this.tilt = tilt;
      this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.ct = Math.cos(tilt); this.st = Math.sin(tilt);
      return this;
    }
    /** One box: centre and size relative to `at()`, an [r, g, b] colour, and its own pitch. */
    box(lx, ly, lz, sx, sy, sz, color, pitch = 0) {
      if (this.n >= this.max) fail(`${this.node.id} exceeds its ${this.max} instances`);
      const { c, s, ct, st, k, data } = this, i = this.n++ * 19;
      const y = ly * ct - lz * st, z = ly * st + lz * ct;
      const a = pitch + this.tilt, u = a ? Math.cos(a) : 1, v = a ? Math.sin(a) : 0;
      sx *= k; sy *= k; sz *= k;
      data[i] = c * sx; data[i + 1] = 0; data[i + 2] = -s * sx; data[i + 3] = 0;
      data[i + 4] = s * v * sy; data[i + 5] = u * sy; data[i + 6] = c * v * sy; data[i + 7] = 0;
      data[i + 8] = s * u * sz; data[i + 9] = -v * sz; data[i + 10] = c * u * sz; data[i + 11] = 0;
      data[i + 12] = this.x + (c * lx + s * z) * k; data[i + 13] = this.y + y * k; data[i + 14] = this.z + (c * z - s * lx) * k;
      data[i + 15] = 1; data[i + 16] = color[0]; data[i + 17] = color[1]; data[i + 18] = color[2];
      return this;
    }
    /** Hard shadow: a flat dark tile beside the figure, tinted by the ground under it. */
    shadow(x, y, z, w, d, ground = C.grass) {
      return this.at(x, y, z).box(.18 * w, .03, -.18 * d, w, .03, d, shade(ground, .42));
    }
    /** The plane's unused depth scale carries per-puff opacity. */
    cloud(x, y, z, width, height, color, opacity) {
      this.smoke.at(x, y, z).box(0, 0, 0, width, height, opacity, color);
      return this;
    }
    /** Four lobes swell and rise as the powder disperses. */
    puff(x, y, z, t, scale = 1, { color = C.smoke, light = C.white } = {}) {
      if (t <= 0 || t >= 1) return this;
      const size = (.48 + t * 1.15) * scale, alpha = smooth(t * 6) * (1 - smooth(t));
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + .4 - t * 2, r = (.16 + t * .34) * scale;
        this.cloud(x + Math.cos(a) * r, y + (.4 + t * .9 + (i % 2) * .2) * scale,
          z + Math.sin(a) * r, size, size, i % 2 ? color : light, alpha);
      }
      return this;
    }
  }

  /** One column per unit cell: a coloured cap and, unless `soil` is false, the earth below it. */
  function terrain(brush, { x0 = -16, x1 = 16, z0 = -16, z1 = 16, base = -2.5, heightAt = () => 0, colorAt = () => C.grass, soil = [C.soil, C.soilDark] } = {}) {
    brush.at(0, 0, 0);
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const top = heightAt(x + .5, z + .5), depth = top - .4 - base;
      brush.box(x + .5, top - .2, z + .5, 1, .4, 1, colorAt(x + .5, z + .5));
      if (soil && depth > 0) brush.box(x + .5, base + depth / 2, z + .5, 1, depth, 1, soil[hash(z, x) < .5 ? 0 : 1]);
    }
  }

  /** Positions of a block of figures centred on x, z, front rank first: [x, z, row, column]. */
  function* grid(x, z, cols, rows, dx = .5, dz = .5, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const a = (i - (cols - 1) / 2) * dx, b = ((rows - 1) / 2 - r) * dz;
      yield [x + c * a + s * b, z + c * b - s * a, r, i];
    }
  }

  /** Falling streaks. The drops are a function of t, so a still or a replay shows the same rain. */
  function rain(brush, t, { cx = 0, cz = 0, y = 0, amount = 1, count = 420, size = 34, top = 15, color = C.steel } = {}) {
    brush.at(0, 0, 0);
    for (let i = 0; i < count * amount; i++) {
      const fall = (hash(i, 3) + t * (1.1 + hash(i, 4) * .5)) % 1;
      brush.box(cx + (hash(i, 1) - .5) * size + fall, y + top * (1 - fall), cz + (hash(i, 2) - .5) * size, .035, .55, .035, color);
    }
  }

  const base = { sky: 0, glow: 0, sunR: 1, sunG: 1, sunB: 1, ambR: 1, ambG: 1, ambB: 1, topR: 0, topG: 0, topB: 0,
    lowR: 0, lowG: 0, lowB: 0, fogNear: 50, fogFar: 150, discX: 0, discY: .1, discZ: -1, discSize: 0, haze: 0, wind: 0 };
  function relight(view, light, disc) {
    const { sun, amb, top, low, fog, dir } = preset(light), at = disc?.at ?? [0, .1, -1];
    view.light.set(dir);
    for (const node of view.nodes.values()) Object.assign(node.uniforms, {
      sunR: sun[0], sunG: sun[1], sunB: sun[2], ambR: amb[0], ambG: amb[1], ambB: amb[2], topR: top[0], topG: top[1], topB: top[2],
      lowR: low[0], lowG: low[1], lowB: low[2], fogNear: fog[0], fogFar: fog[1],
      discX: at[0], discY: at[1], discZ: at[2], discSize: disc?.size ?? 0,
    });
  }

  // Start at full RGB precision and merge nearby shades only when the relief
  // needs more than 255 materials. Index zero is reserved for empty cells.
  function terrainPalette(boxes) {
    const materials = new Uint8Array(boxes.length);
    // At step 51 even the full RGB cube fits: six values per channel, 216 colors.
    for (let step = 1; step <= 51; step++) {
      const indices = new Map();
      const channel = v => Math.min(255, Math.round(clamp(v) * 255 / step) * step);
      for (let i = 0; i < boxes.length; i++) {
        const [r, g, b] = boxes[i].color;
        const key = (channel(r) << 16) | (channel(g) << 8) | channel(b);
        if (!indices.has(key)) indices.set(key, indices.size + 1);
        if (indices.size > 255) break;
        materials[i] = indices.get(key);
      }
      if (indices.size <= 255) {
        const palette = {};
        for (const [key, index] of indices) palette[`soil${index}`] = { color: `#${key.toString(16).padStart(6, "0")}` };
        return { palette, materials };
      }
    }
    fail("terrain exceeds the byte palette");
  }

  // Rasterise the fixed courses once. Rotated or sub-cell details (wheat, rails,
  // spokes) stay instances on the same parent so they follow the ridge cutaway.
  function relief(parent, boxes, quality) {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const { start, end } of boxes) for (let i = 0; i < 3; i++) {
      low[i] = Math.min(low[i], start[i]);
      high[i] = Math.max(high[i], end[i]);
    }
    const size = high.map((n, i) => n - low[i]);
    const position = high.map((n, i) => (n + low[i]) / 8);
    const [width, height, depth] = size;
    const data = new Uint8Array(width * height * depth);
    const { palette, materials } = terrainPalette(boxes);
    for (const [i, { start, end }] of boxes.entries()) {
      const [x0, y0, z0] = start.map((n, i) => n - low[i]);
      const [x1, y1, z1] = end.map((n, i) => n - low[i]);
      for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) {
        const row = width * (y + height * z);
        data.fill(materials[i], row + x0, row + x1);
      }
    }
    return { id: `${parent}-relief`, parent, position, size, cellSize: .25, palette,
      source: { type: "dense", size, format: "R8UI", data }, render: { ao: true, quality } };
  }

  function landscape(Kind, layers, statics, volumes, quality) {
    class Land extends Kind {
      boxes = [];
      box(x, y, z, w, h, d, color, pitch = 0) {
        if (pitch || this.tilt || this.s || this.k !== 1 || Math.min(w, h, d) < .25)
          return super.box(x, y, z, w, h, d, color, pitch);
        const centre = [this.x + x, this.y + y, this.z + z];
        const edge = sign => [w, h, d].map((n, i) => Math.round(4 * centre[i] + sign * 2 * n));
        this.boxes.push({ start: edge(-1), end: edge(1), color });
        return this;
      }
    }
    const brushes = {};
    for (const [id, { capacity }] of Object.entries(layers)) {
      brushes[id] = new Land({ id, instances: new Float32Array(capacity * 19) });
    }
    statics(brushes);
    const details = new Map();
    for (const [id, brush] of Object.entries(brushes)) {
      if (brush.boxes.length) volumes.push(relief(id, brush.boxes, quality));
      if (brush.boxes.length || brush.n) details.set(id, brush.data.slice(0, brush.n * 19));
    }
    return details;
  }

  const SKY = "sky";
  const previews = new WeakMap();
  const updatePreview = slide => {
    const host = slide.querySelector("[data-wl-scene-preview]");
    if (host) return previews.get(host)(slide.hasAttribute("data-cr-frame") && !slide.classList.contains("active"));
  };
  // Cold panels draw a single entrance frame, without mounting the presenter graph.
  const panels = new MutationObserver(changes => {
    for (const slide of new Set(changes.map(change => change.target))) updatePreview(slide);
  });
  panels.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["data-cr-frame"] });
  document.addEventListener("cracktro:preview-capture", event => event.detail.waitUntil(updatePreview(event.target)));
  window.addEventListener("cracktro:slide", () => document.querySelectorAll("[data-cr-frame]").forEach(updatePreview));

  function scene({ host, layers, camera, light, disc, volumes = [], brush: Kind, statics, paint, paintAmbient,
    figures = false, live, draw, subject, pixel = 2, previewTime = 0, focus }) {
    // Terrain shares the scene's render target; medium caps even full-size scenes at 1280px.
    const details = statics ? landscape(Kind, layers, statics, volumes, pixel === 1 ? "high" : "medium") : new Map();

    const screen = document.createElement("div");
    screen.className = "wl-world";
    screen.style.cssText = `position:absolute;left:0;top:0;width:${100 / pixel}%;height:${100 / pixel}%;transform:scale(${pixel});transform-origin:0 0;` +
      "image-rendering:pixelated;pointer-events:none;z-index:-1";
    host.style.isolation = "isolate";
    host.prepend(screen);

    const spec = {
      camera: { type: "perspective", fov: 38, near: .1, far: 600, position: [0, 8, 20] },
      materials: {
        solid: { program: "field", color: "#ffffff", uniforms: base },
        glow: { program: "field", color: "#ffffff", uniforms: { ...base, glow: 1 } },
        sky: { program: "field", color: "#ffffff", uniforms: { ...base, sky: 1 } },
        smoke: { program: "smoke", blend: true, opacity: .86, uniforms: base },
      },
      objects: [{ id: SKY, material: "sky", scale: [500, 500, 500] },
        ...Object.entries(layers).map(([id, { capacity, glow, ambient, pivot }]) => {
          const instances = details.has(id) ? details.get(id).length / 19 : capacity;
          return instances ? { id, material: glow ? "glow" : "solid", instances, ...(ambient && { ambient, pivot }) } : { id, children: [] };
        }),
        { id: "smoke", geometry: "plane", material: "smoke", instances: 2048 }],
    };
    let brushes, smoke, owner, key, revision = 0, figureTime, figureStrength;
    function update(view, sample) {
      // Every visit and every restored WebGL context starts with empty buffers.
      if (owner !== view) {
        owner = view; key = undefined;
        brushes = {};
        smoke = new Brush(view.nodes.get("smoke"));
        for (const id of Object.keys(layers)) {
          const node = view.nodes.get(id);
          if (!details.has(id)) brushes[id] = new Kind(node, smoke);
          else if (node.instances) {
            node.instances.set(details.get(id));
            node.count = node.instances.length / 19;
            node.version++;
          }
        }
      }
      const values = sample?.values ?? {}, t = sample?.t ?? 0;
      const frame = { t, ambientTime: sample?.ambientTime ?? t, values, reveal: i => values[`--reveal-${i}`] ?? 0 };
      const shot = camera(frame, view);
      view.camera.position.set(shot.position); view.camera.target.set(shot.target); view.camera.fov = shot.fov ?? 38;
      view.nodes.get(SKY).position.set(shot.position);
      const lighting = preset(light());
      relight(view, lighting, typeof disc === "function" ? disc(frame) : disc);
      const sky = view.nodes.get(SKY).uniforms;
      sky.haze = lighting.haze ?? 0;
      sky.wind = frame.ambientTime * .14 * (sample?.ambient?.haze?.strength ?? 0);
      // Ambient layers can keep moving without rebuilding the held terrain.
      paintAmbient?.(brushes, sample);
      const strength = figures ? sample?.ambient?.figures?.strength ?? 0 : 0;
      const time = strength ? sample.ambientTime : 0;
      const figureChanged = figures && (time !== figureTime || strength !== figureStrength)
        && Object.values(brushes).some(brush => brush.figureIndex > 0);
      const next = `${Object.values(values).join()}|${revision}|${live ? t : ""}`;
      if (next === key && !figureChanged) return;
      key = next;
      figureTime = time; figureStrength = strength;
      if (figures) {
        const motion = strength ? { time, strength } : null;
        for (const brush of Object.values(brushes)) brush.figureMotion = motion;
      }
      smoke.begin();
      paint?.(brushes, frame, view);
      smoke.end();
    }
    const passes = [];
    if (subject) passes.push(window.CracktroVoxels.subjects([subject]));
    if (draw) passes.push({ draw(ctx) {
      draw(point => ctx.project(point)?.slice(0, 2).map(v => v * pixel) ?? null);
    } });
    const options = { host: screen, update, programs, antialias: false, snapshot: () => revision, passes };
    const compiled = volumes.length ? window.CracktroVoxels.compile({ scene: spec, volumes }, options) : { scene: spec, options };
    window.CracktroDeck.preview(host, "visual", [.04, .34, .92, .62], focus);
    host.setAttribute("data-wl-scene-preview", "");
    let cold;
    previews.set(host, shown => {
      if (!shown) {
        cold?.leave();
        cold = undefined;
      } else if (!cold) {
        const target = document.createElement("div");
        target.className = "wl-cold-world";
        target.setAttribute("aria-hidden", "true");
        host.prepend(target);
        const renderer = window.Cracktro3D.slide(target, compiled.scene, {
          ...compiled.options, host: target, maxRenderSize: 480,
          passes: compiled.options.passes.slice(0, compiled.options.passes.length - passes.length),
        });
        const instance = cold = { leave() { renderer.leave(); target.remove(); } };
        instance.ready = renderer.enter().then(() => {
          if (cold === instance) renderer.tick(0, { t: previewTime });
        });
        instance.ready.catch(error => {
          if (cold === instance) {
            instance.leave();
            cold = undefined;
            console.warn("Waterloo: could not render spread artwork", error);
          }
        });
      }
      return cold?.ready;
    });
    return { scene3D: { ...compiled.scene, options: compiled.options }, redraw() { revision++; } };
  }

  return { rgb, palette, clamp, mix, mix3, smooth, span, hash, shade, lights, blendLight, battleLight, glyph, Brush, terrain, grid, rain, scene };
})();
