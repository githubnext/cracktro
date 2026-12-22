import assert from "node:assert/strict";
import { test } from "node:test";
import BG from "../engine/brand-grid.js";
import upstream from "./simple-icons-index.js";
import registry from "./registry.js";

// Synthetic, labelled demonstration brands: fictional names, never customers.
const deck = (n, opts = {}) => {
  const local = BG.synthetic(n, { seed: opts.seed ?? 7 });
  const cat = BG.catalog({ upstream, local, registry });
  const o = { ...opts };
  const resolved = BG.resolve(local.map(b => b.id), cat, o);
  return { local, cat, o, resolved, p: BG.plan(resolved.brands, o) };
};

test("the plan is deterministic for a given seed", () => {
  const a = deck(64).p, b = deck(64).p;
  for (const t of [0.5, 3, 9.25, a.marks.E, a.marks.F + 0.4]) assert.deepEqual(BG.sample(a, t), BG.sample(b, t));
});

test("user priority keeps ranked brands at the centre while only perimeter slots turn over", () => {
  const { local, cat } = deck(42);
  const ids = local.map(b => b.id);
  const featured = [ids[40], ids[5], ids[41]];
  const scores = new Map(featured.map((id, i) => [id, i === 0 ? 10 : 4]));
  const resolved = BG.resolve(ids.map(id => scores.has(id) ? { id, priority: scores.get(id) } : id), cat);
  for (const { id, priority } of resolved.brands) assert.equal(priority, scores.get(id) ?? 0);
  const p = BG.plan(resolved.brands, { maxVisible: 24, final: "prominent" });
  const cells = p.steps.find(st => st.phase === "C").items;
  assert.deepEqual([...cells].sort((a, b) => a[1].to.cell.d - b[1].to.cell.d).slice(0, 3).map(([id]) => id), featured);
  const occupied = [...cells.values()].map(it => it.to.cell);
  assert.ok(occupied.some(c => occupied.some(o => o.row === c.row && o.col < c.col) && occupied.some(o => o.row === c.row && o.col > c.col)
    && occupied.some(o => o.col === c.col && o.row < c.row) && occupied.some(o => o.col === c.col && o.row > c.row)), "fixture has interior cells");
  const swapped = new Set();
  for (const st of p.steps.filter(st => st.phase === "D" || st.phase === "E")) {
    for (const id of featured) {
      assert.equal(st.items.get(id)?.kind, "stay");
      assert.deepEqual(st.items.get(id).to, cells.get(id).to);
    }
    for (const [id, it] of st.items) {
      if (it.kind !== "enter" && it.kind !== "exit") continue;
      const { row, col } = (it.to || it.from).cell;
      const across = occupied.filter(c => c.row === row).map(c => c.col);
      const down = occupied.filter(c => c.col === col).map(c => c.row);
      assert.ok(col === Math.min(...across) || col === Math.max(...across) || row === Math.min(...down) || row === Math.max(...down), `${id} swapped in an interior cell`);
      if (it.kind === "enter") swapped.add(id);
    }
  }
  assert.ok(ids.filter(id => !cells.has(id)).every(id => swapped.has(id)), "every overflow brand enters");
  assert.deepEqual(BG.validate(p, resolved).errors, []);
});

test("overflow reserves an edge slot for turnover unless only the centre can fit", () => {
  const { resolved } = deck(8);
  const brands = resolved.brands.map((b, i) => ({ ...b, priority: i + 1 }));
  const lead = brands.at(-1).id, runnerUp = brands.at(-2).id;
  const p = BG.plan(brands, { maxVisible: 3 });
  assert.ok(p.steps.filter(st => st.phase === "D").some(st => st.items.get(brands[0].id)?.kind === "enter"));
  assert.ok(p.steps.filter(st => st.phase === "D").every(st => st.items.get(lead)?.kind === "stay" && st.items.get(runnerUp)?.kind === "stay"));
  const solo = BG.plan(brands, { maxVisible: 1 });
  assert.deepEqual(BG.sample(solo, solo.marks.E).logos.map(l => l.id), [lead]);
  assert.ok(solo.notes.some(note => /7 brand\(s\) not shown: no unpinned perimeter slot/.test(note)));
});

test("invalid priority is rejected and zero keeps the existing choreography", () => {
  const { local, cat, p, resolved } = deck(12, { maxVisible: 8 });
  const id = local[0].id;
  for (const priority of [-1, Infinity, NaN, "2", null]) {
    const error = /BrandGrid: priority .* must be a finite non-negative number/;
    assert.throws(() => BG.resolve([{ id, priority }], cat), error);
    assert.throws(() => BG.plan([{ ...resolved.brands[0], priority }]), error);
  }
  const zero = BG.resolve(local.map(b => ({ id: b.id, priority: 0 })), cat);
  assert.deepEqual(BG.plan(zero.brands, { maxVisible: 8 }).steps, p.steps);
});

test("auto mode follows the thresholds; explicit modes override; unknown modes throw", () => {
  const cases = { 8: "spotlight", 16: "grid", 32: "reveal", 128: "mosaic", 512: "wall", 1024: "cohorts" };
  for (const [n, mode] of Object.entries(cases)) assert.equal(deck(+n).p.mode, mode, `n=${n}`);
  assert.equal(deck(16, { mode: "wall" }).p.mode, "wall");
  assert.throws(() => deck(16, { mode: "carousel" }), /mode/);
});

test("capacity comes from the brand constraints, not the brand count", () => {
  const loose = deck(64).p.capacity.capacity;
  const tight = deck(64, { minLogoHeight: 90 }).p.capacity.capacity;
  assert.ok(tight < loose, `${tight} < ${loose}`);
  const big = deck(256, { minLogoHeight: 90 }).p;
  assert.ok(big.visible <= big.capacity.capacity);
  assert.ok(big.maxPresent <= big.capacity.capacity * 2, "rotation never keeps more than the swapping pairs alive");
});

test("draft fallback width scales minimum height by resolved artwork aspect", () => {
  const local = [
    { id: "square", aspect: 1, src: "square.svg" },
    { id: "wide", aspect: 13, src: "wide.svg" },
    { id: "wider", aspect: 100, src: "wider.svg" },
  ];
  const cat = BG.catalog({ local });
  const ids = local.map(b => b.id);
  const options = { compliance: "draft", minLogoHeight: 12, fallback: { minWidth: 160 } };
  const resolved = BG.resolve(ids, cat, options);
  assert.equal(resolved.brands.length, 3);
  assert.ok(resolved.brands.every(b => b.draft));
  assert.deepEqual(resolved.brands.map(b => b.minH), [48, 160 / 13, 12]);
  const mixed = BG.resolve(ids.slice(0, 2), cat, options);
  const capacity = BG.capacity(mixed.brands, options);
  const old = BG.resolve(ids.slice(0, 2), cat, { compliance: "draft", minLogoHeight: 12 });
  assert.equal(old.brands[1].minH, 48);
  assert.ok(capacity.cols >= 8);
  assert.ok(capacity.cols > BG.capacity(old.brands, options).cols);
  assert.equal(BG.resolve(ids, cat, { ...options, compliance: "strict" }).brands.length, 0);
  for (const minWidth of [0, -1, Infinity, NaN, "160", null])
    assert.throws(() => BG.resolve(ids, cat, { ...options, fallback: { minWidth } }), /fallback\.minWidth/);

  const wall = Array.from({ length: 99 }, (_, i) => ({ id: `square-${i}`, aspect: 1, src: "square.svg" })).concat(local[1]);
  const wallResolved = BG.resolve(wall.map(b => b.id), BG.catalog({ local: wall }), options);
  const plan = BG.plan(wallResolved.brands, options);
  assert.ok(plan.capacity.cols >= 8);
  assert.ok(plan.visible > 20);
  assert.deepEqual(BG.validate(plan, wallResolved).errors, []);
});

test("reserve removes edge-touching cells before density and makes room for a single logo", () => {
  const { p, resolved } = deck(1, {
    stage: { width: 498, height: 498 },
    margin: 0,
    spacing: 0,
    minLogoHeight: 50,
    maxLogoHeight: 50,
    density: 0.6,
    reserve: { w: 166, h: 166 },
  });
  assert.deepEqual(p.frame.obstacles, [{ kind: "reserve", x: 166, y: 166, w: 166, h: 166 }]);
  assert.deepEqual(p.capacity.cell, { w: 83, h: 83 });
  assert.equal(p.capacity.capacity, Math.floor((36 - 16) * 0.6));
  assert.deepEqual(BG.validate(p, resolved).errors, []);

  const wide = deck(1, { margin: 0, maxLogoHeight: 45, reserve: { w: 700, h: 700 } }).p;
  const [logo] = BG.sample(wide, wide.marks.E).logos;
  assert.ok(logo.y + logo.h < 190 || logo.y > 890 || logo.x + logo.w < 610 || logo.x > 1310, "the grid expands until a cell clears the reserve");
});

test("every sampled frame of every reference size is compliant (entrance, rotation, exit)", () => {
  for (const n of [8, 16, 32, 64, 128, 256, 512, 1024]) {
    const { p, resolved } = deck(n);
    const v = BG.validate(p, resolved, { labelled: true });
    assert.deepEqual(v.errors, [], `n=${n}`);
    assert.match(v.scope, /human review/);
  }
});

test("logos never shrink below their minimum and keep their aspect ratio", () => {
  const { p } = deck(512, { minLogoHeight: 56 });
  for (let t = 0; t < p.duration; t += 0.37)
    for (const l of BG.sample(p, t).logos) {
      const b = p.byId.get(l.id);
      assert.ok(l.h >= b.minH - 0.01, `${l.id} ${l.h} < ${b.minH}`);
      assert.ok(Math.abs(l.w / l.h - b.aspect) < 1e-6);
    }
});

test("brands that forbid fading or movement are never faded or moved", () => {
  const { p } = deck(256);
  const still = [...p.byId.values()].filter(b => !b.allow.opacity || !b.allow.move);
  assert.ok(still.length > 0, "the synthetic set includes restricted transforms");
  const last = new Map();
  for (let t = 0; t < p.duration; t += 1 / 30)
    for (const l of BG.sample(p, t).logos) {
      const b = p.byId.get(l.id);
      if (!b.allow.opacity) assert.equal(l.opacity, 1, `${l.id} faded at ${t}`);
      const prev = last.get(l.id);
      if (!b.allow.move && prev && prev.t > t - 0.04) assert.ok(prev.x === l.x && prev.y === l.y && prev.h === l.h, `${l.id} moved at ${t}`);
      last.set(l.id, { t, x: l.x, y: l.y, h: l.h });
    }
});

test("no logo is shown twice at once and the throughput phase keeps the exposure time", () => {
  const { p, resolved } = deck(512);
  for (let t = 0; t < p.duration; t += 0.25) {
    const ids = BG.sample(p, t).logos.map(l => l.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.ok(p.marks.D != null, "512 brands reach throughput");
  const v = BG.validate(p, resolved, { labelled: true });
  assert.deepEqual(v.warnings.filter(w => /exposure/.test(w)), []);
});

test("overlap carries swaps between rotation groups without shortening exposure", () => {
  const options = { reserve: { w: 420, h: 170 }, timing: { rotateEvery: 0.2 } };
  const serial = deck(512, options).p;
  const { p, resolved } = deck(512, { ...options, timing: { ...options.timing, overlap: true } });
  assert.ok(p.marks.E - p.marks.D < (serial.marks.E - serial.marks.D) * 0.5);
  const report = BG.validate(p, resolved);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.ok(!p.notes.some(note => note.includes("not shown")));

  const steps = p.steps.filter(st => st.phase === "D");
  const first = steps.findIndex(st => [...st.items.values()].some(it => it.kind === "exit"));
  const a = steps[first],
    b = steps[first + 1];
  assert.ok(Math.abs(b.t0 - a.t0 - 0.2) < 1e-9);
  assert.ok(
    [...b.items].some(([id, it]) => it.kind === "exit" && a.items.get(id)?.kind === "stay"),
    "the next group starts before the previous one finishes"
  );
  for (const kind of ["enter", "exit"]) {
    const [id, old] = [...a.items].find(([, it]) => it.kind === kind && it.delay + it.dur > 0.2);
    const carried = b.items.get(id);
    assert.equal(carried?.kind, kind);
    assert.ok(Math.abs(b.t0 + carried.delay - a.t0 - old.delay) < 1e-9);
  }

  const fullAt = new Map();
  const cellOf = new Map();
  for (const st of steps) {
    for (const [id, it] of st.items) {
      cellOf.set(id, (it.to || it.from).cell);
      if (it.kind === "enter" && !fullAt.has(id)) fullAt.set(id, st.t0 + it.delay + it.dur);
      if (it.kind === "exit" && fullAt.has(id)) assert.ok(st.t0 + it.delay - fullAt.get(id) >= p.options.timing.exposureMin - 1e-6, id);
    }
  }
  for (let t = p.marks.D; t < p.marks.E; t += 1 / 120) {
    const cells = BG.sample(p, t).logos.map(l => cellOf.get(l.id));
    assert.equal(new Set(cells).size, cells.length, `two logos in one cell at ${t}`);
  }
  for (const logo of BG.sample(p, p.marks.E).logos) if (fullAt.has(logo.id)) assert.ok(p.marks.E - fullAt.get(logo.id) >= p.options.timing.exposureMin - 1e-6, logo.id);
});

test("overlap never starts a rotation after the throughput budget and still holds the current entrant", () => {
  const { p, resolved } = deck(3, { maxVisible: 1, timing: { throughput: 1, rotateEvery: 0.2, overlap: true } });
  const exits = p.steps.filter(st => st.phase === "D").flatMap(st => [...st.items.values()].filter(it => it.kind === "exit").map(it => st.t0 + it.delay));
  assert.ok(exits.length > 0 && exits.every(t => t < p.marks.D + 1), `rotations start at ${exits.join(", ")}`);
  assert.ok(
    p.notes.some(note => /1 brand\(s\) not shown within the 1s throughput budget/.test(note)),
    p.notes.join("; ")
  );
  assert.deepEqual(
    BG.validate(p, resolved).warnings.filter(w => /exposure/.test(w)),
    []
  );
  const entered = p.steps.filter(st => st.phase === "D").flatMap(st => [...st.items].filter(([, it]) => it.kind === "enter").map(([id, it]) => [id, st.t0 + it.delay + it.dur]));
  const [id, fullAt] = entered.at(-1);
  assert.ok(BG.sample(p, p.marks.E).logos.some(l => l.id === id) && p.marks.E - fullAt >= p.options.timing.exposureMin - 1e-6, id);
});

test("overlap rotation intervals keep a 0.05 s floor on long queues", () => {
  const run = rotateEvery => deck(1024, { mode: "wall", reserve: { w: 420, h: 170 }, timing: { rotateEvery, overlap: true } });
  const groupStarts = p => {
    const seen = new Set();
    const starts = [];
    for (const st of p.steps.filter(step => step.phase === "D")) {
      const before = seen.size;
      for (const [id, it] of st.items) if (it.kind === "exit") seen.add(id);
      if (seen.size > before) starts.push(st.t0);
    }
    return starts;
  };
  const floor = run(0.05).p;
  for (const rotateEvery of [0.2, 0.001]) {
    const { p, resolved } = run(rotateEvery);
    const starts = groupStarts(p);
    assert.ok(starts.length > 100, `${rotateEvery}: long queue rotates many groups`);
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= 0.05 - 1e-9, `${rotateEvery}: group ${i} starts ${starts[i] - starts[i - 1]}s after the previous one`);
    const report = BG.validate(p, resolved);
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.warnings, []);
    assert.ok(!p.notes.some(note => note.includes("not shown")));
    if (rotateEvery < 0.05) assert.equal(p.steps.length, floor.steps.length, "an explicit interval below the floor is clamped to it");
  }
});

test("logos only: frames carry no counter, the slide ends on an empty canvas", () => {
  for (const n of [16, 1024]) {
    const p = deck(n).p;
    assert.equal(BG.sample(p, p.marks.E + 1).counter, undefined);
    assert.equal(BG.sample(p, p.marks.end - 0.05).logos.length, 0);
  }
});

test("the centre counter reserves room and counts toward an independent total on the slide clock", () => {
  const counter = { total: 1543, label: "Fictional brands", approximate: true, duration: 2 };
  const { p, resolved } = deck(64, { counter, title: true });
  const { content, obstacles } = p.frame;
  assert.deepEqual(obstacles.find(ob => ob.kind === "reserve"), {
    kind: "reserve", x: content.x + (content.w - 480) / 2, y: content.y + (content.h - 240) / 2, w: 480, h: 240,
  });
  assert.ok(p.capacity.capacity < BG.capacity(resolved.brands, { title: true }).capacity);
  assert.deepEqual(BG.capacity(resolved.brands, { counter, title: true }), p.capacity);
  assert.deepEqual(BG.validate(p, resolved).errors, []);
  assert.deepEqual(BG.sample(p, 0).counter, { text: "1", label: counter.label, opacity: 1 });
  assert.equal(BG.sample(p, 1).counter.text, "250");
  assert.equal(BG.sample(p, 2).counter.text, "1000+");
  assert.equal(BG.sample(p, p.marks.E).counter.text, "1000+");
  assert.equal(BG.sample(p, (p.marks.F + p.marks.conclude) / 2).counter.opacity.toFixed(2), "0.50");
  assert.equal(BG.sample(p, p.marks.conclude).counter, undefined);
  assert.equal(BG.sample(p, 1).counter.text, "250", "backwards seeks restore the earlier count");

  const exact = deck(1, { counter: { total: 1543, label: "Brands", duration: 99 }, reserve: { w: 300, h: 100 } }).p;
  assert.equal(exact.frame.obstacles[0].w, 300);
  assert.equal(BG.sample(exact, exact.marks.E).counter.text, "1543", "the count settles by the final reveal");
  assert.throws(() => deck(1, { counter: { ...counter, total: -1 } }), /BrandGrid: counter/);
});

test("cohorts use fixed-slot carousel turnover, with no repositioning or unit squares", () => {
  const { p, resolved } = deck(600, { timing: { overlap: true, rotateEvery: 0.2 } });
  const rects = new Map();
  const shown = new Set();
  assert.equal(p.mode, "cohorts");
  assert.ok(p.steps.some(st => st.phase === "D" && [...st.items.values()].some(it => it.kind === "exit")));
  for (const st of p.steps) {
    for (const [id, it] of st.items) {
      assert.ok(["stay", "enter", "exit"].includes(it.kind));
      const rect = it.to || it.from;
      if (rects.has(id)) assert.deepEqual(rect, rects.get(id), id);
      else rects.set(id, rect);
      if (it.kind === "enter") shown.add(id);
    }
  }
  assert.equal(shown.size, p.count);
  assert.equal(BG.sample(p, p.marks.E).logos.length, p.visible);
  assert.deepEqual(BG.validate(p, resolved).errors, []);
});

test("strict compliance excludes every unresearched, unknown or restricted real brand", () => {
  const cat = BG.catalog({ upstream, registry });
  const ids = [...Object.keys(registry), "git", "github"];
  const r = BG.resolve(ids, cat, {});
  assert.equal(r.brands.length, 0);
  assert.ok(r.excluded.find(e => e.id === "github").reasons.some(x => /restricted/.test(x)));
  assert.ok(r.excluded.find(e => e.id === "git").reasons.some(x => /brand-guidelines-research/.test(x)));
  assert.ok(r.excluded.some(e => /duplicate/.test(e.reasons[0])));
  const draft = BG.resolve(ids, cat, { compliance: "draft" });
  assert.ok(draft.brands.every(b => b.draft && registry[b.id]?.status !== "restricted"));
});

test("internal compliance fades unknown brands without overriding explicit restrictions", () => {
  const local = ["unknown", "restricted-opacity", "blocked"].map(id => ({ id, aspect: 1, src: `${id}.svg` }));
  const variants = transforms => [{ id: "local", asset: { kind: "local" }, approved: "unknown", background: "unknown", transforms }];
  const cat = BG.catalog({ local, registry: {
    "restricted-opacity": { id: "restricted-opacity", status: "unknown", variants: variants({ opacity: "prohibited" }) },
    blocked: { id: "blocked", status: "restricted" },
  } });
  const ids = ["unknown", "restricted-opacity", "blocked", "missing"];
  const options = { compliance: "internal" };
  const resolved = BG.resolve(ids, cat, options);
  assert.deepEqual(resolved.brands.map(b => b.id), ids.slice(0, 2));
  assert.deepEqual(resolved.review.map(r => r.id), ids);
  assert.equal(resolved.brands[0].allow.opacity, true);
  assert.equal(resolved.brands[0].allow.move, false);
  assert.equal(resolved.brands[0].allow.scale, false);
  assert.equal(resolved.brands[1].allow.opacity, false);
  assert.equal(BG.resolve(ids, cat, { compliance: "draft" }).brands[0].allow.opacity, false);
  assert.equal(BG.resolve(ids, cat).brands.length, 0);
  assert.deepEqual(BG.resolve(["unknown", "unknown"], cat, options).review.map(r => r.id), ["unknown", "unknown"]);

  const p = BG.plan(resolved.brands, options);
  const report = BG.validate(p, resolved);
  assert.equal(report.compliance, "internal");
  assert.equal(report.notForPublicUse, true);
  assert.deepEqual(report.review.map(r => r.id), ids);
  assert.deepEqual(report.errors, []);
  const partial = { enter: false, exit: false };
  for (const step of p.steps) {
    const item = step.items.get("unknown");
    if (!item || !(item.kind in partial) || !item.dur) continue;
    const t = step.t0 + item.delay + item.dur / 2;
    if (t < step.t0 || t > step.t1) continue;
    const logo = BG.sample(p, t).logos.find(l => l.id === "unknown");
    if (logo && logo.opacity > 0 && logo.opacity < 1) partial[item.kind] = true;
  }
  assert.deepEqual(partial, { enter: true, exit: true });
  const positions = new Map();
  for (let t = 0; t < p.duration; t += 0.02) {
    for (const l of BG.sample(p, t).logos) {
      if (l.id !== "unknown" || l.opacity <= 0) continue;
      const rect = [l.x, l.y, l.w, l.h];
      if (positions.has(l.id)) assert.deepEqual(rect, positions.get(l.id));
      positions.set(l.id, rect);
    }
  }
  assert.ok(positions.has("unknown"));
  const draftReport = BG.validate(BG.plan([], { compliance: "draft" }));
  assert.equal(draftReport.compliance, "draft");
  assert.equal(draftReport.notForPublicUse, true);
  const strict = BG.validate(BG.plan([], {}));
  assert.equal(strict.compliance, "strict");
  assert.equal(strict.notForPublicUse, false);
});

test("draft excludes invisible glyph fills but keeps low-contrast visible glyphs", () => {
  const rows = [
    "faint|Faint|f001|F4F4F4|0|0|100|100|0||",
    "visible|Visible|f002|EEEEEE|0|0|100|100|0||",
    "approved|Approved|f003|000000|0|0|100|100|0||",
  ].join("\n");
  const glyph = { id: "glyph", asset: { kind: "simple-icons" }, approved: "verified", background: "verified",
    colors: { status: "verified", fills: ["#FFFFFF"] }, minSize: { status: "verified", heightPx: 40 },
    clearSpace: { status: "verified", ratio: 0.25 }, transforms: { status: "verified" } };
  const cat = BG.catalog({
    upstream: { ...upstream, rows: `${upstream.rows}\n${rows}` },
    local: [{ id: "artwork", aspect: 1, fill: "#FFFFFF", svg: '<svg viewBox="0 0 1 1"><path fill="#000" d="M0 0h1v1H0z"/></svg>' }],
    registry: { approved: { id: "approved", status: "verified", variants: [glyph] } },
  });
  const ids = ["si:sony", "si:unity", "si:faint", "si:visible", "si:approved", "local:artwork"];
  const draft = BG.resolve(ids, cat, { compliance: "draft" });
  assert.deepEqual(draft.brands.map(b => b.id), ["si:visible", "local:artwork"]);
  for (const id of ["si:sony", "si:unity", "si:faint", "si:approved"]) {
    assert.match(draft.excluded.find(e => e.id === id).reasons.join("; "), /contrast on white.*1\.1:1/);
  }
  assert.ok(draft.warnings.some(w => /si:visible:.*contrast on white/.test(w)));
  assert.deepEqual(BG.validate(BG.plan(draft.brands), draft).excluded, draft.excluded);

  const internal = BG.resolve(ids, cat, { compliance: "internal" });
  assert.deepEqual(internal.brands.map(b => b.id), ["si:visible", "local:artwork"]);
  for (const id of ["si:sony", "si:unity", "si:faint", "si:approved"]) {
    assert.match(internal.excluded.find(e => e.id === id).reasons.join("; "), /contrast on white.*1\.1:1/);
  }

  const strict = BG.resolve(["si:sony", "si:unity", "si:approved"], cat);
  assert.deepEqual(strict.brands.map(b => b.id), ["si:approved"]);
  assert.ok(strict.warnings.some(w => /si:approved: approved colour #FFFFFF/.test(w)));
  assert.ok(strict.excluded.every(e => e.reasons.some(r => /brand-guidelines-research/.test(r))));
});

test("local assets take precedence over upstream glyphs with the same id", () => {
  const cat = BG.catalog({ upstream, local: [{ id: "git", name: "Git (local)", aspect: 2, render: { kind: "img", src: "logos/git.svg" } }] });
  assert.equal(cat.get("git").source, "local");
  assert.equal(cat.get("si:git").source, "simple-icons");
  assert.equal(cat.search("git", 1)[0].id, "git");
});

test("@slow planning and validating 1,024 brands stays within an interactive budget", () => {
  const t0 = performance.now();
  const { p, resolved } = deck(1024);
  const v = BG.validate(p, resolved, { labelled: true });
  const ms = performance.now() - t0;
  assert.ok(ms < 2000, `${ms.toFixed(0)} ms`);
  assert.ok(v.stats.frames > 500);
});

test("reserve is off when omitted or null and rejects malformed sizes", () => {
  const base = deck(64).p;
  for (const reserve of [undefined, null]) {
    const { p } = deck(64, { reserve });
    assert.deepEqual(p.frame.obstacles, base.frame.obstacles);
    assert.equal(p.capacity.capacity, base.capacity.capacity);
  }
  const brands = deck(64).resolved.brands;
  for (const reserve of [{ w: "420", h: "170" }, { w: -5, h: 170 }, { w: 420 }, { w: 0, h: 170 }, { w: Infinity, h: 170 }, [420, 170], 420, "big", true]) {
    assert.throws(() => BG.plan(brands, { reserve }), /BrandGrid: reserve/, JSON.stringify(reserve));
    assert.throws(() => BG.capacity(brands, { reserve }), /BrandGrid: reserve/, JSON.stringify(reserve));
  }
});

test("theme() makes the solo row a fully white, gridless concept band", () => {
  const t = BG.theme();
  assert.equal(t.light, true);
  assert.deepEqual(t.base, [255, 255, 255]);
  assert.equal(t.grid[3], 0);
  assert.equal(t.glow, 0);
  assert.equal(t.pattern, "none");
});

// Step-to-step continuity: a logo visible when a step ends is in the next step (stay or exit), never
// silently dropped or re-entered, and only absent logos enter.
const assertContinuity = p => {
  let prev = new Set();
  for (const [s, st] of p.steps.entries()) {
    for (const id of prev) {
      const it = st.items.get(id);
      assert.ok(it, `step ${s} (${st.phase}) drops ${id}`);
      assert.notEqual(it.kind, "enter", `step ${s} (${st.phase}) re-enters visible ${id}`);
    }
    for (const [id, it] of st.items) if (it.kind !== "enter") assert.ok(prev.has(id), `step ${s} (${st.phase}) shows ${id} without an entrance`);
    prev = new Set([...st.items].filter(([, it]) => it.kind !== "exit").map(([id]) => id));
  }
};

test("a brand minimum above the optional size caps wins over the caps", () => {
  const { p, resolved } = deck(8, { maxLogoHeight: 30, maxLogoWidth: 60 });
  assert.ok([...p.byId.values()].every(b => b.minH > 30));
  for (let t = 0; t < p.duration; t += 0.37) for (const l of BG.sample(p, t).logos) assert.ok(l.h >= p.byId.get(l.id).minH - 0.01, `${l.id} ${l.h}`);
  assert.deepEqual(BG.validate(p, resolved, { labelled: true }).errors, []);
});

test("anchors filling every visible slot leave the queue unshown without throwing", () => {
  const local = BG.synthetic(12, { seed: 7 });
  const anchors = local.slice(0, 4).map(b => b.id);
  const { p, resolved } = deck(12, { maxVisible: 4, anchors });
  assert.ok(p.notes.some(n => /8 brand\(s\) not shown.*anchors/.test(n)), p.notes.join("; "));
  assertContinuity(p);
  assert.deepEqual(BG.validate(p, resolved, { labelled: true }).errors, []);
});

test("a queue remainder smaller than the rotation group keeps the untouched occupants on screen", () => {
  const { p, resolved } = deck(9, { maxVisible: 8, rotation: "regions" });
  assert.ok(p.marks.D != null);
  assertContinuity(p);
  for (const st of p.steps) if (st.phase === "D") assert.ok(st.items.size >= 8, `${st.items.size} items in a rotation step`);
  assert.deepEqual(BG.validate(p, resolved, { labelled: true }).errors, []);
});

test("a partially filled saturated grid keeps its corners occupied", () => {
  const { p, resolved } = deck(20, { maxVisible: 11 });
  const saturated = p.steps.find(st => st.phase === "C").items;
  const cells = [...saturated.values()].map(it => it.to.cell);
  const bottom = Math.max(...cells.map(c => c.row));
  const right = Math.max(...cells.map(c => c.col));
  assert.ok((bottom + 1) * (right + 1) > p.visible, "fixture has an unused cell");
  for (const row of [0, bottom])
    for (const col of [0, right])
      assert.ok(cells.some(c => c.row === row && c.col === col), `missing corner at ${row},${col}`);
  const final = p.steps.find(st => st.phase === "E").items;
  assert.deepEqual(new Set([...final.values()].map(it => it.to.cell)), new Set(cells));
  const shown = new Set(p.steps.filter(st => st.phase === "D").flatMap(st => [...st.items].filter(([, it]) => it.kind === "enter").map(([id]) => id)));
  assert.ok([...p.byId.keys()].every(id => saturated.has(id) || shown.has(id)), "the carousel shows every overflow brand");
  assertContinuity(p);
  assert.deepEqual(BG.validate(p, resolved).errors, []);
});

test("turnover does not start when the next group cannot meet exposure within the budget", () => {
  for (const overlap of [false, true]) {
    const { p } = deck(20, { maxVisible: 8, timing: { exposure: 5, throughput: 0.1, overlap } });
    assert.ok(!p.steps.some(st => st.phase === "D" && [...st.items.values()].some(it => it.kind === "exit")), `overlap: ${overlap}`);
    assert.ok(p.notes.some(note => /12 brand\(s\) not shown within the 0.1s throughput budget/.test(note)));
    assert.deepEqual(BG.sample(p, p.marks.D).logos, BG.sample(p, p.marks.E).logos);
  }
});

test("final: prominent keeps visible lead brands in place and swaps in only the missing ones", () => {
  // lead brands (anchors, or leads still on screen when a short budget ends) sit in cells other than their lead rank
  const anchors = BG.synthetic(20, { seed: 7 }).slice(0, 2).map(b => b.id);
  for (const [n, extra] of [[20, { maxVisible: 8, anchors }], [20, { maxVisible: 12, timing: { throughput: 3 } }]]) {
    const { p, resolved } = deck(n, { final: "prominent", ...extra });
    assertContinuity(p);
    const lead = [...p.byId.keys()].slice(0, p.visible);
    assert.deepEqual(new Set(BG.sample(p, p.marks.E + 0.01).logos.map(l => l.id)), new Set(lead), `n=${n}`);
    assert.deepEqual(BG.validate(p, resolved, { labelled: true }).errors, [], `n=${n}`);
  }
});

test("the report gives the smallest display scale that keeps every logo at its minimum", () => {
  const { p, resolved } = deck(64);
  const v = BG.validate(p, resolved, { labelled: true });
  assert.ok(v.minDisplayScale > 0 && v.minDisplayScale <= 1, `${v.minDisplayScale}`);
  assert.deepEqual(v.warnings.filter(w => /display scale/.test(w)), []);
  const small = BG.validate(p, resolved, { labelled: true, displayScale: 0.5 });
  assert.ok(small.warnings.some(w => /display scale 0\.5/.test(w)), small.warnings.join("; "));
  assert.deepEqual(BG.validate(p, resolved, { labelled: true, displayScale: v.minDisplayScale }).warnings.filter(w => /display scale/.test(w)), []);
});

// Fixture: one brand with an upstream glyph (git) and a local SVG, researched under a test-only record.
const BLUE = "#0969DA";
const okVariant = (id, kind, extra = {}) => ({
  id,
  asset: { kind },
  approved: "verified",
  background: "verified",
  colors: { status: "verified", fills: [BLUE] },
  minSize: { status: "verified", heightPx: 40 },
  clearSpace: { status: "verified", ratio: 0.25 },
  transforms: { status: "verified" },
  ...extra,
});
const fixture = (variants, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="${BLUE}"><circle cx="50" cy="50" r="50"/></svg>`, fill = BLUE) =>
  BG.catalog({ upstream, local: [{ id: "git", name: "Git (local)", aspect: 1, fill, svg }], registry: { git: { id: "git", status: "verified", variants, issues: [] } } });

test("verified minimum size takes precedence over draft fallback width", () => {
  const cat = fixture([okVariant("mark", "local", { minSize: { status: "verified", widthPx: 90 } })]);
  for (const compliance of ["draft", "strict"]) {
    const r = BG.resolve(["git"], cat, { compliance, minLogoHeight: 12, fallback: { minWidth: 20 } });
    assert.equal(r.brands[0].minH, 90);
    assert.equal(r.brands[0].draft, false);
  }
});

test("a variant applies only to the artwork its id selects", () => {
  const cat = fixture([okVariant("glyph", "simple-icons"), okVariant("mark", "local")]);
  const r = BG.resolve([{ id: "si:git", variant: "mark" }], cat);
  assert.match(r.excluded[0].reasons.join("; "), /different artwork/);
  const l = BG.resolve([{ id: "local:git", variant: "glyph" }], cat);
  assert.match(l.excluded[0].reasons.join("; "), /different artwork/);
  const forced = BG.resolve(["local:git"], cat).brands[0];
  assert.equal(forced.variant, "mark");
  assert.equal(forced.render.kind, "svg");
  assert.equal(BG.resolve(["si:git"], cat).brands[0].render.kind, "glyph");
});

test("default selection prefers a fully verified variant over an earlier incomplete one", () => {
  const cat = fixture([okVariant("draft", "local", { approved: "unknown" }), okVariant("approved", "local")]);
  const r = BG.resolve(["git"], cat);
  assert.deepEqual(r.excluded, []);
  assert.equal(r.brands[0].variant, "approved");
});

test("duplicates are detected on the canonical brand id, not the requested spelling", () => {
  const cat = fixture([okVariant("mark", "local"), okVariant("glyph", "simple-icons")]);
  const r = BG.resolve(["git", "local:git", "si:git"], cat);
  assert.equal(r.brands.length, 1);
  assert.equal(r.excluded.filter(e => /duplicate/.test(e.reasons[0])).length, 2);
});

test("verified clear space given only as minPx is kept", () => {
  const cat = fixture([okVariant("mark", "local", { clearSpace: { status: "verified", minPx: 24 } })]);
  const b = BG.resolve(["git"], cat).brands[0];
  assert.deepEqual(b.clear, { ratio: 0, basis: "height", minPx: 24 });
});

test("unapproved colourways are rejected whatever their contrast", () => {
  const variants = [okVariant("mark", "local")];
  const black = fixture(variants, `<svg viewBox="0 0 100 100" fill="#000"><circle cx="50" cy="50" r="50"/></svg>`, "#000000");
  assert.match(BG.resolve(["git"], black).excluded[0].reasons.join("; "), /#000000 is not an approved colour/);
  // the declared fill is approved but the markup paints another colour
  const hidden = fixture(variants, `<svg viewBox="0 0 100 100" fill="${BLUE}"><path style="fill:#1F2328" d="M0 0h10v10z"/></svg>`);
  assert.match(BG.resolve(["git"], hidden).excluded[0].reasons.join("; "), /#1F2328/);
  assert.ok(BG.resolve(["git"], hidden, { compliance: "draft" }).warnings.some(w => /#1F2328/.test(w)));
  // white knockouts show the white background; stroke="none" and fill-opacity are not colours
  const knockout = fixture(variants, `<svg viewBox="0 0 100 100" fill="${BLUE}" stroke="none"><circle cx="50" cy="50" r="50"/><circle cx="50" cy="50" r="20" fill="#fff" fill-opacity="1"/></svg>`);
  assert.equal(BG.resolve(["git"], knockout).brands.length, 1);
});

test("slide(): rendering, navigation and the overlay hook share the timeline", () => {
  const node = () => ({
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() {} },
    attrs: {},
    children: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); return c; },
    prepend() {},
  });
  const saved = [globalThis.document, globalThis.CracktroDeck];
  let clock = 0, reduce = false;
  globalThis.document = { createElement: node, getElementById: () => null, head: node() };
  globalThis.CracktroDeck = { now: () => clock, reducedMotion: () => reduce };
  try {
    const local = BG.synthetic(40, { seed: 7 });
    const renders = [];
    const mk = (ids, config = {}) => BG.slide({ brands: ids, local, upstream, registry, ...config });
    const unknown = [{ id: "unresearched", aspect: 1, src: "unresearched.svg" }];
    const internal = BG.slide({ brands: ["unresearched"], local: unknown, compliance: "internal" });
    const draft = BG.slide({ brands: ["unresearched"], local: unknown, compliance: "draft" });
    assert.ok(!internal.el.children.some(c => c.className === "bgd-tag draft"));
    assert.ok(draft.el.children.some(c => c.className === "bgd-tag draft"));
    assert.equal(internal.plan.frame.content.h, draft.plan.frame.content.h + draft.plan.options.labelBand);
    assert.equal(internal.report.notForPublicUse, true);
    const syntheticInternal = mk([local[0].id], { compliance: "internal", syntheticLabel: "Synthetic" });
    assert.ok(syntheticInternal.el.children.some(c => c.className === "bgd-tag" && c.textContent === "Synthetic"));
    assert.equal(syntheticInternal.plan.frame.content.h, draft.plan.frame.content.h);
    const s = mk(
      local.map(b => b.id),
      { onRender: (t, plan) => renders.push([t, plan]) }
    );
    const { E, F, end } = s.plan.marks;
    const field = s.el.children.find(c => c.attrs.role === "img");
    for (const b of s.resolved.brands) assert.ok(field.attrs["aria-label"].includes(b.name), b.name);
    s.enter(1);
    assert.deepEqual(s.steps(), [0, 2], "forward entry starts before the final reveal");
    s.tick(clock);
    s.tick(clock);
    s.seek(0.5);
    s.seek(0);
    assert.deepEqual(renders, [
      [0, s.plan],
      [0.5, s.plan],
      [0, s.plan],
    ]);
    assert.ok(Math.abs(s.remaining() - F * 1000) < 1, "autoplay runs to the final reveal");
    clock = 1000;
    assert.equal(s.onPrev(), true, "replays from the start once under way");
    clock = E * 1000 + 1000;
    assert.ok(s.remaining() > 0 && s.remaining() <= (F - E) * 1000);
    assert.deepEqual(s.steps(), [1, 2], "autoplay reaching E advances the reported step");
    clock = F * 1000 + 1000;
    assert.equal(s.remaining(), 0, "rests at the final reveal until Next");
    assert.deepEqual(s.steps(), [1, 2], "autoplay remains at the final reveal");
    assert.equal(s.onNext(), true, "Next departs");
    assert.deepEqual(s.steps(), [2, 2], "departure is the second step");
    assert.ok(Math.abs(s.remaining() - (end - F) * 1000) < 1, "the departure plays out before the recorder moves on");
    assert.equal(s.onPrev(), true, "Prev undoes a departure");
    assert.deepEqual(s.steps(), [1, 2], "Prev during departure returns to E");
    s.enter(-1);
    assert.deepEqual(s.steps(), [1, 2], "backward entry starts at E");
    assert.equal(s.onPrev(), true, "Prev from E replays from the start");
    assert.deepEqual(s.steps(), [0, 2], "replay resets the reported step");
    s.enter(1);
    assert.deepEqual(s.steps(), [0, 2]);
    assert.equal(s.onNext(), true, "Next reveals E immediately");
    assert.deepEqual(s.steps(), [1, 2], "a pressed Next reaches the first step");
    assert.equal(s.onNext(), true, "the next press starts departure");
    assert.deepEqual(s.steps(), [2, 2]);
    reduce = true;
    s.enter(1);
    assert.equal(s.remaining(), 0);
    assert.deepEqual(s.steps(), [1, 2], "reduced motion enters at E");
    assert.equal(s.onPrev(), false, "reduced motion: nothing to replay, Prev changes slide");
    assert.equal(s.onNext(), true);
    assert.deepEqual(s.steps(), [2, 2]);
    assert.equal(s.onPrev(), true, "reduced motion: Prev still undoes a departure");
    assert.deepEqual(s.steps(), [1, 2]);
    reduce = false;
    const empty = mk([]);
    empty.enter(1);
    assert.equal(empty.onPrev(), false, "an empty plan never consumes Prev");
    const counted = mk(local.slice(0, 4).map(b => b.id), { counter: { total: 50, label: "Brands", duration: 2 } });
    const overlay = counted.el.children.find(c => c.className === "bgd-counter");
    counted.seek(1);
    assert.equal(overlay.hidden, false);
    assert.equal(overlay.children[0].textContent, "13");
    counted.seek(counted.plan.marks.conclude);
    assert.equal(overlay.hidden, true);
    reduce = true;
    counted.enter(1);
    assert.equal(overlay.hidden, false);
    assert.equal(overlay.children[0].textContent, "50");
  } finally {
    [globalThis.document, globalThis.CracktroDeck] = saved;
  }
});
