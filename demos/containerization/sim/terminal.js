/* global CracktroSim */
// SYNTHETIC AND UNCALIBRATED: fictional cargo, rates, routing and labor.
// Inbound vessels carry imports and transshipment; gate trucks carry exports.
// A later, different vessel can load transshipment. See README for omissions.
CracktroSim.simulator({
  service: "cracktro.demo.containerization.v1.Terminal",
  model: "discrete-event",
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {
    Config: {
      mode: [1, "string", "optional"], demand: [2, "double", "optional"],
      cranes: [3, "uint32", "optional"], berths: [4, "uint32", "optional"],
      yardCapacity: [5, "uint32", "optional"], railShare: [6, "double", "optional"],
      horizon: [7, "double", "optional"], gateDemand: [8, "double", "optional"],
      outboundCapacity: [9, "uint32", "optional"], yardPriority: [10, "YardPriority", "optional"],
    },
    Arrival: {
      time: [1, "double"], cargo: [2, "uint32"], railCargo: [3, "uint32"],
      transshipmentCargo: [4, "uint32"],
    },
    Input: {
      cranes: [1, "uint32", "optional"], berths: [2, "uint32", "optional"],
      yardCapacity: [3, "uint32", "optional"], railShare: [4, "double", "optional"],
      craneOutage: [5, "bool", "optional"], gateBurst: [6, "uint32", "optional"],
      vesselBurst: [7, "uint32", "optional"], outboundCapacity: [8, "uint32", "optional"],
      yardPriority: [9, "YardPriority", "optional"],
    },
    State: {
      time: [1, "double"], mode: [2, "string"], arrivals: [3, "Arrival", "repeated"],
      arrived: [4, "uint32"], onVessels: [5, "uint32"], handled: [6, "uint32"],
      yard: [7, "uint32"], departed: [8, "uint32"], yardReserved: [9, "uint32"],
      yardCapacity: [10, "uint32"], busyCranes: [11, "uint32"], cranes: [12, "uint32"],
      occupiedBerths: [13, "uint32"], berths: [14, "uint32"], queuedVessels: [15, "uint32"],
      laborHours: [16, "double"], handlingMoves: [17, "uint32"], meanTurnaround: [18, "double"],
      completedVessels: [19, "uint32"], bottleneck: [20, "string"],
      truckDeparted: [21, "uint32"], railDeparted: [22, "uint32"],
      peakYardReserved: [23, "uint32"], vesselQueueHours: [24, "double"],
      cranePressureHours: [25, "double"], yardPressureHours: [26, "double"],
      departureQueueHours: [27, "double"], horizon: [28, "double"],
      gateArrivals: [29, "double", "repeated"], gateWaiting: [30, "uint32"],
      gateBusy: [31, "uint32"], unloadingCranes: [32, "uint32"],
      loadingCranes: [33, "uint32"], vesselDeparted: [34, "uint32"],
      importArrived: [35, "uint32"], exportArrived: [36, "uint32"],
      transshipmentArrived: [37, "uint32"], importOnVessels: [38, "uint32"],
      transshipmentOnVessels: [39, "uint32"], importYard: [40, "uint32"],
      exportYard: [41, "uint32"], transshipmentYard: [42, "uint32"],
      importDeparted: [43, "uint32"], exportDeparted: [44, "uint32"],
      transshipmentDeparted: [45, "uint32"], gateQueueHours: [46, "double"],
      transshipmentSecondLifts: [47, "uint32"],
      requestedCranes: [48, "uint32"], requestedBerths: [49, "uint32"],
      requestedYardCapacity: [50, "uint32"], railShare: [51, "double"],
      craneOutage: [52, "bool"], burstArrivals: [53, "double", "repeated"],
      outboundCapacity: [54, "uint32"], yardPriority: [55, "YardPriority"],
      vesselBurstArrivals: [56, "double", "repeated"],
    },
  },
  enums: { YardPriority: ["ARRIVAL_ORDER", "EXPORTS_FIRST", "TRANSSHIPMENT_FIRST"] },
  config: "Config",
  state: "State",
  input: "Input",
  inputs: {
    cranes: { label: "Cranes", min: 1, max: 8, step: 1, default: 2 },
    berths: { label: "Berths", min: 1, max: 8, step: 1, default: 2 },
    yardCapacity: { label: "Yard capacity", min: 1, max: 200, step: 1, default: 30 },
    railShare: { label: "Import rail share", min: 0, max: 1, step: 0.05, default: 0.3 },
    craneOutage: { label: "Crane outage", default: false },
    gateBurst: { label: "Add export trucks", trigger: true, min: 1, max: 10, step: 1, default: 5 },
    vesselBurst: { label: "Schedule inbound vessels", trigger: true, min: 1, max: 3, step: 1, default: 2 },
    outboundCapacity: { label: "Outbound loads per vessel", min: 1, max: 24, step: 1, default: 12 },
    yardPriority: { label: "Outbound yard-pick priority", default: "ARRIVAL_ORDER" },
  },
  init(config, ctx) {
    const c = {
      mode: config.mode ?? "container", demand: config.demand ?? 4,
      cranes: config.cranes ?? 2, berths: config.berths ?? 2,
      yardCapacity: config.yardCapacity ?? 30, railShare: config.railShare ?? 0.3,
      horizon: config.horizon ?? 72, gateDemand: config.gateDemand ?? 18,
      outboundCapacity: config.outboundCapacity ?? 12,
      yardPriority: config.yardPriority ?? "ARRIVAL_ORDER",
    };
    if (!["container", "breakbulk"].includes(c.mode) ||
        !Number.isFinite(c.demand) || c.demand < 0 || c.demand > 24 ||
        !Number.isInteger(c.cranes) || c.cranes < 1 || c.cranes > 8 ||
        !Number.isInteger(c.berths) || c.berths < 1 || c.berths > 8 ||
        !Number.isInteger(c.yardCapacity) || c.yardCapacity < 1 || c.yardCapacity > 200 ||
        !Number.isInteger(c.outboundCapacity) || c.outboundCapacity < 1 || c.outboundCapacity > 24 ||
        !["ARRIVAL_ORDER", "EXPORTS_FIRST", "TRANSSHIPMENT_FIRST"].includes(c.yardPriority) ||
        !Number.isFinite(c.railShare) || c.railShare < 0 || c.railShare > 1 ||
        !Number.isFinite(c.horizon) || c.horizon < 1 || c.horizon > 168 ||
        !Number.isFinite(c.gateDemand) || c.gateDemand < 0 || c.gateDemand > 48) {
      throw new Error("Invalid terminal configuration: see terminal simulator limits");
    }

    // Generate every exogenous draw before operations so handling and capacity
    // never change the vessel or gate arrival trace.
    const trace = [];
    if (c.demand > 0) {
      let t = 0;
      while (true) {
        t += 24 / c.demand * (0.75 + ctx.random() * 0.5);
        if (t >= c.horizon) break;
        const cargo = 12 + Math.floor(ctx.random() * 13);
        const units = Array.from({ length: cargo }, () => ({
          kind: ctx.random() < 0.25 ? "transshipment" : "import",
          route: ctx.random(),
        }));
        const railCargo = units.filter(u => u.kind === "import" && u.route < c.railShare).length;
        trace.push({ time: t, units, railCargo });
      }
    }
    const gateTrace = [];
    if (c.gateDemand > 0) {
      let t = 0;
      while (true) {
        t += 24 / c.gateDemand * (0.75 + ctx.random() * 0.5);
        if (t >= c.horizon) break;
        gateTrace.push(t);
      }
    }
    const s = {
      c, trace, gateTrace, burstArrivals: [], vesselBurstArrivals: [],
      events: [], sequence: 0, vessels: [], yard: [], nextCargo: 0,
      targets: { cranes: c.cranes, berths: c.berths, yardCapacity: c.yardCapacity },
      outboundCapacity: c.outboundCapacity, yardPriority: c.yardPriority,
      craneOutage: false, initializedInputs: false,
      importArrived: 0, exportArrived: 0, transshipmentArrived: 0,
      handled: 0, importDeparted: 0, exportDeparted: 0, transshipmentDeparted: 0,
      truckDeparted: 0, railDeparted: 0, gateWaiting: 0, gateBusy: 0,
      unloadingCranes: 0, loadingCranes: 0, busyTruck: 0, busyRail: 0,
      completedVessels: 0, turnaroundSum: 0, handlingMoves: 0, laborHours: 0,
      last: 0, peakYardReserved: 0, vesselQueueHours: 0, cranePressureHours: 0,
      yardPressureHours: 0, departureQueueHours: 0, gateQueueHours: 0,
    };
    trace.forEach((v, i) => schedule(s, v.time, "arrival", i));
    gateTrace.forEach((time, i) => schedule(s, time, "gateArrival", i));
    schedule(s, c.horizon, "end", 0);
    return s;
  },
  onInput(s, values, ctx) {
    // The host applies descriptor defaults after init. Reflect configured values instead
    // so config-specific capacities are not silently replaced by descriptor defaults.
    if (!s.initializedInputs) {
      s.initializedInputs = true;
      return {
        ...s.targets, railShare: s.c.railShare, craneOutage: false,
        outboundCapacity: s.outboundCapacity, yardPriority: s.yardPriority,
      };
    }
    if (values.gateBurst !== undefined &&
        (ctx.time >= s.c.horizon || s.burstArrivals.length + values.gateBurst > 100)) {
      throw new Error("Gate burst unavailable: horizon reached or 100-truck run limit exceeded");
    }
    if (values.vesselBurst !== undefined &&
        (ctx.time + values.vesselBurst * 0.25 >= s.c.horizon ||
          s.vesselBurstArrivals.length + values.vesselBurst > 12)) {
      throw new Error("Vessel burst unavailable: schedule would reach the horizon or exceed the 12-vessel run limit");
    }
    accrue(s, ctx.time);
    for (const name of ["cranes", "berths", "yardCapacity"]) {
      if (values[name] !== undefined) s.targets[name] = values[name];
    }
    if (values.railShare !== undefined) s.c.railShare = values.railShare;
    if (values.craneOutage !== undefined) s.craneOutage = values.craneOutage;
    if (values.outboundCapacity !== undefined) s.outboundCapacity = values.outboundCapacity;
    if (values.yardPriority !== undefined) s.yardPriority = values.yardPriority;
    if (values.gateBurst !== undefined) {
      s.exportArrived += values.gateBurst;
      s.gateWaiting += values.gateBurst;
      for (let i = 0; i < values.gateBurst; i++) s.burstArrivals.push(ctx.time);
    }
    if (values.vesselBurst !== undefined) {
      for (let i = 0; i < values.vesselBurst; i++) {
        const time = ctx.time + (i + 1) * 0.25;
        const burstIndex = s.vesselBurstArrivals.length;
        const units = Array.from({ length: 12 }, (_, unit) => ({
          kind: unit % 4 === 3 ? "transshipment" : "import",
          route: ((burstIndex * 12 + unit * 7) % 20) / 20,
        }));
        const traceIndex = s.trace.length;
        s.trace.push({
          time, units,
          railCargo: units.filter(unit => unit.kind === "import" && unit.route < s.c.railShare).length,
        });
        s.vesselBurstArrivals.push(time);
        schedule(s, time, "arrival", traceIndex);
      }
    }
    refreshLimits(s);
    if (ctx.time < s.c.horizon) dispatch(s, ctx.time);
    check(s);
  },
  peek: s => s.events.length ? s.events[0].time : null,
  step(s) {
    const event = s.events.shift();
    accrue(s, event.time);
    if (event.kind === "arrival") {
      const v = s.trace[event.id];
      const imports = v.units.filter(u => u.kind === "import").length;
      s.importArrived += imports;
      s.transshipmentArrived += v.units.length - imports;
      s.vessels.push({
        origin: event.id, arrival: v.time, units: v.units, next: 0,
        importRemaining: imports, transshipmentRemaining: v.units.length - imports,
        berthed: false, activeLoads: 0, loadsStarted: 0,
      });
    } else if (event.kind === "gateArrival") {
      s.exportArrived++;
      s.gateWaiting++;
    } else if (event.kind === "gateDone") {
      s.gateBusy = 0;
      s.gateWaiting--;
      s.handled++;
      s.handlingMoves += s.c.mode === "container" ? 1 : 2;
      s.yard.push({ id: s.nextCargo++, kind: "export", busy: false });
    } else if (event.kind === "unload") {
      const vessel = s.vessels[event.id];
      const unit = vessel.units[event.unit];
      s.unloadingCranes--;
      if (unit.kind === "import") vessel.importRemaining--;
      else vessel.transshipmentRemaining--;
      s.handled++;
      s.handlingMoves += s.c.mode === "container" ? 1 : 5;
      s.yard.push({
        id: s.nextCargo++, kind: unit.kind, rail: unit.route < s.c.railShare,
        origin: vessel.origin, busy: false,
      });
    } else if (event.kind === "load") {
      const vessel = s.vessels[event.vessel];
      const index = s.yard.findIndex(item => item.id === event.id);
      if (index < 0) throw new Error("Missing outbound cargo");
      const [item] = s.yard.splice(index, 1);
      s.loadingCranes--;
      vessel.activeLoads--;
      if (item.kind === "export") s.exportDeparted++;
      else s.transshipmentDeparted++;
      s.handlingMoves += s.c.mode === "container" ? 1 : 5;
    } else if (event.kind === "departure") {
      const index = s.yard.findIndex(item => item.id === event.id);
      if (index < 0) throw new Error("Missing import cargo");
      const [item] = s.yard.splice(index, 1);
      if (item.rail) { s.busyRail = 0; s.railDeparted++; }
      else { s.busyTruck = 0; s.truckDeparted++; }
      s.importDeparted++;
      s.handlingMoves += s.c.mode === "container" ? 1 : 2;
    }
    refreshLimits(s);
    if (event.kind !== "end") dispatch(s, event.time);
    check(s);
    return event.time;
  },
  publicState(s, at) {
    const elapsed = Math.max(0, Math.min(at.time, s.c.horizon) - s.last);
    const p = pressures(s);
    const vesselQueueHours = s.vesselQueueHours + elapsed * p.vessel;
    const cranePressureHours = s.cranePressureHours + elapsed * p.crane;
    const yardPressureHours = s.yardPressureHours + elapsed * p.yard;
    const departureQueueHours = s.departureQueueHours + elapsed * p.departure;
    const gateQueueHours = s.gateQueueHours + elapsed * p.gate;
    const scores = [
      ["berth", vesselQueueHours], ["crane", cranePressureHours],
      ["yard", yardPressureHours], ["departure", departureQueueHours], ["gate", gateQueueHours],
    ];
    const worst = scores.reduce((a, b) => b[1] > a[1] ? b : a);
    const importOnVessels = s.vessels.reduce((n, v) => n + v.importRemaining, 0);
    const transshipmentOnVessels = s.vessels.reduce((n, v) => n + v.transshipmentRemaining, 0);
    const inYard = kind => s.yard.filter(item => item.kind === kind).length;
    return {
      time: Math.min(at.time, s.c.horizon), mode: s.c.mode,
      arrivals: s.trace.map(v => ({
        time: v.time, cargo: v.units.length,
        railCargo: v.railCargo,
        transshipmentCargo: v.units.filter(u => u.kind === "transshipment").length,
      })),
      gateArrivals: s.gateTrace,
      arrived: s.importArrived + s.exportArrived + s.transshipmentArrived,
      onVessels: importOnVessels + transshipmentOnVessels,
      handled: s.handled, yard: s.yard.length,
      departed: s.importDeparted + s.exportDeparted + s.transshipmentDeparted,
      yardReserved: reserved(s), yardCapacity: s.c.yardCapacity,
      busyCranes: s.unloadingCranes + s.loadingCranes, cranes: s.c.cranes,
      occupiedBerths: s.vessels.filter(v => v.berthed).length, berths: s.c.berths,
      queuedVessels: s.vessels.filter(v => !v.berthed && !v.done).length,
      laborHours: s.laborHours + elapsed * laborRate(s), handlingMoves: s.handlingMoves,
      meanTurnaround: s.completedVessels ? s.turnaroundSum / s.completedVessels : 0,
      completedVessels: s.completedVessels, bottleneck: worst[1] > 0 ? worst[0] : "none",
      truckDeparted: s.truckDeparted, railDeparted: s.railDeparted,
      peakYardReserved: s.peakYardReserved, vesselQueueHours, cranePressureHours,
      yardPressureHours, departureQueueHours, gateQueueHours, horizon: s.c.horizon,
      gateWaiting: s.gateWaiting, gateBusy: s.gateBusy,
      unloadingCranes: s.unloadingCranes, loadingCranes: s.loadingCranes,
      vesselDeparted: s.exportDeparted + s.transshipmentDeparted,
      importArrived: s.importArrived, exportArrived: s.exportArrived,
      transshipmentArrived: s.transshipmentArrived, importOnVessels, transshipmentOnVessels,
      importYard: inYard("import"), exportYard: inYard("export"),
      transshipmentYard: inYard("transshipment"),
      importDeparted: s.importDeparted, exportDeparted: s.exportDeparted,
      transshipmentDeparted: s.transshipmentDeparted,
      transshipmentSecondLifts: s.transshipmentDeparted,
      requestedCranes: s.targets.cranes, requestedBerths: s.targets.berths,
      requestedYardCapacity: s.targets.yardCapacity, railShare: s.c.railShare,
      craneOutage: s.craneOutage, burstArrivals: s.burstArrivals,
      outboundCapacity: s.outboundCapacity, yardPriority: s.yardPriority,
      vesselBurstArrivals: s.vesselBurstArrivals,
    };
  },
  checkpoint: s => structuredClone(s),
  restore: s => structuredClone(s),
});

function schedule(s, time, kind, id, extra = {}) {
  if (kind !== "end" && time >= s.c.horizon) return;
  const event = { time, kind, id, ...extra, sequence: s.sequence++ };
  let i = s.events.length;
  while (i > 0 && (s.events[i - 1].time > time ||
    (s.events[i - 1].time === time && s.events[i - 1].sequence > event.sequence))) i--;
  s.events.splice(i, 0, event);
}

function reserved(s) { return s.yard.length + s.unloadingCranes + s.gateBusy; }

function refreshLimits(s) {
  const craneTarget = s.craneOutage ? 0 : s.targets.cranes;
  s.c.cranes = Math.max(craneTarget, s.unloadingCranes + s.loadingCranes);
  s.c.berths = Math.max(s.targets.berths, s.vessels.filter(v => v.berthed).length);
  s.c.yardCapacity = Math.max(s.targets.yardCapacity, reserved(s));
}

function dispatch(s, time) {
  // Repeat after a vessel finishes, so an already-waiting vessel can use its berth.
  while (true) {
    let occupied = s.vessels.filter(v => v.berthed).length;
    for (const v of s.vessels) {
      if (occupied >= s.targets.berths) break;
      if (!v.berthed && !v.done) { v.berthed = true; occupied++; }
    }
    if (!s.gateBusy && s.gateWaiting && reserved(s) < s.targets.yardCapacity) {
      s.gateBusy = 1;
      schedule(s, time + 0.3, "gateDone", 0);
    }
    for (const rail of [false, true]) {
      if (rail ? s.busyRail : s.busyTruck) continue;
      const item = s.yard.find(unit => unit.kind === "import" && unit.rail === rail && !unit.busy);
      if (!item) continue;
      item.busy = true;
      if (rail) s.busyRail = 1; else s.busyTruck = 1;
      schedule(s, time + (rail ? 0.8 : 0.5), "departure", item.id);
    }
    while (!s.craneOutage && s.unloadingCranes + s.loadingCranes < s.targets.cranes) {
      let vessel = -1, item;
      for (let i = 0; i < s.vessels.length; i++) {
        const v = s.vessels[i];
        if (!v.berthed || v.loadsStarted >= s.outboundCapacity) continue;
        item = pickOutboundCargo(s, v);
        if (item) { vessel = i; break; }
      }
      const duration = s.c.mode === "container" ? 0.25 : 1;
      if (vessel >= 0) {
        item.busy = true;
        s.loadingCranes++;
        s.vessels[vessel].loadsStarted++;
        s.vessels[vessel].activeLoads++;
        schedule(s, time + duration, "load", item.id, { vessel });
      } else {
        if (reserved(s) >= s.targets.yardCapacity) break;
        vessel = s.vessels.findIndex(v => v.berthed && v.next < v.units.length);
        if (vessel < 0) break;
        const unit = s.vessels[vessel].next++;
        s.unloadingCranes++;
        schedule(s, time + duration, "unload", vessel, { unit });
      }
    }
    s.peakYardReserved = Math.max(s.peakYardReserved, reserved(s));
    let released = false;
    for (const v of s.vessels) {
      if (v.berthed && v.importRemaining + v.transshipmentRemaining === 0 && v.activeLoads === 0) {
        v.berthed = false;
        v.done = true;
        s.completedVessels++;
        s.turnaroundSum += time - v.arrival;
        released = true;
      }
    }
    if (!released) break;
  }
  refreshLimits(s);
}

function pickOutboundCargo(s, vessel) {
  const candidates = s.yard.filter(item => !item.busy && (item.kind === "export" ||
    (item.kind === "transshipment" && item.origin !== vessel.origin)));
  if (s.yardPriority === "ARRIVAL_ORDER") return candidates[0];
  const preferred = s.yardPriority === "EXPORTS_FIRST" ? "export" : "transshipment";
  return candidates.find(item => item.kind === preferred) ?? candidates[0];
}

function pressures(s) {
  const waitingWork = s.vessels.some(v => v.berthed && v.next < v.units.length);
  const outboundWork = s.vessels.some(v => v.berthed && v.loadsStarted < s.outboundCapacity &&
    s.yard.some(u => !u.busy && (u.kind === "export" ||
      (u.kind === "transshipment" && u.origin !== v.origin))));
  return {
    vessel: Number(s.vessels.some(v => !v.berthed && !v.done)),
    crane: Number((waitingWork || outboundWork) && (s.craneOutage ||
      s.unloadingCranes + s.loadingCranes >= s.targets.cranes)),
    yard: Number((waitingWork || s.gateWaiting > s.gateBusy) && reserved(s) >= s.targets.yardCapacity),
    departure: Number(s.yard.some(item => item.kind === "import" && !item.busy)),
    gate: Number(s.gateWaiting > s.gateBusy),
  };
}

function laborRate(s) {
  return (s.unloadingCranes + s.loadingCranes) * (s.c.mode === "container" ? 4 : 12) +
    s.busyTruck + s.busyRail + s.gateBusy;
}

function accrue(s, time) {
  const dt = time - s.last;
  const p = pressures(s);
  s.laborHours += dt * laborRate(s);
  s.vesselQueueHours += dt * p.vessel;
  s.cranePressureHours += dt * p.crane;
  s.yardPressureHours += dt * p.yard;
  s.departureQueueHours += dt * p.departure;
  s.gateQueueHours += dt * p.gate;
  s.last = time;
}

function check(s) {
  const onVessels = kind => s.vessels.reduce((n, v) =>
    n + (kind === "import" ? v.importRemaining : v.transshipmentRemaining), 0);
  const inYard = kind => s.yard.filter(u => u.kind === kind).length;
  if (s.importArrived !== onVessels("import") + inYard("import") + s.importDeparted ||
      s.transshipmentArrived !== onVessels("transshipment") + inYard("transshipment") + s.transshipmentDeparted ||
      s.exportArrived !== s.gateWaiting + inYard("export") + s.exportDeparted ||
      s.handled !== s.yard.length + s.importDeparted + s.exportDeparted + s.transshipmentDeparted ||
      s.unloadingCranes + s.loadingCranes > s.c.cranes || reserved(s) > s.c.yardCapacity ||
      s.vessels.filter(v => v.berthed).length > s.c.berths ||
      s.importDeparted !== s.truckDeparted + s.railDeparted || s.gateBusy > s.gateWaiting) {
    throw new Error("Terminal cargo or capacity invariant violated");
  }
}
