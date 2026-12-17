/// <reference path="./runtime.d.ts" />
// Illustrative, closed population. Each tick shuffles agents, refills shared stocks,
// then grants the first matching rule per agent in shuffle order (no waiting queue).
// Contact is the next agent in that shuffle, cyclically within the same cell, or
// globally without a grid. Contacts are uniform but not independent. A singleton
// has no peer. All contacts see pre-tick states; only resource claims take immediate
// priority. Movement is a one-cell cardinal random walk on a torus, no exclusion.
// O(population * rules + cells) per tick, no history; backward seek replays from seed.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const invalid = message => { throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message); };

  function label(name) {
    if (!name.trim() || name.length > 48) invalid("names must be nonblank and at most 48 characters");
    return name;
  }

  function named(items, limit, kind) {
    if (items.length > limit) invalid(`at most ${limit} ${kind}`);
    const byName = new Map();
    for (const item of items) {
      if (byName.has(label(item.name))) invalid(`duplicate ${kind} name: ${item.name}`);
      byName.set(item.name, item);
    }
    return byName;
  }

  // Resolve all references once. Each state object doubles as its population bin.
  function compile(rule, type, types, resources, grid) {
    const { from, to, neighborType, neighborState, resource, attribute, min, add, move, chance = 1, cost = 1 } = rule;
    if (!(chance >= 0 && chance <= 1)) invalid("chance must be in [0, 1]");
    if (from !== undefined && !type.states.has(from)) invalid(`unknown state: ${from}`);
    if (neighborType !== undefined && !types.has(neighborType)) invalid(`unknown neighborType: ${neighborType}`);
    if (neighborState !== undefined && ![...types.values()].some(t =>
      (neighborType === undefined || neighborType === t.name) && t.states.has(neighborState)))
      invalid(`unknown neighborState: ${neighborState}`);
    if (resource === undefined ? rule.cost !== undefined : !resources.has(resource) || !cost)
      invalid("cost requires a known resource and must be positive");
    if (attribute === undefined ? min !== undefined || add !== undefined : !type.attributes.has(attribute))
      invalid("min and add require a known attribute");
    if (move && !grid) invalid("move requires a grid");
    if (to === undefined && !resource && !add && !move) invalid("rule needs to, resource, add or move");
    return {
      from: type.states.get(from), to: type.states.get(to), chance, neighborType, neighborState,
      stock: resources.get(resource), cost, attr: type.attributes.get(attribute), min, add, move,
    };
  }

  async function init({ types: specs = [], resources: stocks = [], grid, sampleSize = 0 }, ctx) {
    const count = specs.reduce((n, t) => n + t.count, 0);
    if (!count || count > 100000 || specs.some(t => !t.count)) invalid("need 1–100000 agents and positive counts");
    if (sampleSize > 64) invalid("sampleSize must be at most 64");
    if (grid && (!grid.width || !grid.height || grid.width * grid.height > 65536))
      invalid("grid needs 1–65536 cells");
    const resources = named(stocks, 16, "resources");
    for (const { name, capacity, initial = capacity, refill } of stocks) {
      if (initial > capacity) invalid("initial stock cannot exceed capacity");
      resources.set(name, { name, capacity, refill, available: initial, consumed: 0 });
    }
    const types = named(specs, 32, "types");
    const owner = new Array(count), state = new Array(count), cells = new Uint32Array(count);
    let start = 0;
    for (const { name, count: size, state: initial, attributes, rules, x, y } of specs) {
      if (rules.length > 32) invalid("at most 32 rules per type");
      if ((x !== undefined || y !== undefined) && !(grid && x < grid.width && y < grid.height))
        invalid("supply both x and y inside the grid or neither");
      const states = new Map([[label(initial), { name: initial, count: size }]]);
      for (const { to } of rules) {
        if (to !== undefined && !states.has(to)) states.set(label(to), { name: to, count: 0 });
      }
      const attrs = named(attributes, 8, "attributes");
      for (const { name, value } of attributes)
        attrs.set(name, { name, values: new Int32Array(size).fill(value), total: value * size });
      const type = { name, count: size, start, states, attributes: attrs, rules };
      types.set(name, type);
      owner.fill(type, start, start + size);
      state.fill(states.get(initial), start, start + size);
      if (grid) {
        for (let i = start; i < start + size; i++) {
          cells[i] = x === undefined ? Math.floor(ctx.random() * grid.width * grid.height) : y * grid.width + x;
          if ((i & 4095) === 0 && ctx.shouldYield()) await ctx.yield();
        }
      }
      start += size;
    }
    for (const t of types.values()) t.rules = t.rules.map(r => compile(r, t, types, resources, grid));
    return {
      count, types: [...types.values()], resources: [...resources.values()], grid, sampleSize: Math.min(sampleSize, count),
      owner, state, cells, order: new Uint32Array(count), peer: new Uint32Array(count),
      head: new Int32Array(grid ? grid.width * grid.height : 1),
      choices: new Array(count), destinations: new Uint32Array(count),
    };
  }

  function move(cell, { width, height }, random) {
    const x = cell % width, y = Math.floor(cell / width);
    switch (Math.floor(4 * random())) {
      case 0: return y * width + (x + 1) % width;
      case 1: return y * width + (x + width - 1) % width;
      case 2: return ((y + 1) % height) * width + x;
      default: return ((y + height - 1) % height) * width + x;
    }
  }

  function choose({ owner, state, peer }, id, random) {
    const type = owner[id], other = peer[id];
    for (const r of type.rules) {
      if (r.from && r.from !== state[id]) continue;
      if (r.neighborType !== undefined || r.neighborState !== undefined) {
        if (other === id || (r.neighborType !== undefined && owner[other].name !== r.neighborType)
          || (r.neighborState !== undefined && state[other].name !== r.neighborState)) continue;
      }
      if (r.min !== undefined && r.attr.values[id - type.start] < r.min) continue;
      if (r.stock && r.stock.remaining < r.cost) continue;
      if (r.chance < 1 && random() >= r.chance) continue;
      if (r.stock) r.stock.remaining -= r.cost;
      return r;
    }
  }

  async function step(s, ctx) {
    const { count, order, cells, head, peer, choices, destinations, resources, state } = s;
    const { random } = ctx;
    // Stage decisions until the entire tick succeeds. A cancelled RPC may be retried
    // at this same position, so rewind the host's checkpointable PRNG as well.
    const rng = random.state;
    try {
      head.fill(-1);
      for (const r of resources) r.remaining = r.budget = Math.min(r.capacity, r.available + r.refill);
      for (let i = 0; i < count; i++) {
        const j = Math.floor(random() * (i + 1));
        order[i] = order[j];
        order[j] = i;
        if ((i & 4095) === 0 && ctx.shouldYield()) await ctx.yield();
      }
      // Build circular contact lists by inserting each id just after the last in its cell.
      for (const id of order) {
        const last = head[cells[id]];
        peer[id] = last < 0 ? id : peer[last];
        if (last >= 0) peer[last] = id;
        head[cells[id]] = id;
      }
      for (let i = 0; i < count; i++) {
        const id = order[i], rule = choose(s, id, random);
        choices[id] = rule;
        if (rule?.move) destinations[id] = move(cells[id], s.grid, random);
        if ((i & 1023) === 0 && ctx.shouldYield()) await ctx.yield();
      }
    } catch (error) {
      random.state = rng;
      throw error;
    }

    for (const r of resources) {
      r.consumed += r.budget - r.remaining;
      if (!Number.isSafeInteger(r.consumed))
        throw new CracktroSim.SimError(CracktroSim.Code.RESOURCE_EXHAUSTED, "resource counter exceeded safe integer range");
      r.available = r.remaining;
    }
    for (let id = 0; id < count; id++) {
      const rule = choices[id];
      if (!rule) continue;
      if (rule.to) {
        state[id].count--;
        state[id] = rule.to;
        state[id].count++;
      }
      if (rule.add) {
        const index = id - s.owner[id].start, attr = rule.attr, old = attr.values[index];
        // Saturate signed 32-bit attributes rather than silently wrapping counters.
        attr.values[index] = Math.min(2147483647, Math.max(-2147483648, old + rule.add));
        attr.total += attr.values[index] - old;
      }
      if (rule.move) cells[id] = destinations[id];
    }
  }

  function publicState(s) {
    return {
      count: s.count,
      types: s.types.map(({ name, count, states, attributes }) => ({
        name, count, states: [...states.values()],
        attributes: [...attributes.values()].map(({ name, total }) => ({ name, total })),
      })),
      resources: s.resources.map(({ name, available, consumed }) => ({ name, available, consumed })),
      // Stable config-order prefix for tracking individuals, not a statistical sample.
      sample: Array.from({ length: s.sampleSize }, (_, id) => {
        const type = s.owner[id];
        return {
          id, type: type.name, state: s.state[id].name,
          ...(s.grid && { x: s.cells[id] % s.grid.width, y: Math.floor(s.cells[id] / s.grid.width) }),
          attributes: [...type.attributes.values()].map(({ name, values }) => ({ name, value: values[id - type.start] })),
        };
      }),
    };
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Agents", model: "fixed-step", dt: 1,
    capabilities: { deterministic: true, backwardSeek: true, replay: true },
    types: {
      Config: {
        types: [1, "AgentType", "repeated"], resources: [2, "Stock", "repeated"],
        grid: [3, "Grid"], sampleSize: [4, "uint32"],
      },
      AgentType: {
        name: [1, "string"], count: [2, "uint32"], state: [3, "string"], attributes: [4, "Attribute", "repeated"],
        rules: [5, "Rule", "repeated"], x: [6, "uint32", "optional"], y: [7, "uint32", "optional"],
      },
      Attribute: { name: [1, "string"], value: [2, "int32"] },
      Rule: {
        from: [1, "string", "optional"], to: [2, "string", "optional"], chance: [3, "double", "optional"],
        neighborType: [4, "string", "optional"], neighborState: [5, "string", "optional"],
        resource: [6, "string", "optional"], cost: [7, "uint32", "optional"],
        attribute: [8, "string", "optional"], min: [9, "int32", "optional"], add: [10, "int32", "optional"],
        move: [11, "bool"],
      },
      Stock: {
        name: [1, "string"], capacity: [2, "uint32"], initial: [3, "uint32", "optional"], refill: [4, "uint32"],
      },
      Grid: { width: [1, "uint32"], height: [2, "uint32"] },
      State: {
        count: [1, "uint32"], types: [2, "Population", "repeated"],
        resources: [3, "Balance", "repeated"], sample: [4, "Agent", "repeated"],
      },
      Population: {
        name: [1, "string"], count: [2, "uint32"], states: [3, "Bin", "repeated"],
        attributes: [4, "Total", "repeated"],
      },
      Bin: { name: [1, "string"], count: [2, "uint32"] },
      Total: { name: [1, "string"], total: [2, "int64"] },
      Balance: { name: [1, "string"], available: [2, "uint32"], consumed: [3, "uint64"] },
      Agent: {
        id: [1, "uint32"], type: [2, "string"], state: [3, "string"],
        x: [4, "uint32", "optional"], y: [5, "uint32", "optional"], attributes: [6, "Attribute", "repeated"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
  });
})();
