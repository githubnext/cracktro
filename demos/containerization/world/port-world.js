// Coordinates and cargo proportions are illustrative model layout units.
const COLORS = {
  water: "#285b75", quay: "#a99c83", road: "#485562", rail: "#343d45",
  ship: "#274456", deck: "#d4c7a8", crane: "#d89042", vehicle: "#4b7183",
  container: "#d36e49", containerAlt: "#548895", crate: "#a8784f",
  sack: "#d8c6a0", barrel: "#77513e", warehouse: "#beb3a0",
};

function box(id, position, scale, color, geometry = "box") {
  return { id, geometry, position, scale, color };
}

function container(id, position, color = COLORS.container) {
  return box(id, position, [1.5, .65, .65], color);
}

function crane(id, x, containerized) {
  const height = containerized ? 4.7 : 3.8;
  return {
    id, position: [x, 0, -.2], children: [
      box(`${id}-leg-left`, [-.65, height / 2, 0], [.16, height, .16], COLORS.crane),
      box(`${id}-leg-right`, [.65, height / 2, 0], [.16, height, .16], COLORS.crane),
      box(`${id}-crossbeam`, [0, height, -.8], [1.45, .2, 3.5], COLORS.crane),
      box(`${id}-trolley`, [0, height - .14, -1.65], [.46, .16, .46], COLORS.crane),
      box(`${id}-hoist`, [0, height - .65, -1.65], [.06, 1.2, .06], COLORS.rail),
      box(`${id}-hook`, [0, height - 1.28, -1.65], [.35, .12, .25], COLORS.rail),
    ],
  };
}

function vehicle(id, position, cargo, isRail = false) {
  const children = [
    box(`${id}-chassis`, [0, .35, 0], [2.4, .3, .85], isRail ? COLORS.rail : COLORS.vehicle),
    ...[-.75, .75].flatMap((x, i) => [-.48, .48].map((z, j) =>
      box(`${id}-wheel-${i}-${j}`, [x, .19, z], [.3, .3, .18], COLORS.rail, "cylinder"))),
  ];
  if (!isRail) children.push(box(`${id}-cab`, [-.92, .8, 0], [.55, .65, .8], COLORS.vehicle));
  children.push(...cargo);
  return { id, position, children };
}

const WAREHOUSE_CARGO = {
  crate: { geometry: "box", color: COLORS.crate, scale: [.42, .42, .44] },
  sack: { geometry: "sphere", color: COLORS.sack, scale: [.44, .42, .44] },
  barrel: { geometry: "cylinder", color: COLORS.barrel, scale: [.38, .42, .38] },
};
const YARD_CARGO = {
  importYard: { geometry: "box", color: COLORS.containerAlt, scale: [.53, .28, .32] },
  exportYard: { geometry: "box", color: COLORS.container, scale: [.53, .28, .32] },
  transshipmentYard: { geometry: "box", color: COLORS.crane, scale: [.53, .28, .32] },
};
const YARD_CAPACITY = 200;

function cargoMeshes(prefix, cargo, instances) {
  return Object.entries(cargo).map(([role, { geometry, color }]) => ({
    id: `${prefix}-${role}`, geometry, color, instances,
  }));
}

function paintCargo(nodes, prefix, cargo, units, highlight) {
  const rows = new Map(Object.entries(cargo).map(([role, { scale }]) => {
    const node = nodes.get(`${prefix}-${role}`);
    node.count = 0;
    return [role, { node, scale }];
  }));
  for (const unit of units) {
    const { node, scale } = rows.get(unit.role);
    const tone = highlight(unit) ? 1 : .72;
    node.instance(node.count++, unit.position, [tone, tone, tone], scale);
  }
}

/** A normalized, illustrative wall and corner interface, not a standards drawing. */
export function createContainerCadSpec() {
  return {
    view: "isometric",
    parts: [
      { id: "container-wall", shape: "box", size: [2.4, 1.3, .12], color: COLORS.container },
      ...[-.9, -.6, -.3, 0, .3, .6, .9].map((x, i) => ({
        id: `container-corrugation-${i}`, shape: "box", size: [.1, 1.1, .08],
        position: [x, 0, .1], color: COLORS.containerAlt,
      })),
      { id: "container-top-rail", shape: "box", size: [2.4, .1, .2],
        position: [0, .6, 0], color: COLORS.ship },
      { id: "container-bottom-rail", shape: "box", size: [2.4, .1, .2],
        position: [0, -.6, 0], color: COLORS.ship },
      { id: "container-corner-post", shape: "box", size: [.18, .9, .18],
        position: [-1.29, 0, 0], color: COLORS.ship },
      ...[-1, 1].map((sign, i) => ({
        id: `container-corner-interface-${i}`, shape: "box", size: [.3, .22, .3],
        position: [-1.29, sign * .56, 0], holes: [{ at: [0, 0], radius: .065 }],
        color: COLORS.ship,
      })),
    ],
  };
}

/** Compile a separate view with the trusted, built-in CracktroCAD module. */
export function createContainerCadView(CracktroCAD) {
  const { scene, options } = CracktroCAD.compile(createContainerCadSpec());
  return { scene, options };
}

/** Return the static port geometry shared by the two native 3D views. */
export function createPortWorld({ variant = "container" } = {}) {
  if (variant !== "container" && variant !== "breakbulk") {
    throw new RangeError("variant must be container or breakbulk");
  }
  const containerized = variant === "container";
  const shipCargo = containerized
    ? [-3, -1, 1, 3].flatMap((x, i) => [0, 1].map(y =>
      container(`ship-container-${i}-${y}`, [x, 1.1 + y * .68, -3.2], i % 2 ? COLORS.containerAlt : COLORS.container)))
    : [
      box("ship-crate", [-2.4, 1.05, -3.2], [.9, .8, .8], COLORS.crate),
      box("ship-sack", [0, .9, -3.2], [.65, .5, .65], COLORS.sack, "sphere"),
      box("ship-barrel", [2.3, .98, -3.2], [.55, .65, .55], COLORS.barrel, "cylinder"),
    ];
  const truckCargo = containerized
    ? [container("truck-container", [.35, .83, 0])]
    : [box("truck-crate", [.35, .82, 0], [.8, .65, .7], COLORS.crate)];
  const railCargo = containerized
    ? [container("rail-container", [0, .83, 0], COLORS.containerAlt)]
    : [
      box("rail-sack", [-.45, .76, 0], [.65, .5, .6], COLORS.sack, "sphere"),
      box("rail-barrel", [.45, .83, 0], [.5, .65, .5], COLORS.barrel, "cylinder"),
    ];
  const objects = [
    box("water", [0, -.25, -4], [16, .2, 5], COLORS.water),
    box("quay", [0, -.25, .6], [16, .5, 4.2], COLORS.quay),
    box("yard", [3.7, -.25, 3.5], [8, .5, 3.8], COLORS.quay),
    box("road", [0, -.25, 6], [16, .5, 1.6], COLORS.road),
    box("rail-bed", [0, -.25, 8], [16, .5, 1.5], COLORS.road),
    box("rail-near", [0, .02, 7.6], [16, .08, .08], COLORS.rail),
    box("rail-far", [0, .02, 8.4], [16, .08, .08], COLORS.rail),
    box("ship-hull", [0, .2, -3.2], [9, .85, 2.2], COLORS.ship),
    box("ship-deck", [0, .68, -3.2], [8.6, .15, 2], COLORS.deck),
    box("ship-bridge", [-3.8, 1.3, -3.2], [1, 1.2, 1.5], COLORS.deck),
    ...shipCargo,
    crane("crane-west", -2.3, containerized),
    crane("crane-east", 2.3, containerized),
    vehicle("truck", [-3, 0, 6], truckCargo),
    vehicle("rail-wagon", [2.5, 0, 8], railCargo, true),
  ];
  if (!containerized) {
    objects.push(
      box("warehouse-back", [4, 1.3, 1.95], [5.8, 2.6, .12], COLORS.warehouse),
      box("warehouse-roof", [4, 2.65, 3.2], [5.8, .12, 2.6], COLORS.warehouse),
      box("warehouse-post-left", [1.1, 1.3, 4.45], [.12, 2.6, .12], COLORS.warehouse),
      box("warehouse-post-right", [6.9, 1.3, 4.45], [.12, 2.6, .12], COLORS.warehouse),
    );
  }
  return {
    camera: { type: "orthographic", position: [17, 16, 23], target: [0, 0, 1.5], height: 18 },
    light: [2, 5, 3],
    objects,
  };
}

/** A breakbulk port scene with mesh stacks for the warehouse handling stages. */
export function createBreakbulkPortWorld() {
  const scene = createPortWorld({ variant: "breakbulk" });
  scene.objects.push(...cargoMeshes("warehouse", WAREHOUSE_CARGO, 160));
  return scene;
}

/** Project conceptual breakbulk warehouse restacking across handling stages and cycle buckets. */
export function projectBreakbulkWarehouseSnapshot(stage, bucket) {
  if (!Number.isInteger(stage) || stage < 0 || stage > 3 ||
      !Number.isInteger(bucket) || bucket < 0 || bucket > 7) {
    throw new RangeError("breakbulk warehouse snapshot requires integer stage (0..3) and bucket (0..7)");
  }
  const units = [];
  const roles = Object.keys(WAREHOUSE_CARGO);
  for (let x = 1; x < 11; x++) {
    for (let z = 1; z < 5; z++) {
      const bay = x <= 3 ? 0 : x <= 7 ? 1 : 2;
      const pulse = (x + z + bucket) % 3;
      let height = 0;
      if (bay === 0) {
        if ((x + z + (bucket & 1)) % 2 === 0) {
          height = stage === 0 ? 1 + ((z + bucket) % 3) : 1 + (z % 2);
        }
      } else if (bay === 1) {
        if ((x + z) % 2 === 0 || stage === 1 || stage === 3) {
          const base = (stage === 1 || stage === 3) ? 2 : 1;
          height = Math.min(4, base + ((x + z + bucket) % 3));
        }
      } else if ((x + z + (bucket >> 1)) % 2 === 0) {
        height = stage === 2 ? 1 + ((x + bucket) % 3) : 1 + (pulse === 0 ? 1 : 0);
      }
      for (let y = 0; y < height; y++) {
        const role = y === 0 ? roles[(x + 2 * z + bucket) % 3] : "crate";
        units.push({ role, bay, position: [4 + (x - 5.5) * .45, .21 + y * .42, 3.2 + (z - 2.5) * .45] });
      }
    }
  }
  return units;
}

export function paintBreakbulkWarehouse(nodes, units, stage) {
  paintCargo(nodes, "warehouse", WAREHOUSE_CARGO, units, unit => unit.bay === stage || stage === 3);
}

/** A live, bounded mesh yard whose occupancy comes from accepted worker state. */
export function createTerminalPortWorld() {
  const scene = createPortWorld();
  scene.objects.push(...cargoMeshes("yard", YARD_CARGO, YARD_CAPACITY));
  return scene;
}

/** Pack modeled yard counts into display slots, not physical locations. */
export function projectTerminalYardSnapshot(state) {
  if (!state || typeof state !== "object") {
    throw new RangeError("terminal yard snapshot needs state");
  }
  const classes = Object.keys(YARD_CARGO);
  for (const field of classes) {
    if (!Number.isInteger(state[field]) || state[field] < 0) {
      throw new RangeError(`${field} must be a nonnegative integer`);
    }
  }
  const count = classes.reduce((total, field) => total + state[field], 0);
  if (!Number.isInteger(state.yard) || count !== state.yard ||
      !Number.isInteger(state.yardCapacity) || state.yardCapacity < count ||
      state.yardCapacity > YARD_CAPACITY) {
    throw new RangeError(`terminal yard counts must conserve cargo within the ${YARD_CAPACITY}-unit capacity`);
  }
  const units = [];
  for (const role of classes) {
    for (let i = 0; i < state[role]; i++) {
      const slot = units.length;
      const position = [
        4 + (slot % 10 - 4.5) * .58,
        .14 + Math.floor(slot / 40) * .28,
        3.2 + (Math.floor(slot / 10) % 4 - 1.5) * .43,
      ];
      units.push({ role, position });
    }
  }
  return units;
}

export function paintTerminalYard(nodes, units = [], emphasis) {
  paintCargo(nodes, "yard", YARD_CARGO, units, unit => !emphasis || unit.role === emphasis);
}

function setPosition(node, x, y, z) {
  const target = node?.position;
  if (!target) return;
  if (ArrayBuffer.isView(target)) {
    target[0] = x;
    target[1] = y;
    target[2] = z;
  } else if (typeof target.set === "function") {
    if (target.set.length <= 1) target.set([x, y, z]);
    else target.set(x, y, z);
  }
}

function animateCrane(nodes, id, baseX, height, travelX, trolleyZ, lift) {
  setPosition(nodes?.get(id), baseX + travelX, 0, -.2);
  setPosition(nodes?.get(`${id}-trolley`), 0, height - .14, trolleyZ);
  setPosition(nodes?.get(`${id}-hoist`), 0, height - .65 + lift * .32, trolleyZ);
  setPosition(nodes?.get(`${id}-hook`), 0, height - 1.28 + lift * .64, trolleyZ);
}

/** Deterministic 3D port motion for the breakbulk conceptual scene. */
export function animateBreakbulkPort(nodes, frame) {
  if (!nodes) return;
  const values = frame?.values ?? {};
  const first = values["--reveal-1"] ?? 0;
  const second = values["--reveal-2"] ?? 0;
  const ambientTime = Number.isFinite(frame?.ambientTime) ? frame.ambientTime : 0;
  const tau = Math.PI * 2;
  const phase = ((ambientTime % 6) + 6) % 6 / 6;
  const wave = Math.sin(tau * phase);
  const counterWave = Math.sin(tau * (phase + .5));

  const liftFirst = 1.35 * Math.sin(Math.PI * first);
  const liftSecond = .72 * Math.sin(Math.PI * second);
  const shipBob = .07 * wave;

  setPosition(
    nodes.get("ship-crate"),
    -2.4 + 5.4 * first - 5.65 * second,
    1.05 + 1.95 * first - 1.2 * second + liftFirst + liftSecond + (1 - first) * shipBob,
    -3.2 + 6.4 * first + 2.8 * second,
  );
  setPosition(nodes.get("ship-hull"), .12 * wave, .2 + shipBob, -3.2);
  setPosition(nodes.get("ship-deck"), .12 * wave, .68 + shipBob, -3.2);
  setPosition(nodes.get("ship-bridge"), -3.8 + .12 * wave, 1.3 + shipBob, -3.2);
  setPosition(nodes.get("ship-sack"), .12 * wave, .9 + shipBob, -3.2);
  setPosition(nodes.get("ship-barrel"), 2.3 + .12 * wave, .98 + shipBob, -3.2);

  animateCrane(
    nodes,
    "crane-west",
    -2.3,
    3.8,
    .65 * wave + .7 * first * (1 - second),
    -1.65 + .75 * wave + .55 * first,
    .5 * (1 - Math.cos(tau * phase)),
  );
  animateCrane(
    nodes,
    "crane-east",
    2.3,
    3.8,
    .55 * counterWave,
    -1.65 + .65 * counterWave,
    .45 * (1 - Math.cos(tau * (phase + .35))),
  );

  setPosition(nodes.get("truck"), -3 + 1.15 * wave + .85 * second, 0, 6);
  setPosition(nodes.get("rail-wagon"), 2.5 - 1.1 * wave, 0, 8);
}

/** Deterministic 3D port motion driven by accepted terminal worker state and ambient clock. */
export function animateTerminalPort(nodes, frame, state) {
  if (!nodes) return;
  const ambientTime = Number.isFinite(frame?.ambientTime) ? frame.ambientTime : 0;
  const tau = Math.PI * 2;
  const phase = ((ambientTime % 6) + 6) % 6 / 6;
  const wave = Math.sin(tau * phase);
  const counter = Math.sin(tau * (phase + .42));
  const shipBob = .06 * wave;
  const craneScale = state ? Math.min(1.25, .45 + .22 * (state.cranes ?? 2)) : .85;
  const outage = Boolean(state?.craneOutage);
  const railFactor = state ? .6 + (state.railShare ?? .35) * 1.4 : 1;

  setPosition(nodes.get("ship-hull"), .1 * wave, .2 + shipBob, -3.2);
  setPosition(nodes.get("ship-deck"), .1 * wave, .68 + shipBob, -3.2);
  setPosition(nodes.get("ship-bridge"), -3.8 + .1 * wave, 1.3 + shipBob, -3.2);

  const shipUnits = state?.onVessels ?? 8;
  [-3, -1, 1, 3].forEach((x, i) => {
    [0, 1].forEach(y => {
      const boxNode = nodes.get(`ship-container-${i}-${y}`);
      if (!boxNode) return;
      setPosition(boxNode, x + .1 * wave, 1.1 + y * .68 + shipBob, -3.2);
      if ("visible" in boxNode) boxNode.visible = (i * 2 + y) < Math.max(2, Math.min(8, shipUnits + 2)) ? 1 : 0;
    });
  });

  animateCrane(
    nodes,
    "crane-west",
    -2.3,
    4.7,
    .8 * craneScale * wave,
    -1.65 + .95 * wave,
    .5 * (1 - Math.cos(tau * phase)),
  );
  if (outage) {
    animateCrane(nodes, "crane-east", 2.8, 4.7, 0, -.55, .9);
  } else {
    animateCrane(
      nodes,
      "crane-east",
      2.3,
      4.7,
      .75 * craneScale * counter,
      -1.65 + .9 * counter,
      .5 * (1 - Math.cos(tau * (phase + .42))),
    );
  }

  setPosition(nodes.get("truck"), -3 + 1.65 * wave, 0, 6);
  setPosition(nodes.get("rail-wagon"), 2.5 - 1.45 * railFactor * wave, 0, 8);
}

