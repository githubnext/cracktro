// Marching squares shared by field, phase, implicit and decision plots.
(() => {
  "use strict";

  function march(values, level, filled) {
    const width = values?.[0]?.length;
    if (!Number.isFinite(level) || !Array.isArray(values) || values.length < 2 || !(width >= 2)
        || width * values.length > 1_000_000) throw new RangeError("Expected a finite level and a 2x2 or larger grid of at most 1M samples");
    for (const row of values) {
      if (!Array.isArray(row) || row.length !== width) throw new RangeError("Expected a rectangular grid");
      for (const v of row) if (!Number.isFinite(v - level) || !Number.isFinite(v))
        throw new RangeError("Expected finite samples and level differences");
    }
    const result = [];
    const ridges = new Map();
    const same = (a, b) => a[0] === b[0] && a[1] === b[1];
    function polygon(points) {
      const ring = points.filter((p, i) => !same(p, points[(i + 1) % points.length]));
      if (ring.length >= 3) result.push(ring);
    }
    function line(a, b) {
      if (!same(a, b)) result.push([a, b]);
    }
    // Always interpolate from left/top, so adjacent cells share identical vertices.
    function fraction(a, b) {
      const scale = Math.max(Math.abs(a), Math.abs(b));
      return (a / scale) / (a / scale - b / scale);
    }
    for (let y = 0; y < values.length - 1; y++) for (let x = 0; x < width - 1; x++) {
      let a = values[y][x] - level, b = values[y][x + 1] - level;
      let c = values[y + 1][x + 1] - level, d = values[y + 1][x] - level;
      const low = Math.min(a, b, c, d), high = Math.max(a, b, c, d);
      if (high < 0 || (!filled && low > 0)) continue;
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      if (filled && low >= 0) { polygon(corners); continue; }
      if (high === 0 && (filled || low === 0)) continue;
      // A whole edge at the level factors out of the bilinear interpolant.
      // The opposite pair determines the sign throughout the open cell.
      const flat = [!a && !b, !b && !c, !c && !d, !d && !a];
      let ridge;
      if (flat.includes(true)) {
        if (!filled) for (let i = 0; i < 4; i++) if (flat[i]) {
          const p = corners[i], q = corners[(i + 1) % 4], axis = i % 2;
          const start = i < 2 ? p : q;
          const key = 2 * (start[1] * width + start[0]) + axis;
          if (!ridges.has(key)) ridges.set(key, { axis, points: [p, q] });
          ridge = ridges.get(key);
        }
        if (low >= 0 || high <= 0) continue;
        if (flat[0]) { a = d; b = c; }
        else if (flat[1]) { b = a; c = d; }
        else if (flat[2]) { d = a; c = b; }
        else { a = b; d = c; }
      }
      const inside = [a >= 0, b >= 0, c >= 0, d >= 0];
      const edges = [
        inside[0] !== inside[1] && [x + fraction(a, b), y],
        inside[1] !== inside[2] && [x + 1, y + fraction(b, c)],
        inside[2] !== inside[3] && [x + fraction(d, c), y + 1],
        inside[3] !== inside[0] && [x, y + fraction(a, d)],
      ];
      if (ridge) ridge.points.push(edges[flat.indexOf(true)]);
      const cuts = edges.filter(Boolean);
      if (cuts.length === 4) {
        // Asymptotic decider: the bilinear saddle, not the mean of the corners.
        const top = Math.max(Math.abs(a), Math.abs(b)), bottom = Math.max(Math.abs(c), Math.abs(d));
        const ac = (a / top) * (c / bottom), bd = (b / top) * (d / bottom);
        const q = Math.abs(ac - bd) <= 2 * Number.EPSILON * Math.max(ac, bd) ? 0 : ac - bd;
        const center = [edges[0][0], edges[3][1]];
        if (!filled) {
          if (q === 0) for (const p of cuts) line(p, center);
          else for (let i = q > 0 ? 0 : 1; i < 4; i += 2) line(edges[i], edges[(i + 1) % 4]);
          continue;
        }
        if (q === 0 || (q > 0) !== inside[0]) {
          for (let i = inside[0] ? 0 : 1; i < 4; i += 2)
            polygon([corners[i], edges[i], ...(q === 0 ? [center] : []), edges[(i + 3) % 4]]);
          continue;
        }
      }
      if (filled) {
        const ring = [];
        for (let i = 0; i < 4; i++) {
          if (inside[i]) ring.push(corners[i]);
          if (edges[i]) ring.push(edges[i]);
        }
        polygon(ring);
      } else if (cuts.length) line(...cuts);
    }
    // Neighbours may each contribute a different junction to the same edge.
    for (const { axis, points } of ridges.values()) {
      points.sort((p, q) => p[axis] - q[axis]);
      for (let i = 1; i < points.length; i++) line(points[i - 1], points[i]);
    }
    return result;
  }

  const api = {
    segments: (values, level) => march(values, level, false),
    fill: (values, level) => march(values, level, true),
    // Node, edge and cell addresses stay fixed as a crossing moves within one edge.
    address: point => point.map(v => Math.floor(v) + Math.ceil(v)),
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else vizModules.contours = api;
})();
