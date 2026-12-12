// Mesh building blocks: a growable interleaved vertex buffer and boxes, gables, pyramids and wireframes.
"use strict";

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Growable interleaved vertex buffer: position 3, normal 3, rgba 4, glow 1, born 1.
const STRIDE = 12;
function buffer() {
  let data = new Float32Array(STRIDE * 4096), n = 0;
  return {
    reset() { n = 0; },
    get count() { return n / STRIDE; },
    view() { return data.subarray(0, n); },
    v(x, y, z, nx, ny, nz, c, born) {
      if (n + STRIDE > data.length) { const d = new Float32Array(data.length * 2); d.set(data); data = d; }
      data[n++] = x; data[n++] = y; data[n++] = z; data[n++] = nx; data[n++] = ny; data[n++] = nz;
      data[n++] = c[0]; data[n++] = c[1]; data[n++] = c[2]; data[n++] = c[3] ?? 1; data[n++] = c[4] ?? 0; data[n++] = born;
    },
  };
}
function tri(g, a, b, c, col, born, center) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  if (center) { const m = [(a[0] + b[0] + c[0]) / 3 - center[0], (a[1] + b[1] + c[1]) / 3 - center[1], (a[2] + b[2] + c[2]) / 3 - center[2]]; if (dot(n, m) < 0) n = n.map(v => -v); }
  else if (n[1] < 0) n = n.map(v => -v);
  for (const p of [a, b, c]) g.v(p[0], p[1], p[2], n[0], n[1], n[2], col, born);
}
const quad = (g, a, b, c, d, col, born, center) => { tri(g, a, b, c, col, born, center); tri(g, a, c, d, col, born, center); };
function box(g, x0, y0, z0, x1, y1, z1, col, born, top = col) {
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  quad(g, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], top, born, c);
  quad(g, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, born, c);
  quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, born, c);
  quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, born, c);
  quad(g, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, born, c);
}
const flat = (g, x0, z0, x1, z1, y, col, born) => quad(g, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, born);
function gable(g, x0, z0, x1, z1, y0, y1, col, born) {
  const zm = (z0 + z1) / 2, c = [(x0 + x1) / 2, y0, zm];
  quad(g, [x0, y0, z0], [x1, y0, z0], [x1, y1, zm], [x0, y1, zm], col, born, c);
  quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm], col, born, c);
  tri(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, zm], col, born, c);
  tri(g, [x1, y0, z0], [x1, y0, z1], [x1, y1, zm], col, born, c);
}
function pyramid(g, x, z, r, y0, y1, col, born) {
  const c = [x, y0, z], top = [x, y1, z], p = [[x - r, y0, z - r], [x + r, y0, z - r], [x + r, y0, z + r], [x - r, y0, z + r]];
  for (let i = 0; i < 4; i++) tri(g, p[i], p[(i + 1) % 4], top, col, born, c);
}
function edges(g, x0, y0, z0, x1, y1, z1, col, born) {
  const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
    for (const y of [y0, (y0 + y1) / 2, y1]) { g.v(ax, y, az, 0, 1, 0, col, born); g.v(bx, y, bz, 0, 1, 0, col, born); }
    g.v(ax, y0, az, 0, 1, 0, col, born); g.v(ax, y1, az, 0, 1, 0, col, born);
  }
}

module.exports = { STRIDE, buffer, tri, quad, box, flat, gable, pyramid, edges, dot };
