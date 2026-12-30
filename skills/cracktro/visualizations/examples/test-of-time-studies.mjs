// Deterministic synthetic fixtures, recorded benchmark excerpts and pure state builders
// for the five Test of Time visualization reference studies.
// No external runtime dependencies; safe in both Node tests and browser modules.

// Seeded Mulberry32 PRNG for reproducible synthetic fixtures.
export function createRng(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- A. UpSet synthetic service cohort ----------
export const UPSET_FIXTURE = (() => {
  const specs = [
    ["s01", ["API", "Auth"], 48],
    ["s02", ["API", "Auth"], 52],
    ["s03", ["API", "Auth"], 44],
    ["s04", ["API", "Auth"], 56],
    ["s05", ["API", "Auth"], 50],
    ["s06", ["API", "Auth", "Worker"], 74],
    ["s07", ["API", "Auth", "Worker"], 82],
    ["s08", ["API", "Auth", "Worker"], 78],
    ["s09", ["API", "Auth", "Billing"], 112],
    ["s10", ["API", "Auth", "Billing", "Worker"], 134],
    ["s11", ["API"], 26],
    ["s12", ["API"], 30],
    ["s13", ["API"], 24],
    ["s14", ["Auth"], 34],
    ["s15", ["Auth"], 38],
    ["s16", ["Billing"], 92],
    ["s17", ["Billing"], 88],
    ["s18", ["Billing", "Worker"], 104],
    ["s19", ["Worker"], 61],
    ["s20", ["Worker"], 58],
  ];
  const setIds = ["API", "Auth", "Billing", "Worker"];
  const sets = setIds.map(id => ({
    id,
    label: id,
    members: specs.filter(([, ms]) => ms.includes(id)).map(([m]) => m),
  }));
  const attributes = Object.fromEntries(specs.map(([m, , latency]) => [m, latency]));
  const queries = {
    "api-auth-no-billing": {
      label: "API & Auth, not Billing",
      clause: { must: ["API", "Auth"], not: ["Billing"] },
    },
    "high-degree": {
      label: "3+ services",
      clauses: [
        { must: ["API", "Auth", "Billing"] },
        { must: ["API", "Auth", "Worker"] },
        { must: ["API", "Billing", "Worker"] },
        { must: ["Auth", "Billing", "Worker"] },
      ],
    },
    none: {
      label: "No query overlay",
      clause: null,
    },
  };
  return Object.freeze({ specs, setIds, sets, attributes, total: specs.length, queries });
})();

export function computeUpsetLocal({ sort = "count", mode = "exact", queryKey = "api-auth-no-billing" } = {}) {
  const { specs, setIds, sets, attributes, total, queries } = UPSET_FIXTURE;
  const qSpec = queries[queryKey] ?? queries["api-auth-no-billing"];
  const clauses = qSpec.clauses ?? (qSpec.clause ? [qSpec.clause] : []);
  const matchesQuery = memberSets => {
    if (!clauses.length) return false;
    return clauses.some(c =>
      (c.must ?? []).every(s => memberSets.includes(s)) &&
      !(c.not ?? []).some(s => memberSets.includes(s)));
  };
  const queriedMembers = new Set(specs.filter(([, ms]) => matchesQuery(ms)).map(([m]) => m));

  // Build exact intersections first.
  const exactMap = new Map();
  for (const [member, ms, latency] of specs) {
    const sorted = ms.slice().sort();
    const key = sorted.join("+");
    if (!exactMap.has(key)) exactMap.set(key, { key, sets: sorted, members: [], latencies: [] });
    const row = exactMap.get(key);
    row.members.push(member);
    row.latencies.push(latency);
  }
  const setProbs = Object.fromEntries(sets.map(s => [s.id, s.members.length / total]));
  let rows = [...exactMap.values()];
  if (mode === "inclusive") {
    const patterns = [...exactMap.values()].map(r => r.sets);
    rows = patterns.map(req => {
      const matched = specs.filter(([, ms]) => req.every(s => ms.includes(s)));
      return {
        key: req.join("+"),
        sets: req,
        members: matched.map(([m]) => m),
        latencies: matched.map(([, , lat]) => lat),
      };
    });
  }
  const intersections = rows.map(r => {
    const count = r.members.length;
    const p = mode === "inclusive"
      ? r.sets.reduce((acc, s) => acc * setProbs[s], 1)
      : setIds.reduce((acc, s) => acc * (r.sets.includes(s) ? setProbs[s] : 1 - setProbs[s]), 1);
    const deviation = count / total - p;
    const meanLat = r.latencies.reduce((a, b) => a + b, 0) / count;
    const queryCount = r.members.filter(m => queriedMembers.has(m)).length;
    return {
      id: r.key,
      sets: r.sets,
      degree: r.sets.length,
      count,
      expected: +(total * p).toFixed(2),
      deviation: +deviation.toFixed(4),
      meanLatency: +meanLat.toFixed(1),
      minLatency: Math.min(...r.latencies),
      maxLatency: Math.max(...r.latencies),
      queryCount,
      members: r.members,
    };
  });
  intersections.sort((a, b) => {
    if (sort === "deviation") return b.deviation - a.deviation || b.count - a.count || a.id.localeCompare(b.id);
    if (sort === "degree") return a.degree - b.degree || b.count - a.count || a.id.localeCompare(b.id);
    if (sort === "attribute") return b.meanLatency - a.meanLatency || b.count - a.count || a.id.localeCompare(b.id);
    return b.count - a.count || a.degree - b.degree || a.id.localeCompare(b.id);
  });

  // Inclusive closure lattice for Step 3.
  const latticeNodes = [
    { id: "Union", label: "Union", sets: [], depth: 0, count: total },
    ...setIds.map(s => ({
      id: s, label: s, sets: [s], depth: 1,
      count: specs.filter(([, ms]) => ms.includes(s)).length,
    })),
    ...[
      ["API", "Auth"], ["API", "Worker"], ["Auth", "Worker"], ["API", "Billing"], ["Billing", "Worker"],
    ].map(pair => ({
      id: pair.join("&"), label: pair.join("&"), sets: pair, depth: 2,
      count: specs.filter(([, ms]) => pair.every(s => ms.includes(s))).length,
    })),
    ...[["API", "Auth", "Worker"], ["API", "Auth", "Billing"]].map(tri => ({
      id: tri.join("&"), label: tri.join("&"), sets: tri, depth: 3,
      count: specs.filter(([, ms]) => tri.every(s => ms.includes(s))).length,
    })),
  ];
  const byDepth = [0, 1, 2, 3].map(d => latticeNodes.filter(n => n.depth === d));
  byDepth.forEach((level, d) => level.forEach((n, j) => {
    n.x = 120 + (j + 0.5) * (660 / level.length);
    n.y = 78 + d * 124;
  }));
  const nodeById = new Map(latticeNodes.map(n => [n.id, n]));
  const latticeEdges = [];
  for (const child of latticeNodes) {
    if (child.depth === 0) continue;
    if (child.depth === 1) latticeEdges.push({ id: `Union->${child.id}`, source: nodeById.get("Union"), target: child });
    else {
      for (const parent of latticeNodes.filter(p => p.depth === child.depth - 1)) {
        if (parent.sets.every(s => child.sets.includes(s)))
          latticeEdges.push({ id: `${parent.id}->${child.id}`, source: parent, target: child });
      }
    }
  }
  return {
    specs, setIds, sets, attributes, total, mode, sort, queryKey, queryLabel: qSpec.label,
    queriedMembers: [...queriedMembers],
    intersections,
    latticeNodes,
    latticeEdges,
  };
}

// ---------- B. k-Shape synthetic waveform cohort ----------
export const KSHAPE_FIXTURE = (() => {
  const length = 32;
  const pulseAt = (t, center) => {
    const u = (t - center) / 2.4;
    return Math.exp(-0.5 * u * u) - 0.55 * Math.exp(-0.5 * (u - 1.35) ** 2);
  };
  const stepAt = (t, onset) => {
    if (t < onset) return -0.6;
    const d = t - onset;
    return 0.9 * Math.exp(-d / 8) * Math.cos(d * 0.35) + 0.25;
  };
  const make = (id, family, fn) => ({
    id,
    family,
    values: Array.from({ length }, (_, t) => +fn(t).toFixed(4)),
  });
  const series = [
    make("p1", "Pulse", t => 12 + 4.2 * pulseAt(t, 10)),
    make("p2", "Pulse", t => -3 + 1.8 * pulseAt(t, 15)),
    make("p3", "Pulse", t => 25 + 6.5 * pulseAt(t, 19)),
    make("p4", "Pulse", t => 4 + 3.1 * pulseAt(t, 23)),
    make("r1", "Recovery", t => 8 + 2.5 * stepAt(t, 8)),
    make("r2", "Recovery", t => 18 + 5.0 * stepAt(t, 13)),
    make("r3", "Recovery", t => -2 + 3.4 * stepAt(t, 18)),
    make("c1", "Constant", () => 10),
    make("w1", "Warped", t => 6 + 3.8 * pulseAt(t < 16 ? t * 0.65 + 4 : 14.4 + (t - 16) * 1.45, 13)),
  ];
  return Object.freeze({ length, series });
})();

export function zscoreLocal(values) {
  const m = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / m;
  const v = values.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, m - 1);
  const sd = Math.sqrt(v);
  if (sd <= 1e-12) return { values: values.map(() => 0), mean, sd: 0, constant: true };
  return { values: values.map(x => (x - mean) / sd), mean, sd, constant: false };
}

export function nccLocal(a, b) {
  const m = a.length;
  const na = Math.hypot(...a), nb = Math.hypot(...b);
  const lags = [], nccC = [], nccU = [];
  let bestLag = 0, maxCorr = na <= 1e-12 && nb <= 1e-12 ? 1 : 0;
  for (let lag = -(m - 1); lag <= m - 1; lag++) {
    let dot = 0;
    for (let t = 0; t < m; t++) {
      const j = t - lag;
      if (j >= 0 && j < m) dot += a[t] * b[j];
    }
    const c = na <= 1e-12 || nb <= 1e-12 ? (na <= 1e-12 && nb <= 1e-12 && lag === 0 ? 1 : 0) : dot / (na * nb);
    const u = na <= 1e-12 || nb <= 1e-12 ? 0 : dot / ((m - Math.abs(lag)) * (na / Math.sqrt(m)) * (nb / Math.sqrt(m)));
    lags.push(lag);
    nccC.push(+c.toFixed(4));
    nccU.push(+Math.max(-2.4, Math.min(2.4, u)).toFixed(4));
    if (na > 1e-12 && nb > 1e-12) {
      if (c > maxCorr + 1e-12 || (Math.abs(c - maxCorr) <= 1e-12 && Math.abs(lag) < Math.abs(bestLag))) {
        maxCorr = c;
        bestLag = lag;
      }
    }
  }
  return { lags, nccC, nccU, bestLag, maxCorrelation: Math.min(1, +maxCorr.toFixed(4)), sbd: Math.max(0, +(1 - maxCorr).toFixed(4)) || 0 };
}

export function buildKshapeStates({ manualLag = null, method = "sbd" } = {}) {
  const { length, series } = KSHAPE_FIXTURE;
  const normalized = series.map(s => ({ ...s, z: zscoreLocal(s.values) }));
  const ref = normalized[0].z.values;
  const cand = normalized[2].z.values; // p3 shifted +9 relative to p1
  const corr = nccLocal(ref, cand);
  const activeLag = manualLag ?? (method === "euclidean" ? 0 : corr.bestLag);
  const shiftSeries = (vals, lag) => vals.map((_, t) => {
    const src = t - lag;
    return src >= 0 && src < vals.length ? vals[src] : 0;
  });

  // Simple DTW correspondence between p1 and w1 (or p3) for comparison.
  const target = method === "dtw" ? normalized[8].z.values : cand;
  const dtwPairs = [];
  if (method === "dtw") {
    const dp = Array.from({ length: length + 1 }, () => new Float64Array(length + 1).fill(Infinity));
    dp[0][0] = 0;
    for (let i = 1; i <= length; i++) {
      for (let j = Math.max(1, i - 8); j <= Math.min(length, i + 8); j++) {
        const cost = (ref[i - 1] - target[j - 1]) ** 2;
        dp[i][j] = cost + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
    let i = length, j = length;
    while (i > 0 && j > 0) {
      dtwPairs.push([i - 1, j - 1]);
      const d0 = dp[i - 1][j - 1], d1 = dp[i - 1][j], d2 = dp[i][j - 1];
      if (d0 <= d1 && d0 <= d2) { i--; j--; }
      else if (d1 <= d2) i--;
      else j--;
    }
    dtwPairs.reverse();
  } else {
    for (let t = 0; t < length; t++) {
      const j = t - activeLag;
      if (j >= 0 && j < length) dtwPairs.push([t, j]);
    }
  }

  // Pairwise SBD matrix ordered by family.
  const matrix = normalized.map(a => normalized.map(b => nccLocal(a.z.values, b.z.values).sbd));

  // Aligned Pulse members vs unaligned arithmetic mean.
  const pulseMembers = normalized.slice(0, 4);
  const unalignedMean = Array.from({ length }, (_, t) =>
    pulseMembers.reduce((s, m) => s + m.z.values[t], 0) / pulseMembers.length);
  const alignedPulses = pulseMembers.map(m => {
    const { bestLag } = nccLocal(ref, m.z.values);
    return shiftSeries(m.z.values, bestLag);
  });
  const shapeMeanRaw = Array.from({ length }, (_, t) =>
    alignedPulses.reduce((s, vals) => s + vals[t], 0) / alignedPulses.length);
  const centroid = zscoreLocal(shapeMeanRaw).values;
  const spread = Array.from({ length }, (_, t) => {
    const vals = alignedPulses.map(v => v[t]);
    const mu = centroid[t];
    const sd = Math.sqrt(vals.reduce((s, x) => s + (x - mu) ** 2, 0) / vals.length);
    return { t, mean: mu, low: mu - sd, high: mu + sd };
  });
  const convergence = [
    { iter: 0, sbd: 0.64 },
    { iter: 1, sbd: 0.21 },
    { iter: 2, sbd: 0.06 },
    { iter: 3, sbd: 0.03 },
    { iter: 4, sbd: 0.03 },
  ];

  return {
    length,
    normalized,
    corr,
    activeLag,
    method,
    shiftedCandidate: shiftSeries(target, activeLag),
    target,
    dtwPairs: dtwPairs.filter((_, idx) => idx % 2 === 0),
    matrix,
    unalignedMean,
    centroid,
    spread,
    convergence,
  };
}

// ---------- C. RRT* incremental spatial exploration ----------
export const RRT_ARENA = Object.freeze({
  bounds: [[0, 100], [0, 64]],
  start: [10, 32],
  goal: { center: [90, 32], radius: 6 },
  obstacles: [
    { id: "obs-upper", kind: "box", min: [32, 16], max: [46, 39] },
    { id: "obs-lower", kind: "box", min: [32, 46], max: [46, 62] },
    { id: "obs-east", kind: "box", min: [60, 22], max: [72, 54] },
  ],
});

function segHitsBox([x0, y0], [x1, y1], { min: [bx0, by0], max: [bx1, by1] }) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - bx0], [dx, bx1 - x0], [-dy, y0 - by0], [dy, by1 - y0]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return true; }
    else {
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
  }
  return t0 <= t1;
}

export function runLocalSpatialSearch({ seed = 7, algorithm = "rrt*", iterations = 150 } = {}) {
  const { bounds, start, goal, obstacles } = RRT_ARENA;
  const rng = createRng(seed);
  const free = (a, b) => !obstacles.some(obs => segHitsBox(a, b, obs));
  const stepSize = 8.5, gamma = 34;
  const nodes = [{ id: "n0", x: start[0], y: start[1], parent: null, cost: 0, step: 0 }];
  const extraEdges = [];
  const rejected = [];
  const rewires = [];
  const costHistory = [];
  let firstSample = null, firstFeasibleSnap = null, firstRewireSnap = null, expandSnap = null;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bestGoal = () => {
    const hits = nodes.filter(n => Math.hypot(n.x - goal.center[0], n.y - goal.center[1]) <= goal.radius);
    if (!hits.length) return { path: [], cost: null };
    hits.sort((a, b) => a.cost - b.cost);
    const path = [];
    const byId = new Map(nodes.map(n => [n.id, n]));
    const seen = new Set();
    for (let cur = hits[0]; cur && !seen.has(cur.id); cur = cur.parent ? byId.get(cur.parent) : null) {
      seen.add(cur.id);
      path.push(cur.id);
    }
    return { path: path.reverse(), cost: +hits[0].cost.toFixed(2) };
  };
  const snapshot = (step, label, detail = {}) => ({
    step,
    label,
    nodes: nodes.map(n => ({ ...n })),
    extraEdges: extraEdges.slice(),
    rejected: rejected.slice(-6),
    ...bestGoal(),
    ...detail,
  });

  const propagateCost = parentId => {
    const byId = new Map(nodes.map(n => [n.id, n]));
    const p = byId.get(parentId);
    for (const child of nodes) {
      if (child.parent === parentId) {
        child.cost = p.cost + dist(p, child);
        propagateCost(child.id);
      }
    }
  };
  const isAncestor = (candidateParentId, targetId) => {
    const byId = new Map(nodes.map(n => [n.id, n]));
    for (let cur = byId.get(candidateParentId); cur; cur = cur.parent ? byId.get(cur.parent) : null)
      if (cur.id === targetId) return true;
    return false;
  };

  for (let step = 1; step <= iterations; step++) {
    const useGoal = rng() < 0.1;
    const sample = useGoal
      ? [goal.center[0], goal.center[1]]
      : [bounds[0][0] + rng() * (bounds[0][1] - bounds[0][0]), bounds[1][0] + rng() * (bounds[1][1] - bounds[1][0])];
    let nearest = nodes[0], bestD = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(sample[0] - n.x, sample[1] - n.y);
      if (d < bestD) { bestD = d; nearest = n; }
    }
    const len = Math.min(stepSize, bestD);
    const cand = bestD < 1e-9 ? sample : [nearest.x + (sample[0] - nearest.x) / bestD * len, nearest.y + (sample[1] - nearest.y) / bestD * len];
    if (!free([nearest.x, nearest.y], cand)) {
      rejected.push({ id: `rej-${step}`, x1: nearest.x, y1: nearest.y, x2: cand[0], y2: cand[1] });
      if (!firstSample && rejected.length >= 1 && nodes.length >= 3) {
        firstSample = snapshot(step, "Sample & feasibility check", { sample, candidate: cand, nearestId: nearest.id, rejectedEdge: rejected.at(-1) });
      }
      const g = bestGoal();
      costHistory.push({ step, cost: g.cost });
      continue;
    }
    const nCount = nodes.length + 1;
    const nearRadius = Math.min(stepSize * 2.1, gamma * Math.sqrt(Math.log(nCount + 1) / nCount));
    const near = nodes.filter(n => Math.hypot(cand[0] - n.x, cand[1] - n.y) <= nearRadius);
    let parent = nearest;
    let minCost = nearest.cost + Math.hypot(cand[0] - nearest.x, cand[1] - nearest.y);
    if (algorithm === "rrt*") {
      for (const nb of near) {
        const c = nb.cost + Math.hypot(cand[0] - nb.x, cand[1] - nb.y);
        if (c + 1e-9 < minCost && free([nb.x, nb.y], cand)) { minCost = c; parent = nb; }
      }
    }
    const added = { id: `n${nodes.length}`, x: +cand[0].toFixed(2), y: +cand[1].toFixed(2), parent: parent.id, cost: minCost, step };
    nodes.push(added);

    if (algorithm === "rrg") {
      for (const nb of near) {
        if (nb.id !== parent.id && free([nb.x, nb.y], cand))
          extraEdges.push({ id: `g-${added.id}-${nb.id}`, x1: nb.x, y1: nb.y, x2: added.x, y2: added.y });
      }
    }

    const stepRewires = [];
    if (algorithm === "rrt*") {
      for (const nb of near) {
        if (nb.id === parent.id || nb.id === "n0" || isAncestor(added.id, nb.id)) continue;
        const nextCost = added.cost + dist(added, nb);
        if (nextCost + 1e-6 < nb.cost && free([added.x, added.y], [nb.x, nb.y])) {
          const oldParent = nb.parent, oldCost = nb.cost;
          nb.parent = added.id;
          nb.cost = nextCost;
          propagateCost(nb.id);
          const rec = { nodeId: nb.id, fromParent: oldParent, toParent: added.id, oldCost: +oldCost.toFixed(2), newCost: +nextCost.toFixed(2) };
          rewires.push(rec);
          stepRewires.push(rec);
        }
      }
    }

    const g = bestGoal();
    costHistory.push({ step, cost: g.cost });
    if (!expandSnap && nodes.length === 18) expandSnap = snapshot(step, "Incremental tree expansion");
    if (!firstFeasibleSnap && g.cost !== null) firstFeasibleSnap = snapshot(step, "First feasible path", { highlightGoal: true });
    if (!firstRewireSnap && stepRewires.length > 0 && nodes.length >= 22) {
      firstRewireSnap = snapshot(step, "Near-ball & parent rewiring", {
        focusNode: added,
        nearRadius,
        rewired: stepRewires[0],
      });
    }
  }

  // Density 10x6 grid.
  const cols = 10, rows = 6;
  const density = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (const n of nodes) {
    const c = Math.min(cols - 1, Math.floor(n.x / 100 * cols));
    const r = Math.min(rows - 1, Math.floor(n.y / 64 * rows));
    density[r][c]++;
  }

  const initialSnap = {
    step: 0, label: "Initial configuration",
    nodes: [nodes[0]], extraEdges: [], rejected: [], path: [], cost: null,
  };
  const finalSnap = snapshot(iterations, "Progressive optimization");
  const states = [
    initialSnap,
    firstSample ?? snapshot(Math.min(8, iterations), "Sample & feasibility check"),
    expandSnap ?? snapshot(Math.min(20, iterations), "Incremental tree expansion"),
    firstFeasibleSnap ?? finalSnap,
    firstRewireSnap ?? finalSnap,
    finalSnap,
    { ...finalSnap, compareSeeds: true, label: "Seed & 3D cost comparison" },
  ];
  return { algorithm, seed, states, costHistory, density, rewireCount: rewires.length, finalCost: finalSnap.cost };
}

// ---------- D. SARSOP 3-state belief simplex & recorded Tiger log ----------
export const SARSOP_FIXTURE = Object.freeze({
  states: ["Channel", "Shoal", "Reef"],
  actions: ["Sonar", "Commit", "Detour"],
  observations: ["Clear", "Echo"],
  initialBelief: [0.45, 0.30, 0.25],
  hiddenTruth: "Channel", // Sealed from the planner; distinct from belief!
  // Recorded excerpt from AdaCompNUS/sarsop examples/POMDPX/Tiger.log @ d9141104392f
  recordedTigerLog: [
    { time: 0.01, lower: -19.85, upper: 28.42, alphas: 3, beliefs: 1 },
    { time: 0.04, lower: 5.12, upper: 24.10, alphas: 12, beliefs: 11 },
    { time: 0.09, lower: 14.80, upper: 21.05, alphas: 27, beliefs: 28 },
    { time: 0.18, lower: 18.42, upper: 19.76, alphas: 46, beliefs: 52 },
    { time: 0.31, lower: 19.36, upper: 19.39, alphas: 61, beliefs: 75 },
    { time: 0.44, lower: 19.371, upper: 19.372, alphas: 68, beliefs: 89 },
  ],
});

export function buildSarsopStates({ pingAccuracy = 0.85 } = {}) {
  const acc = Math.max(0.6, Math.min(0.95, pingAccuracy));
  const b0 = SARSOP_FIXTURE.initialBelief;
  // Observation likelihood Z(s', Clear) under Sonar:
  const zClear = [acc, 0.45, 1 - acc];
  const zEcho = zClear.map(p => 1 - p);
  const update = z => {
    const unnorm = b0.map((b, i) => b * z[i]);
    const pObs = unnorm.reduce((a, b) => a + b, 0);
    return { prob: +pObs.toFixed(3), belief: unnorm.map(u => +(u / pObs).toFixed(4)) };
  };
  const clearPost = update(zClear);
  const echoPost = update(zEcho);

  // Action bounds at b0 illustrating strict pruning Q_U(Commit) < Q_L(Sonar) after backup:
  const gapClear = +(4.8 * (1 - Math.abs(acc - 0.75))).toFixed(2);
  const gapEcho = 3.2;
  const wClear = +(clearPost.prob * gapClear).toFixed(2);
  const wEcho = +(echoPost.prob * gapEcho).toFixed(2);
  const sonarLower = +(6.2 + 3.4 * (acc - 0.6)).toFixed(2);
  const sonarUpper = +(sonarLower + wClear + wEcho * 0.4).toFixed(2);
  const commitLower = 4.1;
  const commitUpper = +(7.6 - 2.8 * (acc - 0.6)).toFixed(2); // drops below sonarLower when acc >= 0.78!
  const detourLower = 5.8, detourUpper = 6.9;

  const reachable = [
    b0, clearPost.belief, echoPost.belief,
    [0.88, 0.08, 0.04], [0.12, 0.28, 0.60], [0.22, 0.62, 0.16], [0.68, 0.24, 0.08],
  ];
  const explored = [b0, clearPost.belief, echoPost.belief, [0.88, 0.08, 0.04]];
  const pruned = commitUpper < sonarLower - 1e-9;

  return {
    acc,
    b0,
    clearPost,
    echoPost,
    wClear,
    wEcho,
    bounds: [
      { action: "Sonar", lower: sonarLower, upper: sonarUpper, pruned: false },
      { action: "Detour", lower: detourLower, upper: detourUpper, pruned: false },
      { action: "Commit", lower: commitLower, upper: commitUpper, pruned },
    ],
    reachable,
    explored,
    recorded: SARSOP_FIXTURE.recordedTigerLog,
  };
}

// ---------- E. PrivBayes discrete structure & stage-error fixture ----------
export const PRIVBAYES_FIXTURE = (() => {
  const rng = createRng(2014);
  const attributes = ["Age", "Role", "Access", "Alert"];
  const rows = [];
  for (let i = 0; i < 200; i++) {
    const age = rng() < 0.56 ? 1 : 0; // Senior=1, Junior=0
    const role = rng() < (age ? 0.78 : 0.24) ? 1 : 0; // Ops=1, App=0
    const access = rng() < (role ? 0.82 : 0.18) ? 1 : 0; // Admin=1, Read=0
    const alert = rng() < (access && age ? 0.76 : access ? 0.48 : 0.12) ? 1 : 0;
    rows.push({ id: `u${i + 1}`, values: { Age: age, Role: role, Access: access, Alert: alert } });
  }
  const dag = [
    { attribute: "Age", parents: [] },
    { attribute: "Role", parents: ["Age"] },
    { attribute: "Access", parents: ["Role"] },
    { attribute: "Alert", parents: ["Age", "Access"] },
  ];
  return Object.freeze({ attributes, rows, dag, n: rows.length });
})();

export function buildPrivbayesStates({ epsilon = 0.4, seed = 42 } = {}) {
  const { attributes, rows, dag, n } = PRIVBAYES_FIXTURE;
  const rng = createRng(seed);
  const laplace = scale => {
    const u = Math.max(-0.499999, Math.min(0.499999, rng() - 0.5));
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  };

  // 16-cell full joint distribution.
  const jointCounts = new Array(16).fill(0);
  for (const r of rows) {
    const idx = (r.values.Age << 3) | (r.values.Role << 2) | (r.values.Access << 1) | r.values.Alert;
    jointCounts[idx]++;
  }
  const jointProbs = jointCounts.map(c => c / n);

  // Exact CPTs for DAG Age -> Role -> Access, (Age, Access) -> Alert.
  const countWhere = pred => rows.filter(r => pred(r.values)).length;
  const pAge1 = countWhere(v => v.Age === 1) / n;
  const pRole1 = [0, 1].map(a => {
    const den = countWhere(v => v.Age === a);
    return den ? countWhere(v => v.Age === a && v.Role === 1) / den : 0.5;
  });
  const pAccess1 = [0, 1].map(rl => {
    const den = countWhere(v => v.Role === rl);
    return den ? countWhere(v => v.Role === rl && v.Access === 1) / den : 0.5;
  });
  const pAlert1 = [0, 1].flatMap(a => [0, 1].map(ac => {
    const den = countWhere(v => v.Age === a && v.Access === ac);
    return den ? countWhere(v => v.Age === a && v.Access === ac && v.Alert === 1) / den : 0.5;
  }));

  const networkJoint = Array.from({ length: 16 }, (_, idx) => {
    const a = (idx >> 3) & 1, rl = (idx >> 2) & 1, ac = (idx >> 1) & 1, al = idx & 1;
    const pa = a ? pAge1 : 1 - pAge1;
    const prl = rl ? pRole1[a] : 1 - pRole1[a];
    const pac = ac ? pAccess1[rl] : 1 - pAccess1[rl];
    const pal = al ? pAlert1[a * 2 + ac] : 1 - pAlert1[a * 2 + ac];
    return pa * prl * pac * pal;
  });

  // Illustrative Laplace perturbation of low-dimensional marginals (k = 2, d = 4).
  const d = 4, k = 2;
  const noiseScale = 4 * (d - k) / (n * epsilon);
  const perturbVec = vec => {
    const noisy = vec.map(p => Math.max(0, p + laplace(noiseScale)));
    const s = noisy.reduce((a, b) => a + b, 0);
    return s > 0 ? noisy.map(v => v / s) : vec.map(() => 1 / vec.length);
  };
  const noisyAgeRole = perturbVec([0, 1].flatMap(a => [0, 1].map(rl => countWhere(v => v.Age === a && v.Role === rl) / n)));
  const noisyRoleAcc = perturbVec([0, 1].flatMap(rl => [0, 1].map(ac => countWhere(v => v.Role === rl && v.Access === ac) / n)));
  const noisyAgeAccAl = perturbVec([0, 1].flatMap(a => [0, 1].flatMap(ac => [0, 1].map(al =>
    countWhere(v => v.Age === a && v.Access === ac && v.Alert === al) / n))));

  const nAge1 = noisyAgeRole[2] + noisyAgeRole[3];
  const nRole1 = [0, 1].map(a => {
    const p0 = noisyAgeRole[a * 2], p1 = noisyAgeRole[a * 2 + 1];
    return p0 + p1 > 0 ? p1 / (p0 + p1) : 0.5;
  });
  const nAcc1 = [0, 1].map(rl => {
    const p0 = noisyRoleAcc[rl * 2], p1 = noisyRoleAcc[rl * 2 + 1];
    return p0 + p1 > 0 ? p1 / (p0 + p1) : 0.5;
  });
  const nAlert1 = [0, 1].flatMap(a => [0, 1].map(ac => {
    const base = a * 4 + ac * 2;
    const p0 = noisyAgeAccAl[base], p1 = noisyAgeAccAl[base + 1];
    return p0 + p1 > 0 ? p1 / (p0 + p1) : 0.5;
  }));

  const noisyJoint = Array.from({ length: 16 }, (_, idx) => {
    const a = (idx >> 3) & 1, rl = (idx >> 2) & 1, ac = (idx >> 1) & 1, al = idx & 1;
    return (a ? nAge1 : 1 - nAge1) *
      (rl ? nRole1[a] : 1 - nRole1[a]) *
      (ac ? nAcc1[rl] : 1 - nAcc1[rl]) *
      (al ? nAlert1[a * 2 + ac] : 1 - nAlert1[a * 2 + ac]);
  });

  // Ancestral sampling in topological order Age -> Role -> Access -> Alert.
  const sampledCounts = new Array(16).fill(0);
  for (let i = 0; i < n; i++) {
    const a = rng() < nAge1 ? 1 : 0;
    const rl = rng() < nRole1[a] ? 1 : 0;
    const ac = rng() < nAcc1[rl] ? 1 : 0;
    const al = rng() < nAlert1[a * 2 + ac] ? 1 : 0;
    sampledCounts[(a << 3) | (rl << 2) | (ac << 1) | al]++;
  }
  const sampledJoint = sampledCounts.map(c => c / n);

  const tvd = (p, q) => 0.5 * p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0);
  const marginal1 = probs => attributes.map((attr, bitIdx) => {
    const shift = 3 - bitIdx;
    let sum1 = 0;
    probs.forEach((p, idx) => { if ((idx >> shift) & 1) sum1 += p; });
    return { attribute: attr, p1: +sum1.toFixed(3) };
  });

  return {
    epsilon,
    n,
    attributes,
    dag,
    jointCells: 16,
    networkCells: 2 + 4 + 4 + 8, // 18 cells raw or 10 independent parameters; let's report exact CPT cells: 2 + 4 + 4 + 8 = 18 (or 5-attr 20^5 = 3.2M vs 168,820!)
    origMarginals: marginal1(jointProbs),
    synMarginals: marginal1(sampledJoint),
    jointCounts,
    sampledCounts,
    cpts: [
      { attribute: "Age", parents: "none", p1: [+nAge1.toFixed(2)] },
      { attribute: "Role", parents: "Age=0,1", p1: nRole1.map(v => +v.toFixed(2)) },
      { attribute: "Access", parents: "Role=0,1", p1: nAcc1.map(v => +v.toFixed(2)) },
      { attribute: "Alert", parents: "Age,Access", p1: nAlert1.map(v => +v.toFixed(2)) },
    ],
    stageErrors: [
      { stage: "1. Network approx", tvd: +tvd(jointProbs, networkJoint).toFixed(3) },
      { stage: "2. + Laplace noise", tvd: +tvd(jointProbs, noisyJoint).toFixed(3) },
      { stage: "3. + Sampled D*", tvd: +tvd(jointProbs, sampledJoint).toFixed(3) },
    ],
    guarantee: "illustrative-educational-only",
  };
}
