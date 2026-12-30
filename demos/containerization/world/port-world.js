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

export const BREAKBULK_STAGE_HIGHLIGHTS = Object.freeze({
  unloading: 64,
  sorting: 144,
  handoff: 224,
});

function warehouseStory(x, y) {
  if (x <= 3) return y === 0 ? 48 : BREAKBULK_STAGE_HIGHLIGHTS.unloading;
  if (x <= 7) return y === 0 ? 120 : BREAKBULK_STAGE_HIGHLIGHTS.sorting;
  return y === 0 ? 196 : BREAKBULK_STAGE_HIGHLIGHTS.handoff;
}

function warehouseVolume(variant, { maxPatches = 0 } = {}) {
  const containerized = variant === "container";
  const cells = [];
  // A bounded yard/warehouse population, not measured terminal occupancy.
  for (let x = 1; x < 11; x++) for (let z = 1; z < 5; z++) {
    if (containerized) {
      if (x % 3 !== 0 && z !== 3) {
        cells.push([x, 0, z, (x + z) % 2 ? "container" : "containerAlt", warehouseStory(x, 0)]);
        if (x < 7) cells.push([x, 1, z, "container", warehouseStory(x, 1)]);
      }
    } else if ((x + z) % 2 === 0) {
      cells.push([x, 0, z, ["crate", "sack", "barrel"][(x + 2 * z) % 3], warehouseStory(x, 0)]);
      if (x < 6) cells.push([x, 1, z, "crate", warehouseStory(x, 1)]);
    }
  }
  return {
    id: "yard-volume",
    channels: ["material", "story"],
    size: [12, 4, 6],
    cellSize: .45,
    position: [4, .9, 3.2],
    ...(maxPatches > 0 ? { maxPatches } : {}),
    palette: {
      container: { color: COLORS.container }, containerAlt: { color: COLORS.containerAlt },
      crate: { color: COLORS.crate }, sack: { color: COLORS.sack }, barrel: { color: COLORS.barrel },
    },
    bind: {
      emphasis: "--voxel-emphasis",
      reveal: "--voxel-reveal",
      highlight: "--voxel-highlight",
    },
    source: { type: "cells", cells },
    render: { quality: "medium", ao: true },
  };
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

/**
 * Return data for CracktroVoxels.compile({scene, volumes}).
 * No simulator state is consumed; each variant is a static model layout.
 */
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
    scene: {
      camera: { type: "orthographic", position: [17, 16, 23], target: [0, 0, 1.5], height: 18 },
      light: [2, 5, 3],
      objects,
    },
    volumes: [warehouseVolume(variant)],
  };
}

/** A breakbulk port scene whose warehouse voxel stacks animate across handling stages. */
export function createBreakbulkPortWorld() {
  const world = createPortWorld({ variant: "breakbulk" });
  return {
    scene: world.scene,
    volumes: [warehouseVolume("breakbulk", { maxPatches: 2 })],
  };
}

const BREAKBULK_ROLE_IDS = Object.freeze({ crate: 3, sack: 4, barrel: 5 });

/** Project conceptual breakbulk warehouse restacking across handling stages and cycle buckets. */
export function projectBreakbulkWarehouseSnapshot(stage = 0, bucket = 0, revision = stage * 16 + bucket + 1) {
  if (!Number.isInteger(stage) || stage < 0 || stage > 3 ||
      !Number.isInteger(bucket) || bucket < 0 || bucket > 7 ||
      !Number.isSafeInteger(revision) || revision < 0) {
    throw new RangeError("breakbulk warehouse snapshot requires integer stage (0..3), bucket (0..7), and nonnegative revision");
  }
  const bricks = [0, 1].map(x => ({
    volume: "yard-volume",
    coord: [x, 0, 0],
    data: new Uint8Array(1024),
  }));
  const writeCell = (x, y, z, roleId) => {
    const brick = bricks[Math.floor(x / 8)];
    const index = 2 * ((x % 8) + 8 * (y + 8 * z));
    brick.data[index] = roleId;
    brick.data[index + 1] = warehouseStory(x, y);
  };
  const roles = [BREAKBULK_ROLE_IDS.crate, BREAKBULK_ROLE_IDS.sack, BREAKBULK_ROLE_IDS.barrel];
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
        const roleId = y === 0 ? roles[(x + 2 * z + bucket) % 3] : BREAKBULK_ROLE_IDS.crate;
        writeCell(x, y, z, roleId);
      }
    }
  }
  return { revision, bricks };
}

const TERMINAL_YARD_VOLUME = "terminal-yard";

/** A live, bounded yard volume whose occupancy comes from accepted worker state. */
export function createTerminalPortWorld() {
  const { scene } = createPortWorld({ variant: "container" });
  return {
    scene,
    volumes: [{
      id: TERMINAL_YARD_VOLUME,
      channels: ["material", "story"],
      size: [12, 5, 6],
      cellSize: .45,
      position: [4, .9, 3.2],
      palette: {
        import: { color: COLORS.containerAlt },
        export: { color: COLORS.container },
        transshipment: { color: COLORS.crane },
      },
      bind: {
        emphasis: "--yard-emphasis",
        reveal: "--yard-reveal",
        highlight: "--yard-highlight",
      },
      source: { type: "cells", cells: [] },
      editable: true,
      maxPatches: 2,
      render: { quality: "medium", ao: true },
    }],
  };
}

export function terminalTierStory(y) {
  return Math.min(248, (y + 1) * 48);
}

/** Project modeled yard counts to absolute voxel-brick patches, not physical locations. */
export function projectTerminalYardSnapshot(state, revision, animBucket = 0) {
  if (!state || typeof state !== "object" || !Number.isSafeInteger(revision) || revision < 0 ||
      !Number.isInteger(animBucket) || animBucket < 0 || animBucket > 7) {
    throw new RangeError("terminal yard snapshot needs state, nonnegative integer revision, and bucket 0..7");
  }
  const classes = [
    ["importYard", 1],
    ["exportYard", 2],
    ["transshipmentYard", 3],
  ];
  for (const [field] of classes) {
    if (!Number.isInteger(state[field]) || state[field] < 0) {
      throw new RangeError(`${field} must be a nonnegative integer`);
    }
  }
  const count = classes.reduce((total, [field]) => total + state[field], 0);
  if (!Number.isInteger(state.yard) || count !== state.yard ||
      !Number.isInteger(state.yardCapacity) || state.yardCapacity < count ||
      state.yardCapacity > 200 || count > 200) {
    throw new RangeError("terminal yard counts must conserve cargo within the 200-unit voxel capacity");
  }

  const bricks = [0, 1].map(x => ({
    volume: TERMINAL_YARD_VOLUME,
    coord: [x, 0, 0],
    data: new Uint8Array(1024),
  }));
  let cell = 0;
  for (const [field, role] of classes) {
    for (let i = 0; i < state[field]; i++, cell++) {
      // Shift the active top transfer slot across open pad bays during live motion while strictly conserving class counts.
      const slot = animBucket > 0 && cell === count - 1 && count < 196 ? cell + (animBucket % 4) : cell;
      const x = 1 + slot % 10;
      const y = Math.floor(slot / 40);
      const z = 1 + Math.floor(slot / 10) % 4;
      const brick = bricks[Math.floor(x / 8)];
      const index = 2 * ((x % 8) + 8 * (y + 8 * z));
      brick.data[index] = role;
      brick.data[index + 1] = terminalTierStory(y);
    }
  }
  return { revision, bricks };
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

