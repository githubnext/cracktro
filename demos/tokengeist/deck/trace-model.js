(function () {
  'use strict';

  const turns = Object.freeze([
    Object.freeze({ id: 1, role: 'user', label: 'T1', text: 'Can you check build 42 for me?' }),
    Object.freeze({ id: 2, role: 'assistant', label: 'T2', text: 'Calling the build lookup tool for build 42.' }),
    Object.freeze({ id: 3, role: 'tool', label: 'T3', text: 'Build 42 finished in 12 minutes.' }),
    Object.freeze({ id: 4, role: 'user', label: 'T4', text: 'Our allowed runtime is capped at 15 minutes.' }),
    Object.freeze({ id: 5, role: 'assistant', label: 'T5', text: 'Build 42 took 12 minutes, which is within the 15-minute cap.' }),
    Object.freeze({ id: 6, role: 'assistant', label: 'T6', text: 'Build 42 is within budget.' })
  ]);

  // Synthetic candidate attributions, in integer hundredths, keyed by the later turn.
  const candidates = Object.freeze({
    6: Object.freeze([{ to: 5, score: 90, structural: false }, { to: 3, score: 22, structural: false }]),
    5: Object.freeze([{ to: 3, score: 90, structural: false }, { to: 4, score: 81, structural: false }]),
    3: Object.freeze([{ to: 2, score: 100, structural: true }]),
    2: Object.freeze([{ to: 1, score: 90, structural: false }])
  });

  const ROOT = 6;
  const roleById = new Map(turns.map((t) => [t.id, t.role]));

  function toInt(value, fallback, name) {
    const n = value === undefined ? fallback : value;
    if (!Number.isInteger(n) || n < 0) throw new TypeError(name + ' must be a non-negative integer');
    return n;
  }

  // Backward breadth-first trace from T6. A non-structural candidate survives when
  // score * 100 >= threshold * (best candidate score at that node), inclusive.
  function trace(depth, threshold) {
    const maxDepth = toInt(depth, 1, 'depth');
    const pct = toInt(threshold, 85, 'threshold');
    if (pct > 100) throw new RangeError('threshold must be at most 100');

    const edges = [];
    const reached = [];
    const seen = new Set([ROOT]);
    let frontier = [ROOT];

    for (let level = 0; level < maxDepth && frontier.length > 0; level += 1) {
      const next = [];
      for (const from of frontier) {
        if (roleById.get(from) === 'user') continue;
        const list = candidates[from] || [];
        let best = 0;
        for (const c of list) if (c.score > best) best = c.score;
        for (const c of list) {
          if (!c.structural && c.score * 100 < pct * best) continue;
          edges.push({ from, to: c.to, score: c.score, structural: c.structural });
          if (!seen.has(c.to)) {
            seen.add(c.to);
            reached.push(c.to);
            next.push(c.to);
          }
        }
      }
      frontier = next;
    }

    const sources = reached.filter((id) => roleById.get(id) === 'user').sort((a, b) => a - b);
    return { edges, reached, sources };
  }

  window.TokengeistTrace = Object.freeze({ turns, trace });
})();
