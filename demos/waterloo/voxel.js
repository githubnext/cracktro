// The 8-bit voxel kit: one shader, one box brush, three armies and one battlefield.
// Every figure is painted as tinted boxes into an instanced node, so a whole army is one draw call.
window.WaterlooVoxel = (() => {
  "use strict";

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const C = Object.fromEntries(Object.entries({
    french: "#2f56d6", allied: "#d2281e", prussian: "#59687c", guard: "#1c3696", yellow: "#f2c230",
    white: "#f1ece0", cream: "#e4d9bd", grey: "#8f929c", dark: "#1a1a26", black: "#101018", skin: "#e3ab7d",
    steel: "#c3cbd6", brass: "#dca638", wood: "#7a4b26", woodDark: "#4e2f1b", red: "#d2281e", blue: "#2546b8",
    coat: "#8d9099", coatDark: "#6c707b", bay: "#6d3f22", bayDark: "#3a2114", grey2: "#b9bcc4",
    brick: "#b4573d", plaster: "#e7dcc0", roof: "#6b4a55", roofDark: "#503642", thatch: "#a5803d",
    leaf: "#3f7a3a", leafDark: "#2c5a31", mud: "#5a4028", mudDark: "#3f2c1c", mudWet: "#6d5034", grass: "#6f9a42",
    rye: "#a7a544", wheat: "#cdb256", plough: "#8a6440", soil: "#6b4a2e", soilDark: "#553822", flash: "#fff2a0",
    ember: "#ff9a2e", smoke: "#cfd0d6", smokeDark: "#9a9ca8", snow: "#eef3fb", sea: "#2a5ca8", seaDark: "#1f468a",
    lantern: "#ffd36b", stone: "#9b958c", stoneDark: "#77716b", gold: "#f2c230",
  }).map(([name, hex]) => [name, rgb(hex)]));

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in mat4 instance;
    layout(location=6) in vec3 tint;
    uniform mat4 viewProjection, world;
    uniform bool instanced;
    uniform vec3 color;
    out vec3 vRgb, vNormal, vLocal;
    out float vDepth;
    void main() {
      mat4 model = instanced ? world * instance : world;
      vec4 p = model * vec4(position, 1.);
      gl_Position = viewProjection * p;
      vRgb = color * (instanced ? tint : vec3(1.));
      vNormal = transpose(inverse(mat3(model))) * normal;
      vLocal = position;
      vDepth = gl_Position.w;
    }`;
  // Seven levels per channel, ordered by a 4 x 4 Bayer matrix: the console look.
  const fragment = `#version 300 es
    precision highp float;
    in vec3 vRgb, vNormal, vLocal;
    in float vDepth;
    uniform vec3 light;
    uniform float opacity, sky, glow;
    uniform float sunR, sunG, sunB, ambR, ambG, ambB, topR, topG, topB, lowR, lowG, lowB, fogNear, fogFar;
    uniform float discX, discY, discZ, discSize;
    out vec4 pixel;
    const float bayer[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
    void main() {
      vec3 low = vec3(lowR, lowG, lowB), c;
      if (sky > .5) {
        vec3 d = normalize(vLocal);
        float h = clamp(d.y * 2.4 + .04, 0., 1.);
        c = mix(low, vec3(topR, topG, topB), floor(h * 9.) / 9. * .8 + h * .2);
        vec3 s = normalize(vec3(discX, discY, discZ));
        float off = acos(clamp(dot(d, s), -1., 1.));
        float stripe = (d.y - s.y) / max(discSize, .001);
        bool gap = stripe < .1 && fract(stripe * 5.) < .34;
        if (discSize > 0. && off < discSize && !gap) c = mix(vec3(1., .36, .16), vec3(1., .86, .4), clamp(stripe * .5 + .5, 0., 1.));
      } else {
        float d = max(0., dot(normalize(vNormal), normalize(light)));
        c = vRgb * mix(vec3(ambR, ambG, ambB) + vec3(sunR, sunG, sunB) * step(.08, d) * (.35 + .65 * d), vec3(1.), glow);
        c = mix(c, low, clamp((vDepth - fogNear) / (fogFar - fogNear), 0., .92) * (1. - glow));
      }
      ivec2 cell = ivec2(gl_FragCoord.xy) % 4;
      float threshold = (bayer[cell.y * 4 + cell.x] + .5) / 16.;
      pixel = vec4(floor(clamp(c, 0., 1.) * 7. + threshold) / 7., opacity);
    }`;
  const programs = new Map([["bit", { vertex, fragment }]]);

  // Light tells the time. Sun and ambient tint the boxes; top and low paint the sky; low is also the fog.
  const lights = {
    rain: { sun: [.2, .24, .38], amb: [.36, .4, .58], top: [.05, .07, .15], low: [.16, .2, .33], fog: [22, 78], dir: [.3, .9, .4] },
    dawn: { sun: [.5, .48, .46], amb: [.5, .52, .6], top: [.42, .48, .6], low: [.74, .74, .76], fog: [30, 110], dir: [.6, .6, .5] },
    noon: { sun: [.68, .64, .54], amb: [.46, .5, .58], top: [.3, .5, .84], low: [.76, .86, .94], fog: [70, 210], dir: [.45, .85, .5] },
    evening: { sun: [.8, .58, .3], amb: [.44, .4, .48], top: [.38, .4, .62], low: [.98, .76, .46], fog: [66, 200], dir: [-.75, .5, .4] },
    dusk: { sun: [.92, .42, .2], amb: [.36, .28, .42], top: [.2, .13, .32], low: [.94, .4, .2], fog: [60, 190], dir: [-.85, .32, .3] },
    night: { sun: [.22, .28, .48], amb: [.2, .22, .38], top: [.02, .03, .09], low: [.08, .1, .2], fog: [26, 90], dir: [-.4, .8, .3] },
    void: { sun: [.4, .42, .5], amb: [.5, .5, .6], top: [.03, .03, .06], low: [.03, .03, .06], fog: [900, 1000], dir: [.4, .8, .6] },
  };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const span = (t, a, b) => clamp((t - a) / (b - a));
  // A fixed, cheap hash. The same field grows on every slide.
  const hash = (x, y = 0) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  class Brush {
    constructor(node) { this.node = node; this.data = node.instances; this.max = node.instances.length / 19; this.n = 0; }
    begin() { this.n = 0; return this.at(0, 0, 0); }
    end() { this.node.count = this.n; this.node.version++; }
    /** Place the next boxes: ground point, heading (0 faces +z, the south), size and forward tilt. */
    at(x, y, z, yaw = 0, scale = 1, tilt = 0) {
      this.x = x; this.y = y; this.z = z; this.k = scale; this.tilt = tilt;
      this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.ct = Math.cos(tilt); this.st = Math.sin(tilt);
      return this;
    }
    box(lx, ly, lz, sx, sy, sz, color, pitch = 0) {
      if (this.n >= this.max) return this;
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

    /** Hard shadow: a flat dark tile lying down-light of the figure. */
    shadow(x, y, z, w, d, ground = C.grass) {
      return this.at(x, y, z).box(.18 * w, .03, -.18 * d, w, .03, d, shade(ground, .42));
    }

    /** pose: shoulder, aim, charge, lie, down. `phase` is distance walked, so marching is a function of position. */
    soldier(x, y, z, yaw, { army = "french", pose = "shoulder", phase = 0, scale = .72, lod = 1, hat = true } = {}) {
      const a = armies[army];
      if (pose === "lie") this.at(x, y + .12 * scale, z, yaw, scale, Math.PI / 2); else this.at(x, y, z, yaw, scale);
      const step = Math.sin(phase * 7) * .12;
      if (lod) {
        this.box(-.09, .18, step, .13, .36, .15, a.legs).box(.09, .18, -step, .13, .36, .15, a.legs);
        this.box(0, .55, 0, .36, .4, .24, a.coat).box(0, .82, .01, .2, .17, .2, C.skin);
      } else this.box(0, .19, 0, .3, .38, .18, a.legs).box(0, .62, 0, .36, .5, .26, a.coat);
      if (hat) this.box(0, (a.tall ? 1.06 : .97) + (lod ? 0 : .02), 0, a.tall ? .3 : .24, a.tall ? .4 : .2, a.tall ? .28 : .24, a.hat);
      if (lod > 1) {
        this.box(0, .56, .125, .1, .38, .02, C.white).box(0, .5, -.17, .28, .24, .12, a.pack);
        this.box(-.22, .56, 0, .09, .34, .13, a.cuff).box(.22, .56, 0, .09, .34, .13, a.coat);
        this.box(0, a.tall ? 1.0 : .96, a.tall ? .15 : .13, .09, .09, .02, C.brass);
        if (a.plume) this.box(a.tall ? .16 : 0, a.tall ? 1.24 : 1.13, 0, .06, .16, .06, a.plume);
      }
      if (pose === "shoulder") this.box(.2, .82, .02, .05, .8, .05, C.wood).box(.2, 1.3, .02, .03, .2, .03, C.steel);
      else if (pose === "aim") this.box(.1, .73, .42, .06, .06, .84, C.wood).box(.1, .74, .9, .04, .04, .2, C.steel);
      else if (pose === "charge") this.box(.16, .62, .4, .06, .06, .86, C.wood, -.28).box(.16, .78, .9, .04, .04, .26, C.steel, -.28);
      return this;
    }

    horse(x, y, z, yaw, { color = C.bay, mane = C.bayDark, phase = 0, scale = .85, tilt = 0 } = {}) {
      const g = Math.sin(phase * 5), f = Math.cos(phase * 5);
      this.at(x, y + Math.abs(g) * .06, z, yaw, scale, tilt);
      this.box(0, .78, 0, .4, .42, 1.12, color).box(0, 1.12, .56, .22, .52, .28, color, .45).box(0, 1.36, .84, .2, .22, .44, color, .25);
      this.box(0, 1.24, .45, .1, .44, .14, mane, .45).box(0, .74, -.66, .12, .5, .12, mane, -.3);
      for (const [px, pz, w] of [[-.13, .42, g], [.13, .42, f], [-.13, -.42, -f], [.13, -.42, -g]])
        this.box(px, .3, pz + w * .12, .13, .6, .14, mane, w * .45);
      return this;
    }

    rider(x, y, z, yaw, { army = "french", phase = 0, scale = .85, kind = "cuirassier", tilt = 0, color, mane } = {}) {
      const a = armies[army];
      this.horse(x, y, z, yaw, { phase, scale, tilt, color, mane });
      this.box(0, .98, -.05, .44, .1, .4, a.coat);
      this.box(-.24, .82, .06, .12, .44, .2, a.legs).box(.24, .82, .06, .12, .44, .2, a.legs);
      this.box(0, 1.26, -.04, .36, .46, .26, kind === "cuirassier" ? C.steel : a.coat).box(0, 1.56, -.03, .2, .17, .2, C.skin);
      this.box(0, 1.71, -.03, .24, .17, .27, kind === "cuirassier" ? C.brass : a.hat).box(0, 1.8, -.14, .07, .15, .3, a.hat);
      if (kind === "lancer") this.box(.3, 1.6, .2, .05, 1.7, .05, C.wood, .3).box(.3, 2.2, .4, .03, .2, .3, C.red, .3);
      else this.box(.3, 1.42, .2, .1, .1, .36, a.coat).box(.3, 1.66, .46, .04, .6, .05, C.steel, .5);
      return this;
    }

    /** A 12-pounder facing its heading. `sink` buries the wheels, `recoil` rolls it back. */
    cannon(x, y, z, yaw, { scale = 1, sink = 0, recoil = 0, tilt = 0, wheel = 0, barrel = C.brass } = {}) {
      this.at(x - Math.sin(yaw) * recoil, y - sink, z - Math.cos(yaw) * recoil, yaw, scale, tilt);
      for (const side of [-.46, .46]) {
        for (let i = 0; i < 4; i++) this.box(side, .46, 0, .1, .92, .2, i % 2 ? C.wood : C.woodDark, i * Math.PI / 4 + wheel);
        this.box(side * 1.12, .46, 0, .06, .18, .18, C.black);
      }
      this.box(0, .46, 0, .96, .12, .14, C.woodDark).box(0, .36, -.66, .24, .16, 1.4, C.wood, -.2);
      this.box(0, .66, .3, .24, .24, 1.3, barrel, -.06).box(0, .7, .98, .3, .3, .12, barrel, -.06);
      return this.box(0, .62, -.42, .3, .3, .22, barrel, -.06).box(0, .61, -.58, .12, .12, .14, barrel, -.06);
    }

    /** Grey greatcoat, side-on bicorne, hands behind his back. Twenty-one boxes. */
    emperor(x, y, z, yaw, scale = 1.1) {
      this.at(x, y, z, yaw, scale);
      this.box(-.1, .1, .02, .15, .22, .22, C.black).box(.1, .1, .02, .15, .22, .22, C.black);
      this.box(-.1, .27, .02, .14, .16, .17, C.white).box(.1, .27, .02, .14, .16, .17, C.white);
      this.box(0, .4, -.01, .46, .26, .34, C.coat).box(0, .56, -.01, .42, .2, .31, C.coat).box(0, .7, 0, .46, .16, .29, C.coat);
      this.box(0, .36, -.18, .03, .3, .02, C.coatDark).box(0, .58, .15, .2, .34, .03, C.white).box(0, .5, .165, .22, .1, .02, C.cream);
      this.box(-.27, .62, -.04, .12, .28, .17, C.coat).box(.27, .62, -.04, .12, .28, .17, C.coat);
      this.box(-.15, .47, -.21, .26, .1, .1, C.coat).box(.15, .47, -.21, .26, .1, .1, C.coat).box(0, .45, -.25, .14, .1, .08, C.skin);
      this.box(0, .8, 0, .28, .07, .24, C.coatDark).box(0, .9, .02, .22, .18, .21, C.skin).box(0, .92, -.08, .23, .14, .06, C.bayDark);
      return this.box(0, 1.01, 0, .74, .1, .24, C.black).box(0, 1.1, 0, .5, .12, .2, C.black).box(0, 1.18, 0, .26, .08, .15, C.black)
        .box(.12, 1.09, .11, .09, .09, .03, C.red).box(.12, 1.09, .13, .04, .04, .02, C.white);
    }

    mountedEmperor(x, y, z, yaw, { scale = 1, phase = 0 } = {}) {
      this.horse(x, y, z, yaw, { color: C.snow, mane: C.grey2, scale, phase });
      this.box(0, 1.0, -.05, .46, .12, .46, C.red).box(-.25, .8, .08, .12, .5, .18, C.black).box(.25, .8, .08, .12, .5, .18, C.black);
      this.box(0, 1.14, -.08, .46, .24, .42, C.coat).box(0, 1.38, -.05, .42, .3, .3, C.coat).box(0, 1.4, .11, .14, .26, .03, C.white);
      this.box(-.26, 1.3, .08, .12, .16, .36, C.coat).box(.26, 1.3, .08, .12, .16, .36, C.coat).box(0, 1.62, -.03, .22, .19, .21, C.skin);
      return this.box(0, 1.74, -.03, .76, .1, .24, C.black).box(0, 1.83, -.03, .5, .12, .2, C.black).box(0, 1.91, -.03, .26, .08, .15, C.black)
        .box(.12, 1.82, .09, .09, .09, .03, C.red);
    }

    house(x, y, z, yaw, { w = 3, h = 1.5, d = 2, wall = C.plaster, roof = C.roof, scale = 1, doors = true } = {}) {
      this.at(x, y, z, yaw, scale).box(0, h / 2, 0, w, h, d, wall);
      for (let i = 0; i < 4; i++) this.box(0, h + .14 + i * .26, 0, w + .3, .28, (d + .4) * (1 - i * .25), i % 2 ? C.roofDark : roof);
      if (doors) {
        this.box(0, h * .32, d / 2 + .02, w * .18, h * .64, .06, C.woodDark).box(-w * .32, h * .6, d / 2 + .02, .3, .3, .06, C.dark);
        this.box(w * .32, h * .6, d / 2 + .02, .3, .3, .06, C.dark);
      }
      return this;
    }

    tree(x, y, z, scale = 1, seed = 0) {
      this.at(x, y, z, seed * 6, scale).box(0, .5, 0, .24, 1, .24, C.woodDark);
      return this.box(0, 1.3, 0, 1.2, .8, 1.2, C.leafDark).box(.1, 1.9, .05, .9, .7, .9, C.leaf).box(-.05, 2.35, 0, .5, .4, .5, C.leaf);
    }

    /** Three armies, three flag shapes: upright stripes, a cross, a solid yellow square. */
    flag(x, y, z, yaw, army = "french", scale = 1) {
      this.at(x, y, z, yaw, scale).box(0, 1.2, 0, .08, 2.4, .08, C.wood).box(0, 2.46, 0, .16, .16, .16, C.brass);
      if (army === "french" || army === "guard")
        return this.box(.24, 1.95, 0, .4, .8, .05, C.blue).box(.64, 1.98, 0, .4, .8, .05, C.white).box(1.04, 1.95, 0, .4, .8, .05, C.red);
      if (army === "prussian") return this.box(.52, 1.95, 0, .96, .84, .05, C.yellow).box(.52, 1.97, 0, .3, .34, .08, C.black);
      return this.box(.6, 1.95, 0, 1.12, .8, .05, C.blue).box(.6, 1.95, 0, 1.12, .2, .08, C.red).box(.6, 1.95, 0, .22, .8, .08, C.red);
    }

    /** Anyone who falls leaves the scene as smoke. t runs once from 0 to 1. */
    puff(x, y, z, t, scale = 1) {
      if (t <= 0 || t >= 1) return this;
      this.at(x, y, z, t * 2, scale);
      const size = Math.sin(t * Math.PI) * .42;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + .4, r = .16 + t * .34;
        this.box(Math.cos(a) * r, .4 + t * .9 + (i % 2) * .2, Math.sin(a) * r, size, size, size, i % 2 ? C.smoke : C.white);
      }
      return this;
    }

    /** Muzzle flash, then smoke, along the heading. */
    shot(x, y, z, yaw, t, scale = 1) {
      if (t <= 0 || t >= 1) return this;
      this.at(x, y, z, yaw, scale);
      if (t < .22) this.box(0, 0, .2, .3, .3, .5, C.flash).box(0, 0, .56, .16, .16, .36, C.ember);
      const size = .2 + Math.sin(Math.min(1, t * 1.2) * Math.PI * .5) * .5 * (1 - t * t);
      return this.box(0, t * .5, .5 + t * .8, size, size, size, C.smoke).box(.2, t * .7, .8 + t * 1.2, size * .7, size * .7, size * .7, C.white);
    }

    text(value, x, y, z, { cell = 1, depth = 1.6, color = () => C.white, gap = 1, yaw = 0 } = {}) {
      const width = value.length * (5 + gap) - gap;
      this.at(x, y, z, yaw, cell);
      [...value].forEach((letter, index) => glyph(letter).forEach((row, r) => [...row].forEach((bit, c) => {
        if (bit === "1") this.box(index * (5 + gap) + c - width / 2 + .5, 6 - r + .5, 0, 1.02, 1.02, depth, color(r, index, c));
      })));
      return this;
    }
  }

  const armies = {
    french: { coat: C.french, legs: C.white, hat: C.dark, pack: C.wood, cuff: C.red, plume: C.red },
    allied: { coat: C.allied, legs: C.grey, hat: C.dark, pack: C.black, cuff: C.white, plume: C.white },
    prussian: { coat: C.prussian, legs: C.grey, hat: C.black, pack: C.wood, cuff: C.yellow, plume: C.yellow },
    guard: { coat: C.guard, legs: C.white, hat: C.black, pack: C.bay, cuff: C.red, plume: C.red, tall: true },
    footguard: { coat: C.allied, legs: C.grey, hat: C.dark, pack: C.black, cuff: C.blue, plume: C.white },
    civilian: { coat: C.wood, legs: C.woodDark, hat: C.dark, pack: C.wood, cuff: C.wood },
  };

  const font = {
    A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110", C: "01111100001000010000100001000001111",
    D: "11110100011000110001100011000111110", E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
    G: "01111100001000010011100011000101111", H: "10001100011000111111100011000110001", I: "11111001000010000100001000010011111",
    J: "00111000100001000010000101001001100", K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
    M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", O: "01110100011000110001100011000101110",
    P: "11110100011000111110100001000010000", R: "11110100011000111110101001001010001", S: "01111100001000001110000010000111110",
    T: "11111001000010000100001000010000100", U: "10001100011000110001100011000101110", W: "10001100011000110101101011101110001",
    Y: "10001100010101000100001000010000100", 1: "00100011000010000100001000010001110", 5: "11111100001111000001000011000101110",
    8: "01110100011000101110100011000101110", ".": "00000000000000000000000000110001100",
  };
  const glyph = letter => (font[letter] ?? "0".repeat(35)).match(/.{5}/g);

  // ---------- the battlefield ----------
  // South (+z) is the French ridge, north (-z) is Mont-Saint-Jean. East (+x) is where the Prussians come from.
  const crest = -10;
  const smoothNoise = (x, z) => Math.sin(x * .31) * .14 + Math.sin(z * .43 + x * .17) * .12;
  function height(x, z) {
    const north = z > crest ? 3.6 * Math.exp(-((z - crest) ** 2) / 34) : 1.1 + 2.5 * Math.exp(-((z - crest) ** 2) / 13);
    const south = 2.7 * Math.exp(-((z - 15) ** 2) / 34);
    const lane = Math.abs(z - crest) < .8 ? -.75 : 0;
    return Math.max(.2, Math.round((north + south + lane + smoothNoise(x, z)) * 4) / 4);
  }
  const ground = (x, z) => height(Math.floor(x) + .5, Math.floor(z) + .5);
  function fieldColor(x, z, wet = .25) {
    const patch = hash(Math.floor((x + z * .18) / 7), Math.floor((z - x * .12) / 5));
    const base = Math.abs(z - crest) < .8 ? C.soil : patch < .32 ? C.rye : patch < .56 ? C.wheat : patch < .72 ? C.plough : C.grass;
    const road = Math.abs(x - .5 - Math.sin(z * .12) * .8) < .9;
    return shade(mix3(road ? C.cream : base, C.mudWet, wet * (road ? .45 : .3 + hash(x, z) * .5)), .9 + hash(x * 1.7, z) * .18);
  }
  function terrain(brush, { x0 = -34, x1 = 34, z0 = -26, z1 = 24, base = -2.5, wet = .25, heightAt = height, colorAt = fieldColor, soil = true } = {}) {
    brush.at(0, 0, 0);
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const top = heightAt(x + .5, z + .5), color = colorAt(x + .5, z + .5, wet);
      brush.box(x + .5, top - .2, z + .5, 1, .4, 1, color);
      if (soil) brush.box(x + .5, (top - .4 + base) / 2, z + .5, 1, top - .4 - base, 1, hash(z, x) < .5 ? C.soil : C.soilDark);
    }
  }
  const places = {
    hougoumont: [-15, 1], haieSainte: [1.8, -3.4], papelotte: [18, -4], plancenoit: [18, 17], belleAlliance: [2.6, 14], wood: [27, 8],
  };
  /** La Haye Sainte: a walled farm beside the road. */
  function farm(brush, x, y, z) {
    brush.house(x, y, z, Math.PI / 2, { w: 2.6, h: 1.2, d: 1.5, wall: C.plaster, roof: C.brick });
    brush.at(x, y, z).box(1.5, .35, 1.2, .25, .7, 3, C.plaster).box(.2, .35, 2.7, 2.6, .7, .25, C.plaster);
  }
  function landmarks(brush, { sainte = true, alliance = true, only } = {}) {
    const g = (x, z) => ground(x, z);
    const [hx, hz] = places.hougoumont;
    brush.house(hx, g(hx, hz), hz, 0, { w: 3.4, h: 1.5, d: 1.8, wall: C.brick });
    brush.house(hx - 2.3, g(hx - 2, hz + 1), hz + 1.6, Math.PI / 2, { w: 3, h: 1.1, d: 1.4, wall: C.plaster });
    brush.at(hx, g(hx, hz), hz).box(0, .4, 3.6, 6.4, .8, .3, C.brick).box(3.2, .4, 1.6, .3, .8, 4.2, C.brick).box(-3.3, .4, 1.6, .3, .8, 4.2, C.brick);
    for (let i = 0; i < 9; i++) { const x = hx - 3 + i % 4 * 2, z = hz + 5 + Math.floor(i / 4) * 1.7; brush.tree(x, g(x, z), z, .85, i); }
    if (only === "west") return;
    if (sainte) farm(brush, places.haieSainte[0], g(...places.haieSainte), places.haieSainte[1]);
    const [px, pz] = places.papelotte;
    brush.house(px, g(px, pz), pz, .3, { w: 2.4, h: 1.2, d: 1.5, wall: C.brick, roof: C.thatch });
    if (alliance) {
      const [bx, bz] = places.belleAlliance;
      brush.house(bx, g(bx, bz), bz, 0, { w: 2.2, h: 1, d: 1.3 });
    }
    const [vx, vz] = places.plancenoit;
    for (const [dx, dz, r] of [[0, 0, 0], [3, 1.6, .4], [-2.6, 2, 1.2], [1.4, 4, .2], [-3.4, -1.6, .8]])
      brush.house(vx + dx, g(vx + dx, vz + dz), vz + dz, r, { w: 1.8, h: .9, d: 1.2, roof: C.thatch });
    brush.at(vx + .6, g(vx, vz - 3), vz - 3).box(0, 1, 0, 1, 2, 1, C.stone).box(0, 2.4, 0, .8, .8, .8, C.roofDark).box(0, 3, 0, .4, .6, .4, C.roofDark);
    const [wx, wz] = places.wood;
    for (let i = 0; i < 26; i++) { const x = wx + hash(i, 1) * 6 - 1, z = wz - 9 + hash(i, 2) * 19; brush.tree(x, g(x, z), z, .9 + hash(i, 3) * .5, i); }
  }

  /** Positions of a block of men, centred on x, z. */
  function* block(x, z, cols, rows, dx = .5, dz = .5, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const a = (i - (cols - 1) / 2) * dx, b = ((rows - 1) / 2 - r) * dz;
      yield [x + c * a + s * b, z + c * b - s * a, r, i];
    }
  }
  /** A hollow square, two ranks deep, every man facing out. */
  function* square(x, z, side = 7, gap = .48) {
    const half = (side - 1) / 2;
    for (let face = 0; face < 4; face++) for (let rank = 0; rank < 2; rank++) for (let i = 0; i < side - 1; i++) {
      const a = (i - half + .5) * gap, out = (half + .5 - rank * .85) * gap, yaw = face * Math.PI / 2;
      yield [x + Math.cos(yaw) * a + Math.sin(yaw) * out, z + Math.cos(yaw) * out - Math.sin(yaw) * a, yaw, rank];
    }
  }

  function rain(brush, t, { cx = 0, cz = 0, y = 0, amount = 1, count = 420, size = 34, top = 15 } = {}) {
    brush.at(0, 0, 0);
    for (let i = 0; i < count * amount; i++) {
      const fall = (hash(i, 3) + t * (1.1 + hash(i, 4) * .5)) % 1;
      brush.box(cx + (hash(i, 1) - .5) * size + fall, y + top * (1 - fall), cz + (hash(i, 2) - .5) * size, .035, .55, .035, C.steel);
    }
  }

  return { rgb, C, programs, lights, clamp, mix, mix3, smooth, span, hash, shade, Brush, armies, glyph, crest, height, ground, terrain,
    fieldColor, places, landmarks, farm, block, square, rain };
})();
