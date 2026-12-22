/* global CracktroSim */
// Illustrative generalized Pólya urn in the spirit of Arthur (1989); not the paper's model and not measured data.
// Four equal practices A-D each start with one notional seed adopter (so shares start at 25% each). Every step one new adopter picks practice k with
// probability proportional to quality_k * adopters_k ** alpha (alpha > 1: strong increasing returns, alpha < 1: weak).
// Optionally a better entrant E (quality 3, one notional adopter) becomes available at adopter `entry`.
// Assumptions: feedback is built in from the first adopter (a simulation necessity, see Sydow et al. 2009, fn. 3),
// adopters never switch, and nothing else differs between runs. The run seed (Initialize/Reset `seed`) seeds
// ctx.random, so the same seed and config always replay the same history.
const LETTERS = ["A", "B", "C", "D", "E"];
const SAMPLE = 12;
const total = counts => counts.reduce((x, y) => x + y, 0);

CracktroSim.simulator({
  service: "cracktro.pathdependence.v1.Urn",
  model: "fixed-step",
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {
    Config: {
      alpha: [1, "double"], entrant: [2, "bool"], entry: [3, "uint32"], quality: [4, "double"], adopters: [5, "uint32"],
    },
    State: {
      adopted: [1, "uint32"], adopters: [2, "uint32"], entry: [3, "uint32"], picks: [4, "string"],
      counts: [5, "uint32", "repeated"], leader: [6, "string"], leaderShare: [7, "double"], locked: [8, "bool"],
      entrantLate: [9, "double"], shareHistory: [10, "double", "repeated"],
    },
  },
  config: "Config",
  state: "State",
  dt: 1,
  speed: 92,
  checkpointEvery: 40,

  init(config) {
    const c = {
      alpha: config.alpha || 2, entrant: !!config.entrant, entry: config.entry || 120,
      quality: config.quality || 3, adopters: config.adopters || 240,
    };
    return { c, counts: [1, 1, 1, 1, 0], picks: "", history: [] };
  },
  step(u, ctx) {
    const n = u.picks.length;
    if (n >= u.c.adopters) return false;
    if (u.c.entrant && n === u.c.entry) u.counts[4] = 1;
    const w = u.counts.map((a, k) => (a ? (k === 4 ? u.c.quality : 1) * a ** u.c.alpha : 0));
    let r = ctx.random() * w.reduce((x, y) => x + y, 0), k = 0;
    while (r >= w[k] && k < 4) r -= w[k++];
    while (!w[k]) k--;
    u.counts[k]++;
    u.picks += LETTERS[k];
    if ((n + 1) % SAMPLE === 0) { const all = total(u.counts); for (const v of u.counts) u.history.push(v / all); }
    return undefined;
  },
  publicState(u) {
    const n = u.picks.length;
    let lead = 0;
    for (let k = 1; k < 5; k++) if (u.counts[k] > u.counts[lead]) lead = k;
    const tail = Math.min(60, n), last = u.picks.slice(n - tail);
    const tailTop = tail ? Math.max(...LETTERS.map(l => last.split(l).length - 1)) / tail : 0;
    const later = n - u.c.entry;
    const entrantLate = u.c.entrant && later > 0 ? (u.picks.slice(u.c.entry).split("E").length - 1) / later : 0;
    return {
      adopted: n, adopters: u.c.adopters, entry: u.c.entry, picks: u.picks, counts: u.counts,
      leader: n ? LETTERS[lead] : "", leaderShare: n ? u.counts[lead] / total(u.counts) : 0.25, locked: n >= 60 && tailTop >= 0.9,
      entrantLate, shareHistory: u.history,
    };
  },
  checkpoint: u => structuredClone(u),
  restore: data => structuredClone(data),
});
