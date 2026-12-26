import assert from "node:assert/strict";
import { test } from "node:test";
import page from "./plot.js";
import plot from "./viz-plot.js";
import sim from "./sim.js";

test("CSS heights and SVG coordinates share tick values and reference geometry", () => {
  const css = page.linear([0, 16], [0, 100]);
  const svg = plot.linear([0, 16], [360, 40]);
  assert.deepEqual(css.reference(5.5), { value: 5.5, position: 34.375 });
  assert.equal(svg.position(5.5), 250);
  assert.deepEqual(svg.ticks(4), css.ticks(4).map(({ value, position }) =>
    ({ value, position: 360 - position * 3.2 })));
});

test("ticks follow domain order, include both endpoints and do not clamp references", () => {
  const scale = page.linear([3, -1]);
  assert.deepEqual(scale.ticks(2), [
    { value: 3, position: 0 }, { value: 1, position: 0.5 }, { value: -1, position: 1 },
  ]);
  assert.equal(scale.position(-2), 1.25);
});

test("invalid scales, positions and tick counts fail before rendering", () => {
  for (const domain of [[1, 1], [0], [0, Infinity], [0, "2"]]) {
    assert.throws(() => page.linear(domain), /domain/);
  }
  assert.throws(() => page.linear([1, 2], [NaN, 0]), /range/);
  const scale = page.linear([0, 1]);
  assert.throws(() => scale.reference(null), /finite/);
  for (const count of [0, 1.5, 1001]) assert.throws(() => scale.ticks(count), /intervals/);
});

const close = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) < tolerance, `${a} differs from ${b}`);

test("declarative scales return cloneable positions, inverses and keyed axes, not closures", () => {
  const x = { kind: "log", domain: [1, 100], range: [0, 200] };
  const y = { kind: "symlog", domain: [-10, 10], range: [100, 0] };
  const result = plot.scale({ ...x, values: [10], invert: [100], axis: { at: 50 } });
  assert.deepEqual(structuredClone(result), result);
  assert.deepEqual(result.positions, [100]);
  assert.deepEqual(result.inverted, [10]);
  assert.deepEqual(result.marks.filter(m => m.kind === "text").map(m => m.text), ["1", "10", "100"]);
  assert.deepEqual(plot.coordinates({ kind: "cartesian", x, y }, [[10, 0]]), [[100, 50]]);
  assert.deepEqual(plot.coordinates({ kind: "cartesian", x, y }, [[100, 50]], true), [[10, 0]]);
  assert.deepEqual(plot.coordinates({ kind: "polar", origin: [1,2] }, [[2,0]]), [[3,2]]);
  const bands = plot.scale({ kind: "band", domain: ["b", "a"], range: [0, 90], values: ["a"] });
  assert.equal(bands.positions[0], 45);
  assert.equal(bands.ticks[1].position, 45 + bands.bandwidth / 2);
  assert.deepEqual(plot.scale({ kind: "diverging", domain: [-1,0,1], values: [0] }).positions, ["#f7f7f7"]);
  assert.throws(() => plot.scale({ kind: "sequential", domain: [0,1], axis: {} }), /axis/);
  assert.throws(() => plot.scale({ kind: "ordinal", domain: ["a"], range: [2], invert: [2] }), /inverted/);
  assert.throws(() => plot.scale({ kind: "constructor" }), /continuous/);
});

test("continuous projections round-trip seeded points, reverse ranges and automatic ticks", () => {
  const random = sim.statistics.stream(91, "scale");
  for (const scale of [plot.linear([-3, 9], [400, -50]), plot.power([3, -2], [0, 100], 1.5),
    plot.symlog([-100, 100], [0, 1], .2), plot.log([1, 1000], [800, 25])]) {
    const [a, b] = scale.domain;
    for (let i = 0; i < 100; i++) {
      const x = a + random() * (b - a);
      close(scale.invert(scale.position(x)), x);
    }
    for (const tick of scale.ticks()) close(scale.position(tick.value), tick.position);
  }
  assert.deepEqual(plot.log([1, 1000]).ticks().map(t => t.value), [1, 10, 100, 1000]);
  assert.deepEqual(plot.linear([9, -1]).ticks().map(t => t.value), [8, 6, 4, 2, 0]);
  assert.deepEqual(plot.domain([2.5, 3.8], { zero: true, nice: true }), [0, 4]);
  assert.equal(plot.linear(plot.domain([7, 7])).position(7), .5);
  const day = plot.temporal([new Date("2024-02-29T00:00Z"), Date.UTC(2024, 2, 1)]);
  assert.equal(day.position(new Date("2024-02-29T12:00Z")), .5);
  assert.equal(day.ticks()[2].value, Date.UTC(2024, 1, 29, 12));
  assert.throws(() => plot.log([0, 1]));
  assert.throws(() => plot.symlog([0, 1], [1, 1], 0));
  assert.throws(() => plot.temporal([new Date(NaN), 0]));
  assert.throws(() => plot.linear([0, 1], [1, 1]).invert(1));
});

test("ordered categories, bands, point axes and color ramps use the declared domain", () => {
  const bands = plot.band(["first", "second"], [100, 0], .2);
  close(bands.position("first") + bands.bandwidth, 100);
  assert.equal(bands.position("second"), 0);
  const labels = plot.axis(bands, { at: 20 }).filter(m => m.kind === "text");
  close(labels[1].x, bands.bandwidth / 2);
  assert.equal(plot.point(["only"], [10, 20]).position("only"), 15);
  assert.equal(plot.ordinal(["a", "b"], [1]).position("b"), 1);
  assert.throws(() => bands.position("unreported"));
  assert.throws(() => plot.band(["a", "a"]));
  assert.throws(() => plot.categorical(["a", "b"], ["red"]));
  assert.equal(plot.sequential([0, 2], ["#000000", "#ffffff"]).position(1), "#808080");
  const colors = plot.diverging([-2, 0, 8], ["#ff0000", "#ffffff", "#0000ff"]);
  assert.equal(colors.position(0), "#ffffff");
  assert.equal(colors.position(10), "#0000ff");
  assert.equal(colors.position(-1), "#ff8080");
});

test("automatic axes retain distinct in-domain ticks down to floating-point resolution", () => {
  assert.deepEqual(plot.linear([0, .3]).ticks().map(t => t.value), [0, .1, .2, .3]);
  for (const scale of [plot.linear([1, 1.000000000001]), plot.log([1, 1 + Number.EPSILON]),
    plot.linear([1e15, 1e15 + .125]), plot.temporal([.2, .8]), plot.linear([0, Number.MIN_VALUE])]) {
    const ticks = scale.ticks(), labels = plot.axis(scale).filter(mark => mark.kind === "text");
    assert.ok(ticks.length >= 2 && ticks.every(t => t.position >= 0 && t.position <= 1));
    assert.equal(new Set(labels.map(m => m.id)).size, ticks.length);
    assert.equal(new Set(labels.map(m => m.text)).size, ticks.length);
  }
});

test("binning conserves endpoints, ECDF combines ties, quantiles agree with Sim and density integrates to one", () => {
  const sample = [4, 0, 1, 2, 1, 1];
  assert.deepEqual(plot.bin(sample, 4).map(b => b.count), [1, 3, 1, 1]);
  assert.deepEqual(plot.ecdf(sample).map(d => d.probability), [1/6, 4/6, 5/6, 1]);
  for (const p of [0, .1, .5, .9, 1]) assert.equal(plot.quantile(sample, p), sim.statistics.quantile(sample.toSorted(), p));
  assert.equal(plot.quantile([4, 8], .5, "linear"), 6);
  const density = plot.kde(sample, Array.from({ length: 1401 }, (_, i) => i / 100 - 5), .5);
  close(density.reduce((sum, p) => sum + p.density, 0) * .01, 1);
  assert.throws(() => plot.bin(sample, 2, [1, 3]));
  assert.throws(() => plot.quantile([], .5));
  assert.throws(() => plot.kde([0], [1], 0));
  assert.throws(() => plot.ecdf([1, Number.NaN]));
});

test("stack signs, facet order, label collisions and coordinates are explicit", () => {
  const rows = [{ id: "a", x: 2, y: -4, z: 3 }, { id: "__proto__", x: -3, y: -2, z: 1 }];
  const layers = plot.stack(rows, ["x", "y", "z"]);
  assert.deepEqual(layers.map(a => a.map(s => s.end)), [[2,-4,5],[-3,-5,1]]);
  const panels = plot.facet(rows, "id", { width: 100, height: 100, columns: 2, gap: 10 });
  assert.deepEqual(panels.map(p => [p.key, p.x, p.width]), [["a",0,45],["__proto__",55,45]]);
  const labels = plot.placeLabels(["a","b","c","d","e"].map(id => ({ id, x: 25, y: 25, width: 10, height: 10 })),
    { width: 50, height: 50, gap: 6 });
  assert.deepEqual(labels.hidden, ["e"]);
  for (const a of labels.placed) for (const b of labels.placed) {
    if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 10 || Math.abs(a.y - b.y) >= 10);
  }
  for (const frame of [plot.cartesian(plot.linear([0, 4]), plot.linear([-1, 4], [100, 0])), plot.polar([10, 20])]) {
    const [a, b] = frame.invert(frame.project([3, Math.PI/3]));
    close(a, 3); close(b, Math.PI/3);
  }
});

test("distribution recipes return stable, bounded JSON; beeswarm preserves exact x without overlap", () => {
  const data = [2, 4, 4, 4.02, 4, 8, 4, 6, 2, 2].map((value, x) => ({
    id: `trial:${x}`, group: x % 2, value, x, low: value - 1, high: value + 1,
  }));
  for (const view of ["histogram", "violin", "beeswarm", "ridgeline", "uncertainty", "small-multiples", "ecdf"]) {
    const scene = plot.layout({ view, data });
    assert.deepEqual(JSON.parse(JSON.stringify(scene)), plot.layout({ view, data }));
    assert.equal(new Set(scene.marks.map(m => m.id)).size, scene.marks.length);
    for (const { points = [] } of scene.marks) for (const [x, y] of points)
      assert.ok(x >= 0 && x <= scene.width && y >= 0 && y <= scene.height);
  }
  const dots = rows => plot.layout({ view: "beeswarm", data: rows }).marks.filter(m => m.kind === "circle");
  assert.deepEqual(dots(data), dots(data.toReversed()));
  const points = dots(data);
  for (const a of points) for (const b of points) if (a !== b)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 1e-8);
  assert.throws(() => plot.layout({ view: "beeswarm", data, height: 100, radius: 18 }), /crowded/);
  assert.throws(() => plot.layout({ view: "uncertainty", data: [{ ...data[0], high: 0 }, data[1]] }), /low/);
  assert.throws(() => plot.layout({ view: "uncertainty", data, domain: [2, 8] }), /uncertainty bounds/);
  const pinned = plot.layout({ view: "uncertainty", data, domain: [0, 100] });
  assert.ok(pinned.marks.find(m => m.id === "bounds").points.every(([,y]) => y > 330));
});
