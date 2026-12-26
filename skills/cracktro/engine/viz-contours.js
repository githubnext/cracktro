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
      const a = values[y][x] - level, b = values[y][x + 1] - level;
      const c = values[y + 1][x + 1] - level, d = values[y + 1][x] - level;
      if (Math.max(a, b, c, d) < 0) continue;
      if (!filled && Math.min(a, b, c, d) >= 0) continue;
      const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      const inside = [a >= 0, b >= 0, c >= 0, d >= 0];
      const edges = [
        inside[0] !== inside[1] && [x + fraction(a, b), y],
        inside[1] !== inside[2] && [x + 1, y + fraction(b, c)],
        inside[2] !== inside[3] && [x + fraction(d, c), y + 1],
        inside[3] !== inside[0] && [x, y + fraction(a, d)],
      ];
      const cuts = edges.filter(Boolean);
      if (cuts.length === 4) {
        // Asymptotic decider: the bilinear saddle, not the mean of the corners.
        const s = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
        const q = (a / s) * (c / s) - (b / s) * (d / s);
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
    return result;
  }

  const api = {
    segments: (values, level) => march(values, level, false),
    fill: (values, level) => march(values, level, true),
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.CracktroContours = api;
})();
