"use strict";

const { architectureOf } = require("../architecture.js");
const { hash } = require("../util.js");
const { box, gable, pyramid } = require("./mesh.js");
const { mix } = require("./style.js");

// Local coordinates fit a unit-height lot. The same complete silhouettes fit standalone sites or stack platforms.
const PREFABS = {
  house(b, g, p, wall, roof, glass) {
    b(-0.3, 0, -0.26, 0.3, 0.58, 0.26, wall);
    g(-0.35, -0.31, 0.35, 0.31, 0.58, 0.94, roof);
    b(0.17, 0.62, -0.13, 0.24, 1, -0.05, wall);
    for (const x of [-0.21, 0.12]) b(x, 0.22, 0.261, x + 0.09, 0.42, 0.27, glass);
    b(-0.05, 0, 0.261, 0.05, 0.34, 0.275, roof);
    b(-0.32, 0.07, 0.27, 0.32, 0.11, 0.36, roof);
  },
  "high-rise"(b, g, p, wall, roof, glass) {
    for (let i = 0; i < 3; i++) {
      const r = 0.34 - i * 0.065, y = i * 0.3;
      b(-r, y, -r, r, y + 0.3, r, wall);
      b(-r - 0.015, y + 0.28, -r - 0.015, r + 0.015, y + 0.3, r + 0.015, roof);
      for (const h of [0.07, 0.18]) {
        b(-r + 0.04, y + h, r, r - 0.04, y + h + 0.04, r + 0.008, glass);
        b(r, y + h, -r + 0.04, r + 0.008, y + h + 0.04, r - 0.04, glass);
        b(-r + 0.04, y + h, -r - 0.008, r - 0.04, y + h + 0.04, -r, glass);
        b(-r - 0.008, y + h, -r + 0.04, -r, y + h + 0.04, r - 0.04, glass);
      }
    }
    b(-0.018, 0.9, -0.018, 0.018, 1, 0.018, roof);
  },
  stadium(b, g, p, wall, roof, glass) {
    b(-0.27, 0, -0.19, 0.27, 0.08, 0.19, glass);
    for (let i = 0; i < 3; i++) {
      const x = 0.28 + i * 0.045, z = 0.2 + i * 0.045, y = 0.12 + i * 0.16;
      b(-x, 0, -z - 0.04, x, y, -z, wall);
      b(-x, 0, z, x, y, z + 0.04, wall);
      b(-x - 0.04, 0, -z, -x, y, z, roof);
      b(x, 0, -z, x + 0.04, y, z, roof);
    }
    for (const x of [-0.34, 0.34]) for (const z of [-0.26, 0.26]) {
      b(x - 0.012, 0.44, z - 0.012, x + 0.012, 0.91, z + 0.012, roof);
      b(x - 0.055, 0.91, z - 0.025, x + 0.055, 1, z + 0.025, glass);
    }
  },
  pyramid(b, g, p, wall, roof) {
    for (let i = 0; i < 5; i++) {
      const r = 0.38 - i * 0.065;
      b(-r, i * 0.16, -r, r, (i + 1) * 0.16, r, i % 2 ? roof : wall);
    }
    p(0, 0, 0.065, 0.8, 1, roof);
  },
  pagoda(b, g, p, wall, roof, glass) {
    for (let i = 0; i < 3; i++) {
      const r = 0.25 - i * 0.05, y = i * 0.29;
      b(-r, y, -r, r, y + 0.18, r, wall);
      b(-r * 0.55, y + 0.04, r, r * 0.55, y + 0.13, r + 0.01, glass);
      p(0, 0, r + 0.12, y + 0.18, y + 0.37, roof);
    }
    b(-0.015, 0.87, -0.015, 0.015, 1, 0.015, roof);
  },
  clock(b, g, p, wall, roof, glass) {
    b(-0.29, 0, -0.29, 0.29, 0.12, 0.29, roof);
    b(-0.18, 0.12, -0.18, 0.18, 0.7, 0.18, wall);
    b(-0.23, 0.66, -0.23, 0.23, 0.84, 0.23, roof);
    for (const z of [-0.241, 0.231]) {
      b(-0.1, 0.68, z, 0.1, 0.82, z + 0.01, glass);
      b(-0.008, 0.735, z - 0.002, 0.008, 0.8, z + 0.012, roof);
      b(-0.008, 0.735, z - 0.002, 0.065, 0.75, z + 0.012, roof);
    }
    p(0, 0, 0.26, 0.84, 1, roof);
  },
  arch(b, g, p, wall, roof) {
    for (const x of [-0.34, 0.16]) {
      b(x, 0, -0.22, x + 0.18, 0.72, 0.22, wall);
      b(x - 0.03, 0, -0.25, x + 0.21, 0.12, 0.25, roof);
    }
    b(-0.34, 0.66, -0.22, 0.34, 0.87, 0.22, wall);
    b(-0.38, 0.87, -0.26, 0.38, 1, 0.26, roof);
    b(-0.11, 0.73, 0.22, 0.11, 0.81, 0.23, roof);
  },
};

function architecture(ctx, e, lot, y0, y1, t0) {
  const { T, c } = ctx, seed = hash(`${e.id}:finish`), scale = 0.88 + seed * 0.1, height = y1 - y0;
  const turn = Math.floor(hash(`${e.id}:orientation`) * 4), sin = [0, 1, 0, -1][turn], cos = [1, 0, -1, 0][turn];
  const wall = mix(e.health == null || e.health >= 75 ? T.building : mix(T.building, T.fail, (75 - e.health) / 125), T.info, seed * 0.24);
  const roof = mix(T.roof, T.accent, seed * 0.4), lit = e.state === "merged" && (e.health == null || e.health >= 50);
  const cols = [c(wall), c(lit ? mix(roof, T.done, 0.3) : roof), c(lit ? mix(T.done, T.fg, 0.4) : mix(wall, T.bg, 0.55), 1, lit ? 0.8 : 0)];
  const triangle = [];
  const sink = {
    v(x, y, z, nx, ny, nz, col, born) {
      const normal = [nx / scale, ny / height, nz / scale], length = Math.hypot(...normal) || 1;
      const args = [lot.x + (x * cos - z * sin) * scale, y0 + y * height, lot.z + (x * sin + z * cos) * scale,
        (normal[0] * cos - normal[2] * sin) / length, normal[1] / length, (normal[0] * sin + normal[2] * cos) / length, col, born];
      if (e.state !== "draft") { ctx.solid.v(...args); return; }
      triangle.push(args);
      if (triangle.length === 3) {
        for (let i = 0; i < 3; i++) { ctx.lines.v(...triangle[i]); ctx.lines.v(...triangle[(i + 1) % 3]); }
        triangle.length = 0;
      }
    },
  };
  PREFABS[architectureOf(e).id](
    (...args) => box(sink, ...args, t0),
    (...args) => gable(sink, ...args, t0),
    (...args) => pyramid(sink, ...args, t0),
    ...(e.state === "draft" ? cols.map(() => c(mix(T.line, T.fg, 0.4))) : cols));
}

module.exports = { architecture, PREFABS };
