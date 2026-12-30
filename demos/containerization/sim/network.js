/* global CracktroSim */
// Illustrative fictional network. All capacities and demand are synthetic, not measurements.
const PORTS = [
  { id: "A", capacity: 8 }, { id: "B", capacity: 8 },
  { id: "H", capacity: 12 }, { id: "R", capacity: 6 },
  { id: "X", capacity: 8 }, { id: "Y", capacity: 8 },
];
const ROUTES = [
  { from: "A", to: "H", capacity: 8 }, { from: "B", to: "H", capacity: 8 },
  { from: "H", to: "X", capacity: 8 }, { from: "H", to: "Y", capacity: 8 },
  { from: "A", to: "R", capacity: 4 }, { from: "B", to: "R", capacity: 4 },
  { from: "R", to: "X", capacity: 4 }, { from: "R", to: "Y", capacity: 4 },
];
const ODS = [
  { origin: "A", destination: "X" }, { origin: "A", destination: "Y" },
  { origin: "B", destination: "X" }, { origin: "B", destination: "Y" },
];
const HORIZON = 120;

CracktroSim.simulator({
  service: "containerization.sim.v1.PortNetwork",
  model: "fixed-step",
  dt: 1,
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {
    Config: { noDisruption: [1, "bool"], redundancy: [2, "bool"] },
    Port: {
      id: [1, "string"], capacity: [2, "uint32"], handled: [3, "uint32"],
      backlog: [4, "uint32"], closed: [5, "bool"],
    },
    Route: {
      from: [1, "string"], to: [2, "string"], capacity: [3, "uint32"],
      moved: [4, "uint32"],
    },
    Demand: { origin: [1, "string"], destination: [2, "string"], generated: [3, "uint32"] },
    State: {
      tick: [1, "uint32"], generated: [2, "uint32"], delivered: [3, "uint32"],
      backlog: [4, "uint32"], throughput: [5, "uint32"],
      meanDeliveryTime: [6, "double"], hubTransfers: [7, "uint32"],
      alternateTransfers: [8, "uint32"], hubShare: [9, "double"],
      rerouteShare: [10, "double"], ports: [11, "Port", "repeated"],
      routes: [12, "Route", "repeated"], demand: [13, "Demand", "repeated"],
      totalDeliveryTime: [14, "uint32"],
    },
  },
  config: "Config",
  state: "State",
  checkpointEvery: 8,
  init(config) {
    return {
      noDisruption: config.noDisruption, redundancy: config.redundancy,
      tick: 0, queues: PORTS.map(() => []), generated: 0, delivered: 0,
      totalDeliveryTime: 0, hubTransfers: 0, alternateTransfers: 0,
      demand: ODS.map(od => ({ ...od, generated: 0 })),
      handled: PORTS.map(() => 0), moved: ROUTES.map(() => 0), throughput: 0,
    };
  },
  step(s, ctx) {
    if (s.tick >= HORIZON) return false;
    const tick = s.tick;
    const closed = !s.noDisruption && tick >= 8 && tick < 20;
    s.handled = PORTS.map(() => 0);
    s.moved = ROUTES.map(() => 0);
    s.throughput = 0;

    // Exactly four draws each tick, regardless of routing or disruption.
    ODS.forEach((od, i) => {
      const count = 1 + Math.floor(ctx.random() * 3);
      s.generated += count;
      s.demand[i].generated += count;
      s.queues[PORTS.findIndex(port => port.id === od.origin)].push({
        destination: od.destination, born: tick, count,
      });
    });

    const remaining = PORTS.map(() => []);
    const incoming = PORTS.map(() => []);
    PORTS.forEach((port, i) => {
      for (const batch of s.queues[i]) {
        let count = 0;
        if (!(closed && port.id === "H")) {
          const free = port.capacity - s.handled[i];
          if (port.id === batch.destination) {
            count = Math.min(batch.count, free);
            s.delivered += count;
            s.throughput += count;
            s.totalDeliveryTime += count * (tick + 1 - batch.born);
          } else {
            const target = port.id === "A" || port.id === "B"
              ? (closed && s.redundancy ? "R" : "H") : batch.destination;
            const routeIndex = ROUTES.findIndex(route => route.from === port.id && route.to === target);
            const route = ROUTES[routeIndex];
            if (!(closed && target === "H")) {
              count = Math.min(batch.count, free, route.capacity - s.moved[routeIndex]);
              s.moved[routeIndex] += count;
              if (target === "H") s.hubTransfers += count;
              if (target === "R") s.alternateTransfers += count;
              if (count) incoming[PORTS.findIndex(p => p.id === target)].push({ ...batch, count });
            }
          }
          s.handled[i] += count;
        }
        if (count < batch.count) remaining[i].push({ ...batch, count: batch.count - count });
      }
    });
    s.queues = remaining.map((queue, i) => queue.concat(incoming[i]));
    s.tick++;
  },
  publicState(s) {
    const transfers = s.hubTransfers + s.alternateTransfers;
    const closed = !s.noDisruption && s.tick >= 9 && s.tick <= 20;
    const backlog = s.queues.map(queue => queue.reduce((sum, batch) => sum + batch.count, 0));
    return {
      tick: s.tick, generated: s.generated, delivered: s.delivered,
      backlog: backlog.reduce((a, b) => a + b, 0), throughput: s.throughput,
      meanDeliveryTime: s.delivered ? s.totalDeliveryTime / s.delivered : 0,
      totalDeliveryTime: s.totalDeliveryTime,
      hubTransfers: s.hubTransfers, alternateTransfers: s.alternateTransfers,
      hubShare: transfers ? s.hubTransfers / transfers : 0,
      rerouteShare: transfers ? s.alternateTransfers / transfers : 0,
      ports: PORTS.map((port, i) => ({
        ...port, handled: s.handled[i], backlog: backlog[i], closed: closed && port.id === "H",
      })),
      routes: ROUTES.map((route, i) => ({ ...route, moved: s.moved[i] })),
      demand: s.demand,
    };
  },
  checkpoint: s => structuredClone(s),
  restore: data => structuredClone(data),
});
