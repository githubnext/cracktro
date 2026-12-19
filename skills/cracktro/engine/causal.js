/// <reference path="./runtime.d.ts" />
// Recursive structural model in declaration order. One exogenous vector per unit,
// including a shared uniform threshold for each conditional Bernoulli node.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const { statistics } = CracktroSim;
  const { invalid } = statistics;
  const { limits } = statistics.catalog.causal;
  const moment = () => ({ n: 0, mean: 0, m2: 0 });
  const group = name => ({ name, observed: [moment(), moment()], interventions: [moment(), moment()], effect: moment() });

  function init({ nodes = [], treatment, outcome, stratum, selection, assumptions, batch, data }) {
    const rows = data ? statistics.validate(data) : 0;
    batch ??= rows || 256;
    if (nodes.length < 2 || nodes.length > limits.nodes || batch < 1 || batch > limits.batch)
      invalid(`declare 2–${limits.nodes} nodes and a batch of 1–${limits.batch}`);
    if (!assumptions.trim() || assumptions.length > 512) invalid("state identification assumptions in 1–512 characters");
    const inputs = new Map(), labels = [];
    for (const column of data?.columns ?? []) {
      const { name } = column;
      if ([treatment, outcome, "Y(0)", "Y(1)"].includes(name)) invalid(`reserved input name ${name}`);
      if (column.labels?.length && [data.individual, data.arm, data.pair, data.design?.cohort, data.design?.strata].includes(name))
        labels.push(column);
      else inputs.set(name, statistics.column(data, name));
    }
    if (inputs.size + labels.length + nodes.length + 2 > statistics.catalog.population.limits.columns)
      invalid("causal output exceeds dataset column limit");
    const names = new Set(inputs.keys()), descendants = new Set([treatment]);
    let size = 0;
    for (const { name, draw, equation, probability } of nodes) {
      if (!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(name) || names.has(name) || labels.some(c => c.name === name))
        invalid("use unique identifiers of 1–32 characters");
      if ([draw, equation, probability].filter(Boolean).length !== 1)
        invalid(`${name}: choose draw, equation or probability`);
      if (draw) CracktroSim.validateDistribution(draw);
      else {
        // Check structure without evaluating division or probabilities at fake inputs.
        size += statistics.validateExpression(equation ?? probability, 256 - size, ref => {
          if (!names.has(ref)) invalid(`${name}: unknown or forward reference ${ref}`);
          if (descendants.has(ref)) descendants.add(name);
        });
      }
      names.add(name);
    }
    const roles = [treatment, outcome, stratum, selection].filter(x => x !== undefined);
    if (roles.some(x => !names.has(x)) || new Set(roles).size !== roles.length || descendants.has(stratum))
      invalid("use distinct declared roles and a pre-treatment stratum");
    const groups = [group("population")];
    if (stratum) groups.push(group(`${stratum}=0`), group(`${stratum}=1`));
    if (selection) groups.push(group(`${selection}=1`));
    const columns = [...names, "Y(0)", "Y(1)"].map(name => ({ name, values: [] }));
    return { inputs, labels, rows, nodes, treatment, outcome, stratum, selection, assumptions, batch, samples: 0, groups, columns };
  }

  function world(s, row, noise, intervention = undefined) {
    const values = new Map();
    for (const [name, column] of s.inputs) values.set(name, column[row]);
    for (const [i, node] of s.nodes.entries()) {
      let x = noise[i];
      if (node.name === s.treatment && intervention !== undefined) x = intervention;
      else if (!node.draw) {
        const v = statistics.expression(node.equation ?? node.probability, ref => values.get(ref));
        if (node.probability && !(v >= 0 && v <= 1)) invalid(`${node.name}: probability outside [0, 1]`);
        x = node.probability ? Number(x < v) : v;
      }
      if (!Number.isFinite(x)) invalid(`${node.name}: non-finite draw`);
      values.set(node.name, x);
    }
    return values;
  }

  function record(g, a, y, y0, y1) {
    const add = (m, x) => statistics.update(m, x, ++m.n);
    add(g.observed[a], y);
    add(g.interventions[0], y0);
    add(g.interventions[1], y1);
    add(g.effect, y1 - y0);
  }

  async function step(s, ctx) {
    // Resume a yielded batch after a deadline without publishing partial groups.
    const next = s.pending ??= structuredClone({ samples: s.samples, groups: s.groups, columns: s.columns });
    await statistics.replicate(ctx, next, s.samples + s.batch, n => {
      const row = s.rows ? (n - 1) % s.rows : 0;
      const noise = s.nodes.map(node => node.draw ? CracktroSim.sample(node.draw, ctx.random) :
        node.probability ? ctx.random() : 0);
      const factual = world(s, row, noise);
      const binary = name => {
        const x = factual.get(name);
        if (x !== 0 && x !== 1) invalid(`${name}: expected 0 or 1`);
        return x;
      };
      const a = binary(s.treatment), y = factual.get(s.outcome);
      // Consistency: the factual outcome already gives one potential outcome.
      const other = world(s, row, noise, 1 - a).get(s.outcome);
      const [y0, y1] = a ? [other, y] : [y, other];
      record(next.groups[0], a, y, y0, y1);
      if (s.stratum) record(next.groups[1 + binary(s.stratum)], a, y, y0, y1);
      if (s.selection && binary(s.selection)) record(next.groups.at(-1), a, y, y0, y1);
      if (n <= limits.retainedRows)
        [...factual.values(), y0, y1].forEach((x, i) => next.columns[i].values.push(x));
    }, 32);
    Object.assign(s, next, { pending: null });
  }

  function result(m, name) {
    return { name, estimate: m.mean, stderr: m.n > 1 ? Math.sqrt(m.m2 / (m.n - 1) / m.n) : undefined };
  }

  function publicState({ samples, groups, columns, assumptions, stratum, labels, rows }, { config }) {
    const summaries = groups.map(({ name, observed, interventions, effect }) => {
      const counts = observed.map(m => m.n);
      const difference = observed[1].mean - observed[0].mean;
      if (!Number.isFinite(difference)) invalid("non-finite contrast");
      return {
        name, counts,
        observed: observed.flatMap((m, i) => m.n ? [result(m, `A=${i}`)] : []),
        interventions: effect.n ? interventions.map((m, i) => result(m, `do(A=${i})`)) : [],
        association: counts.every(Boolean) ? { name: "association", estimate: difference } : undefined,
        effect: effect.n ? result(effect, "paired effect") : undefined,
      };
    });
    const strata = summaries.slice(1, 3);
    const standardized = stratum && strata.every(g => g.association) ? {
      name: "standardized difference",
      estimate: strata.reduce((sum, g) => sum + (g.counts[0] + g.counts[1]) / samples * g.association.estimate, 0),
    } : undefined;
    const { individual, arm, pair } = config.data ?? {};
    const data = { columns, individual, arm, pair };
    if (labels.length) {
      const indices = Array.from({ length: Math.min(samples, limits.retainedRows) }, (_, i) => i % rows);
      data.columns = [...statistics.subset({ columns: labels }, indices).columns, ...columns];
    }
    return { samples, groups: summaries, standardized, assumptions, data };
  }

  statistics.register("causal", {
    service: "cracktro.sim.v1.Causal", model: "monte-carlo", dt: 1,
    summarize: ({ groups, samples, standardized }) => ({
      estimates: [groups[0].association, groups[0].effect, standardized].filter(Boolean),
      warnings: samples && groups.some(g => !g.association) ? ["At least one group has an empty treatment arm."] : [],
      diagnostics: [`${samples} paired units`],
    }),
    types: {
      Config: {
        nodes: [1, "Node", "repeated"], treatment: [2, "string"], outcome: [3, "string"],
        stratum: [4, "string", "optional"], selection: [5, "string", "optional"],
        assumptions: [6, "string"], batch: [7, "uint32", "optional"], data: [8, "Dataset"],
      },
      Node: { name: [1, "string"], draw: [2, "Distribution"], equation: [3, "Expression"], probability: [4, "Expression"] },
      State: {
        samples: [1, "uint64"], groups: [2, "Group", "repeated"], data: [3, "Dataset"],
        assumptions: [4, "string"], standardized: [5, "StatisticalResult"],
      },
      Group: {
        name: [1, "string"], counts: [2, "uint64", "repeated"], observed: [3, "StatisticalResult", "repeated"],
        interventions: [4, "StatisticalResult", "repeated"], association: [5, "StatisticalResult"], effect: [6, "StatisticalResult"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data), maxCheckpoints: 8,
  });
})();
